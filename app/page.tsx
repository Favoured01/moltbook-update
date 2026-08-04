import Link from "next/link";
import { getFeaturedProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export default async function HomePage() {
  const products = await getFeaturedProducts();

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-12 text-center">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
          Your pet, on everything.
        </h1>
        <p className="mt-4 text-lg text-black/60 max-w-2xl mx-auto">
          Upload one photo, pick a product, and check out. We handle the
          printing, packing, and shipping automatically — nothing for us to
          touch in between.
        </p>
        <Link
          href="/products"
          className="inline-block mt-8 rounded-full bg-[var(--color-accent)] text-white px-8 py-3 font-semibold hover:opacity-90 transition"
        >
          Design something now
        </Link>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
        <h2 className="text-2xl font-bold mb-6">Popular products</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="bg-white border-y border-black/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 grid sm:grid-cols-3 gap-8 text-center">
          <div>
            <div className="text-3xl">📸</div>
            <h3 className="font-semibold mt-3">1. Upload</h3>
            <p className="text-sm text-black/60 mt-1">
              Customers upload a photo of their pet and position it live on
              the product.
            </p>
          </div>
          <div>
            <div className="text-3xl">💳</div>
            <h3 className="font-semibold mt-3">2. Checkout</h3>
            <p className="text-sm text-black/60 mt-1">
              Secure Stripe checkout collects payment and shipping details.
            </p>
          </div>
          <div>
            <div className="text-3xl">🚚</div>
            <h3 className="font-semibold mt-3">3. Auto-fulfilled</h3>
            <p className="text-sm text-black/60 mt-1">
              A webhook sends the order straight to Printify for printing and
              shipping — no manual step.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
