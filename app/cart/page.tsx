"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart-context";
import { formatCents } from "@/lib/pricing";

export default function CartPage() {
  const { items, removeItem, setQuantity, totalCents } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Checkout failed");
      window.location.href = json.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-20 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link
          href="/products"
          className="inline-block mt-6 rounded-full bg-[var(--color-accent)] text-white px-8 py-3 font-semibold"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-extrabold mb-8">Your cart</h1>

      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex gap-4 bg-white border border-black/10 rounded-2xl p-4"
          >
            <div className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-[var(--color-bg)]">
              <Image
                src={item.previewImageUrl}
                alt={item.productName}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <div className="flex-1">
              <p className="font-semibold">{item.productName}</p>
              <p className="text-sm text-black/60">
                {item.variantTitle}
                {item.petName ? ` · ${item.petName}` : ""}
              </p>
              <div className="mt-2 flex items-center gap-3">
                <label className="text-sm">
                  Qty{" "}
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={item.quantity}
                    onChange={(e) =>
                      setQuantity(item.id, Number(e.target.value))
                    }
                    className="w-16 rounded border border-black/15 px-2 py-1"
                  />
                </label>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-sm text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
            <div className="font-semibold whitespace-nowrap">
              {formatCents(item.priceCents * item.quantity)}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-6">
        <span className="text-lg font-bold">Total</span>
        <span className="text-lg font-bold">{formatCents(totalCents)}</span>
      </div>

      {error && <p className="text-sm text-red-600 mt-4">{error}</p>}

      <button
        onClick={checkout}
        disabled={loading}
        className="mt-6 w-full rounded-full bg-[var(--color-accent)] text-white px-8 py-3 font-semibold hover:opacity-90 transition disabled:opacity-50"
      >
        {loading ? "Redirecting to checkout…" : "Checkout"}
      </button>
    </div>
  );
}
