const PRINTIFY_API_BASE = "https://api.printify.com/v1";

function apiKey(): string {
  const key = process.env.PRINTIFY_API_KEY;
  if (!key) throw new Error("PRINTIFY_API_KEY is not set");
  return key;
}

function shopId(): string {
  const id = process.env.PRINTIFY_SHOP_ID;
  if (!id) throw new Error("PRINTIFY_SHOP_ID is not set");
  return id;
}

export function isPrintifyConfigured(): boolean {
  return Boolean(process.env.PRINTIFY_API_KEY && process.env.PRINTIFY_SHOP_ID);
}

async function printifyFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PRINTIFY_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    // Catalog data changes rarely; cache briefly server-side.
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Printify API ${res.status} on ${path}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export interface PrintifyBlueprint {
  id: number;
  title: string;
  brand: string;
  model: string;
  images: string[];
}

export interface PrintifyPrintProvider {
  id: number;
  title: string;
}

export interface PrintifyPlaceholder {
  position: string;
  height: number;
  width: number;
}

export interface PrintifyVariant {
  id: number;
  title: string;
  price: number; // cents, provider's base cost
  is_enabled: boolean;
  placeholders?: PrintifyPlaceholder[];
}

export interface PrintifyVariantsResponse {
  id: number;
  title: string;
  variants: PrintifyVariant[];
}

export async function getBlueprints(): Promise<PrintifyBlueprint[]> {
  return printifyFetch<PrintifyBlueprint[]>("/catalog/blueprints.json");
}

export async function getPrintProviders(
  blueprintId: number
): Promise<PrintifyPrintProvider[]> {
  return printifyFetch<PrintifyPrintProvider[]>(
    `/catalog/blueprints/${blueprintId}/print_providers.json`
  );
}

export async function getVariants(
  blueprintId: number,
  printProviderId: number
): Promise<PrintifyVariantsResponse> {
  return printifyFetch<PrintifyVariantsResponse>(
    `/catalog/blueprints/${blueprintId}/print_providers/${printProviderId}/variants.json`
  );
}

/** Uploads a design (as a data URL / base64 PNG) to the merchant's Printify media library. */
export async function uploadImage(
  fileName: string,
  base64Contents: string
): Promise<{ id: string; preview_url: string }> {
  return printifyFetch<{ id: string; preview_url: string }>(
    "/uploads/images.json",
    {
      method: "POST",
      body: JSON.stringify({ file_name: fileName, contents: base64Contents }),
      // uploads must not be cached
      next: undefined,
      cache: "no-store",
    }
  );
}

export interface PrintifyOrderLineItem {
  print_provider_id: number;
  blueprint_id: number;
  variant_id: number;
  quantity: number;
  print_areas: Record<string, string>; // placement -> printify image id
}

export interface PrintifyAddress {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  country: string;
  region: string;
  address1: string;
  address2?: string;
  city: string;
  zip: string;
}

export interface CreateOrderPayload {
  external_id: string;
  label: string;
  line_items: PrintifyOrderLineItem[];
  shipping_method: number;
  send_shipping_notification: boolean;
  address_to: PrintifyAddress;
}

/**
 * Creates an order directly from print-ready images without a pre-existing
 * product ("unstructured" order) — Printify generates the product behind the
 * scenes. This is what makes single-item, on-demand personalization viable.
 */
export async function createOrder(
  payload: CreateOrderPayload
): Promise<{ id: string }> {
  return printifyFetch<{ id: string }>(`/shops/${shopId()}/orders.json`, {
    method: "POST",
    body: JSON.stringify(payload),
    cache: "no-store",
  });
}

/** Submits a created (draft) order into actual print production — no human click required. */
export async function sendToProduction(orderId: string): Promise<unknown> {
  return printifyFetch(
    `/shops/${shopId()}/orders/${orderId}/send_to_production.json`,
    { method: "POST", cache: "no-store" }
  );
}
