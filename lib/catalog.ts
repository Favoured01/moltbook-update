import {
  getBlueprints,
  getPrintProviders,
  getVariants,
  isPrintifyConfigured,
  type PrintifyVariant,
} from "./printify";
import { retailPriceCents } from "./pricing";
import { placeholderMockup } from "./placeholder-mockup";
import type { FeaturedProduct, Placement } from "./types";

interface FeaturedProductDef {
  slug: string;
  name: string;
  description: string;
  /** Case-insensitive substring matched against Printify blueprint titles. */
  searchTerm: string;
  accent: string;
  placement: Placement;
  demoPriceCents: number;
  demoPrintArea: { widthPx: number; heightPx: number };
}

const FEATURED_PRODUCT_DEFS: FeaturedProductDef[] = [
  {
    slug: "mug",
    name: "Pet Portrait Mug",
    description: "An 11oz ceramic mug wearing your pet's best angle.",
    searchTerm: "Mug",
    accent: "#c2703d",
    placement: "front",
    demoPriceCents: 1899,
    demoPrintArea: { widthPx: 900, heightPx: 450 },
  },
  {
    slug: "tee",
    name: "Custom Pet Tee",
    description: "Soft unisex cotton tee, front-printed with your pet.",
    searchTerm: "Unisex",
    accent: "#3d5ac2",
    placement: "front",
    demoPriceCents: 2699,
    demoPrintArea: { widthPx: 900, heightPx: 1100 },
  },
  {
    slug: "tote",
    name: "Pet Tote Bag",
    description: "A canvas tote that carries your pet everywhere.",
    searchTerm: "Tote",
    accent: "#3d9e5a",
    placement: "front",
    demoPriceCents: 2299,
    demoPrintArea: { widthPx: 900, heightPx: 900 },
  },
  {
    slug: "hoodie",
    name: "Cozy Pet Hoodie",
    description: "A heavyweight hoodie featuring your pet up front.",
    searchTerm: "Hoodie",
    accent: "#8a3dc2",
    placement: "front",
    demoPriceCents: 4499,
    demoPrintArea: { widthPx: 900, heightPx: 1100 },
  },
  {
    slug: "phone-case",
    name: "Pet Phone Case",
    description: "Take your pet's picture everywhere your phone goes.",
    searchTerm: "Phone Case",
    accent: "#c23d6f",
    placement: "front",
    demoPriceCents: 2199,
    demoPrintArea: { widthPx: 700, heightPx: 1400 },
  },
];

export function getFeaturedProductDefs(): FeaturedProductDef[] {
  return FEATURED_PRODUCT_DEFS;
}

function demoProduct(def: FeaturedProductDef): FeaturedProduct {
  return {
    slug: def.slug,
    name: def.name,
    description: def.description,
    blueprintId: 0,
    printProviderId: 0,
    mockupImageUrl: placeholderMockup(def.name, def.accent),
    printArea: {
      placement: def.placement,
      widthPx: def.demoPrintArea.widthPx,
      heightPx: def.demoPrintArea.heightPx,
    },
    variants: [
      {
        id: 0,
        title: "One size",
        priceCents: def.demoPriceCents,
        isDefault: true,
      },
    ],
    isLive: false,
  };
}

async function liveProduct(
  def: FeaturedProductDef
): Promise<FeaturedProduct | null> {
  const blueprints = await getBlueprints();
  const match = blueprints.find((b) =>
    b.title.toLowerCase().includes(def.searchTerm.toLowerCase())
  );
  if (!match) return null;

  const providers = await getPrintProviders(match.id);
  const provider = providers[0];
  if (!provider) return null;

  const variantsRes = await getVariants(match.id, provider.id);
  const enabled = variantsRes.variants.filter((v) => v.is_enabled);
  if (enabled.length === 0) return null;

  const withPlaceholders = enabled.find(
    (v) => v.placeholders && v.placeholders.length > 0
  );
  const placeholder =
    withPlaceholders?.placeholders?.find(
      (p) => p.position === def.placement
    ) ?? withPlaceholders?.placeholders?.[0];

  const variants = enabled.slice(0, 12).map((v: PrintifyVariant, i) => ({
    id: v.id,
    title: v.title,
    priceCents: retailPriceCents(v.price),
    isDefault: i === 0,
  }));

  return {
    slug: def.slug,
    name: def.name,
    description: def.description,
    blueprintId: match.id,
    printProviderId: provider.id,
    mockupImageUrl: match.images[0] ?? placeholderMockup(def.name, def.accent),
    printArea: {
      placement: def.placement,
      widthPx: placeholder?.width ?? def.demoPrintArea.widthPx,
      heightPx: placeholder?.height ?? def.demoPrintArea.heightPx,
    },
    variants,
    isLive: true,
  };
}

export async function resolveFeaturedProduct(
  slug: string
): Promise<FeaturedProduct | null> {
  const def = FEATURED_PRODUCT_DEFS.find((d) => d.slug === slug);
  if (!def) return null;

  if (isPrintifyConfigured()) {
    try {
      const live = await liveProduct(def);
      if (live) return live;
    } catch (err) {
      console.error(`Printify catalog lookup failed for "${slug}":`, err);
    }
  }
  return demoProduct(def);
}

export async function getFeaturedProducts(): Promise<FeaturedProduct[]> {
  return Promise.all(
    FEATURED_PRODUCT_DEFS.map((def) => resolveFeaturedProduct(def.slug))
  ).then((products) => products.filter((p): p is FeaturedProduct => p !== null));
}
