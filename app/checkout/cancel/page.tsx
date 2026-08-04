import Link from "next/link";

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-24 text-center">
      <h1 className="text-3xl font-extrabold">Checkout canceled</h1>
      <p className="text-black/60 mt-3">
        No charge was made. Your cart is still saved if you&apos;d like to
        finish your order.
      </p>
      <Link
        href="/cart"
        className="inline-block mt-8 rounded-full bg-[var(--color-accent)] text-white px-8 py-3 font-semibold"
      >
        Back to cart
      </Link>
    </div>
  );
}
