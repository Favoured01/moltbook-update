"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-context";

export function Header() {
  const { count } = useCart();

  return (
    <header className="border-b border-black/10 bg-[var(--color-bg)]/95 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="font-bold text-xl tracking-tight">
          🐾 Funn <span className="text-[var(--color-accent)]">Pet Prints</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="/products" className="hover:text-[var(--color-accent)]">
            Shop
          </Link>
          <Link href="/cart" className="relative hover:text-[var(--color-accent)]">
            Cart
            {count > 0 && (
              <span className="absolute -top-2 -right-3 bg-[var(--color-accent)] text-white text-[11px] rounded-full w-5 h-5 flex items-center justify-center">
                {count}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
