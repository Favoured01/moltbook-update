export type Placement = "front" | "back";

export interface ProductVariant {
  id: number;
  title: string;
  priceCents: number; // retail price shown to the customer
  isDefault: boolean;
}

export interface PrintArea {
  placement: Placement;
  widthPx: number;
  heightPx: number;
}

export interface FeaturedProduct {
  slug: string;
  name: string;
  description: string;
  blueprintId: number;
  printProviderId: number;
  mockupImageUrl: string;
  printArea: PrintArea;
  variants: ProductVariant[];
  /** True when this came from the Printify catalog; false when serving the static demo fallback. */
  isLive: boolean;
}

export interface DesignTransform {
  /** 0-1, position of the image's center within the print area, x axis */
  x: number;
  /** 0-1, position of the image's center within the print area, y axis */
  y: number;
  /** scale relative to the print area's shorter dimension */
  scale: number;
  rotationDeg: number;
}

export interface CartItem {
  id: string;
  productSlug: string;
  productName: string;
  blueprintId: number;
  printProviderId: number;
  variantId: number;
  variantTitle: string;
  priceCents: number;
  quantity: number;
  petName: string;
  previewImageUrl: string;
  /** Printify image id for the uploaded/composited artwork, set once uploaded. */
  printifyImageId: string | null;
  placement: Placement;
}

/** Compact shape persisted into Stripe Checkout Session metadata (one entry per cart line). */
export interface OrderLine {
  bp: number; // blueprintId
  pp: number; // printProviderId
  v: number; // variantId
  qty: number;
  img: string; // printify image id
  name: string; // productName
  pet: string; // petName
  pl: Placement; // placement
}
