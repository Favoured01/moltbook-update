# Funn Pet Prints

A fully automated storefront for custom pet merchandise. Customers upload a
photo of their pet, position it on a product, pay with Stripe, and the order
is submitted straight to Printify for printing and shipping — no manual step
in between.

## How the automation works

```
Customer                    This app                         Printify
────────                    ────────                         ────────
Uploads photo      ──►  Composites print-ready
& customizes             artwork on <canvas>
                    ──►  POST /api/upload-design   ──────►  uploads image,
                                                             returns image id
Adds to cart, pays  ──►  POST /api/checkout
                          (creates Stripe Checkout
                          Session, cart encoded into
                          session metadata)
                    ──►  Stripe redirects to
                          Stripe-hosted checkout

                    ◄──  Stripe sends
                          checkout.session.completed
                          webhook on payment success

                    ──►  /api/webhooks/stripe
                          rebuilds the order from
                          metadata, calls Printify:
                            1. create order (with the
                               uploaded image + variant)
                            2. send_to_production
                                                    ──────►  order enters
                                                             production,
                                                             Printify prints,
                                                             packs, ships,
                                                             emails tracking
```

Nothing in this loop requires a click from you. Once Printify and Stripe are
connected, every paid order is automatically sent to production.

There is intentionally **no database**. The cart is persisted in the
browser (localStorage) and, once checkout starts, inside the Stripe
Checkout Session's `metadata` (chunked to fit Stripe's 500-char-per-key
limit — see `lib/order-metadata.ts`). The webhook reads it back out. This
keeps the app stateless and cheap to host; see "Limitations" below for the
trade-off.

## Setup

### 1. Printify

1. Create/log into a [Printify](https://printify.com) account and add a
   store (e.g. a generic "API" store — you don't need a Shopify/Etsy store,
   just any Printify store to hold orders).
2. Get a personal access token: **My Profile → Connections → Generate new
   token**.
3. Find your shop id: `GET https://api.printify.com/v1/shops.json` with
   `Authorization: Bearer <token>`.
4. Set `PRINTIFY_API_KEY` and `PRINTIFY_SHOP_ID` in `.env.local`.
5. Make sure the shop has a payment method / production settings configured
   in Printify so orders you `send_to_production` actually get printed.

### 2. Stripe

1. Get your secret key from the [Stripe dashboard](https://dashboard.stripe.com/apikeys)
   and set `STRIPE_SECRET_KEY`.
2. Add a webhook endpoint pointing at `https://funn-pet-prints.com/api/webhooks/stripe`
   listening for `checkout.session.completed`, and set
   `STRIPE_WEBHOOK_SECRET` to its signing secret. For local dev, run
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and use
   the secret it prints.

### 3. Deploy to funn-pet-prints.com

Deploy the Next.js app to your host of choice (Vercel is the simplest fit),
point the `funn-pet-prints.com` DNS at it, and set `NEXT_PUBLIC_BASE_URL=https://funn-pet-prints.com`
in that deployment's environment variables alongside the Printify/Stripe
keys above.

### 4. Run it locally

```bash
npm install
npm run dev
```

Without Printify/Stripe keys set, the site runs in **demo mode**: the
catalog falls back to placeholder mockups and checkout is disabled with an
explanatory message, so you can still preview the whole customization UI.

## Product catalog

`lib/catalog.ts` defines the featured products (`FEATURED_PRODUCT_DEFS`) by
a search term (e.g. `"Mug"`, `"Hoodie"`) that's matched against Printify's
live blueprint catalog at request time — no hardcoded blueprint/variant IDs
to keep in sync by hand. It picks the first matching blueprint and its first
print provider. If you want a specific blueprint/provider (e.g. a particular
mug supplier), replace the substring match in `liveProduct()` with an exact
`blueprintId`/`printProviderId` you've looked up via the Printify catalog
API.

To add or remove products, edit `FEATURED_PRODUCT_DEFS` in `lib/catalog.ts`.

## Pricing

Retail price = Printify's base cost × `MARKUP_MULTIPLIER` (default 1.8),
rounded to a `.99` price — see `lib/pricing.ts`.

## Limitations / next steps

- **No order history / admin view.** Orders live in Stripe's and Printify's
  dashboards. Add a database if you want your own order list, re-fulfillment
  on webhook failure, or customer accounts.
- **Print area placement is approximate in demo/generic mode.** The canvas
  editor centers the artwork in a box sized from Printify's reported print
  area dimensions, but doesn't know each blueprint's exact pixel offset
  within the mockup photo (Printify doesn't expose that generically) — good
  enough for customers to compose a design, but check a real product photo
  once you go live and adjust `lib/catalog.ts` if needed.
- **Retry duplication.** If the Printify order call succeeds but
  `send_to_production` fails and Stripe retries the webhook, a second order
  could be created. Fine for low volume; add an idempotency table keyed by
  `session.id` if this becomes a real business.
- **No design moderation.** Since customers upload arbitrary images, add
  a moderation step (e.g. an image-safety API call before upload) before
  running this in the open.
