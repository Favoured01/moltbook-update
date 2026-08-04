import { notFound } from "next/navigation";
import { resolveFeaturedProduct, getFeaturedProductDefs } from "@/lib/catalog";
import { DesignStudio } from "@/components/DesignStudio";

export async function generateStaticParams() {
  return getFeaturedProductDefs().map((d) => ({ slug: d.slug }));
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await resolveFeaturedProduct(slug);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
      <DesignStudio product={product} />
    </div>
  );
}
