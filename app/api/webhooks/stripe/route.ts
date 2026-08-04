import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createOrder, sendToProduction } from "@/lib/printify";
import { decodeOrderLines } from "@/lib/order-metadata";
import type { PrintifyAddress, PrintifyOrderLineItem } from "@/lib/printify";

export const runtime = "nodejs";

/**
 * This is the automation hinge: Stripe confirms payment here, and we push
 * the order straight into Printify's production queue with no human in the
 * loop. If this fails, we return a 5xx so Stripe retries delivery — but note
 * a retry could submit a duplicate Printify order if the first attempt
 * partially succeeded. For a v1 (no database) this is an accepted trade-off;
 * add an idempotency store keyed by session.id if duplicate orders become a
 * real problem.
 */
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 500 });
  }

  const rawBody = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const orderLines = decodeOrderLines(session.metadata);
  if (orderLines.length === 0) {
    console.error("No order metadata on session", session.id);
    return NextResponse.json({ error: "Missing order data." }, { status: 400 });
  }

  const address = buildPrintifyAddress(session);
  if (!address) {
    console.error("Missing shipping address on session", session.id);
    return NextResponse.json({ error: "Missing shipping address." }, { status: 400 });
  }

  const lineItems: PrintifyOrderLineItem[] = orderLines.map((line) => ({
    blueprint_id: line.bp,
    print_provider_id: line.pp,
    variant_id: line.v,
    quantity: line.qty,
    print_areas: { [line.pl]: line.img },
  }));

  try {
    const order = await createOrder({
      external_id: session.id,
      label: `Funn Pet Prints order ${session.id}`,
      line_items: lineItems,
      shipping_method: 1,
      send_shipping_notification: true,
      address_to: address,
    });
    await sendToProduction(order.id);
  } catch (err) {
    console.error("Failed to submit order to Printify:", err);
    return NextResponse.json({ error: "Fulfillment failed." }, { status: 502 });
  }

  return NextResponse.json({ received: true });
}

function buildPrintifyAddress(
  session: Stripe.Checkout.Session
): PrintifyAddress | null {
  const shipping = session.collected_information?.shipping_details;
  const details = session.customer_details;
  const addr = shipping?.address ?? details?.address;
  if (!addr || !addr.line1 || !addr.city || !addr.country) return null;

  const fullName = shipping?.name ?? details?.name ?? "Customer";
  const [firstName, ...rest] = fullName.trim().split(/\s+/);

  return {
    first_name: firstName || "Customer",
    last_name: rest.join(" ") || "-",
    email: details?.email ?? "",
    phone: details?.phone ?? "",
    country: addr.country,
    region: addr.state ?? "",
    address1: addr.line1,
    address2: addr.line2 ?? undefined,
    city: addr.city,
    zip: addr.postal_code ?? "",
  };
}
