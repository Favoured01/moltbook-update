"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";

export default function CheckoutSuccessPage() {
  const { clear } = useCart();

  useEffect(() => {
    clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-24 text-center">
      <div className="text-5xl">🎉</div>
      <h1 className="text-3xl font-extrabold mt-4">Order confirmed!</h1>
      <p className="text-black/60 mt-3">
        Thanks for your order — it&apos;s already on its way to production.
        Printify will print, pack, and ship it straight to you, and Stripe
        has emailed you a receipt.
      </p>
      <Link
        href="/products"
        className="inline-block mt-8 rounded-full bg-[var(--color-accent)] text-white px-8 py-3 font-semibold"
      >
        Keep shopping
      </Link>
    </div>
  );
}
