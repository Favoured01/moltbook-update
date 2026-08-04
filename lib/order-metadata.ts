import type { OrderLine } from "./types";

/**
 * Stripe Checkout Session metadata values are capped at 500 characters each.
 * Rather than stand up a database just to bridge "payment succeeded" ->
 * "submit to Printify", we serialize the cart into metadata itself, chunked
 * to fit, and reassemble it in the webhook handler.
 */
const CHUNK_SIZE = 480;

export function encodeOrderLines(lines: OrderLine[]): Record<string, string> {
  const json = JSON.stringify(lines);
  const chunks: string[] = [];
  for (let i = 0; i < json.length; i += CHUNK_SIZE) {
    chunks.push(json.slice(i, i + CHUNK_SIZE));
  }
  const metadata: Record<string, string> = { cart_chunks: String(chunks.length) };
  chunks.forEach((chunk, i) => {
    metadata[`cart_${i}`] = chunk;
  });
  return metadata;
}

export function decodeOrderLines(
  metadata: Record<string, string> | null | undefined
): OrderLine[] {
  if (!metadata) return [];
  const count = Number(metadata.cart_chunks ?? "0");
  if (!count) return [];
  let json = "";
  for (let i = 0; i < count; i++) {
    json += metadata[`cart_${i}`] ?? "";
  }
  try {
    return JSON.parse(json) as OrderLine[];
  } catch (err) {
    console.error("Failed to decode order metadata:", err);
    return [];
  }
}
