import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { isStripeConfigured, stripe } from "@/lib/stripe";
import { encodeOrderLines } from "@/lib/order-metadata";
import type { CartItem, OrderLine } from "@/lib/types";

type AllowedCountries =
  Stripe.Checkout.SessionCreateParams.ShippingAddressCollection["allowed_countries"];

const ALLOWED_COUNTRIES = (
  process.env.SHIPPING_COUNTRIES ?? "US,CA,GB,AU,DE,FR,IE,NZ"
)
  .split(",")
  .map((c) => c.trim().toUpperCase()) as AllowedCountries;

export async function POST(req: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe is not configured on this deployment yet." },
      { status: 503 }
    );
  }

  const { items } = (await req.json()) as { items?: CartItem[] };
  if (!items || items.length === 0) {
    return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
  }

  const demoItems = items.filter((i) => !i.printifyImageId);
  if (demoItems.length > 0) {
    return NextResponse.json(
      {
        error:
          "One or more items are demo products. Connect Printify to purchase real products.",
      },
      { status: 400 }
    );
  }

  const orderLines: OrderLine[] = items.map((item) => ({
    bp: item.blueprintId,
    pp: item.printProviderId,
    v: item.variantId,
    qty: item.quantity,
    img: item.printifyImageId as string,
    name: item.productName,
    pet: item.petName,
    pl: item.placement,
  }));

  const origin = process.env.NEXT_PUBLIC_BASE_URL ?? req.nextUrl.origin;

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: items.map((item) => ({
        price_data: {
          currency: "usd",
          product_data: {
            name: item.petName
              ? `${item.productName} — ${item.petName}`
              : item.productName,
            description: item.variantTitle,
          },
          unit_amount: item.priceCents,
        },
        quantity: item.quantity,
      })),
      shipping_address_collection: { allowed_countries: ALLOWED_COUNTRIES },
      phone_number_collection: { enabled: true },
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/cancel`,
      metadata: encodeOrderLines(orderLines),
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe session creation failed:", err);
    return NextResponse.json(
      { error: "Could not start checkout." },
      { status: 502 }
    );
  }
}
