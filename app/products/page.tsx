import { getFeaturedProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export default async function ProductsPage() {
  const products = await getFeaturedProducts();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-extrabold mb-2">Shop</h1>
      <p className="text-black/60 mb-8">
        Pick a product, then upload your pet&apos;s photo to customize it.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </div>
  );
}
