import Image from "next/image";
import Link from "next/link";
import type { FeaturedProduct } from "@/lib/types";
import { formatCents } from "@/lib/pricing";

export function ProductCard({ product }: { product: FeaturedProduct }) {
  const price = product.variants.find((v) => v.isDefault) ?? product.variants[0];

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block bg-white rounded-2xl border border-black/10 overflow-hidden hover:shadow-lg transition-shadow"
    >
      <div className="relative aspect-square bg-[var(--color-bg)]">
        <Image
          src={product.mockupImageUrl}
          alt={product.name}
          fill
          unoptimized={product.mockupImageUrl.startsWith("data:")}
          className="object-cover group-hover:scale-[1.03] transition-transform"
        />
        {!product.isLive && (
          <span className="absolute top-2 left-2 bg-black/70 text-white text-[11px] px-2 py-1 rounded-full">
            Demo
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold">{product.name}</h3>
        <p className="text-sm text-black/60 mt-1 line-clamp-2">
          {product.description}
        </p>
        {price && (
          <p className="mt-3 font-bold text-[var(--color-accent)]">
            {formatCents(price.priceCents)}
          </p>
        )}
      </div>
    </Link>
  );
}
