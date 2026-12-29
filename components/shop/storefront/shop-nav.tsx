"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/shop/cart-context";
import { createClient } from "@/lib/supabase";

export function ShopNav() {
  const { count } = useCart();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => setIsLoggedIn(!!user));
  }, []);

  return (
    <nav
      className="sticky top-0 z-30 border-b border-white/10"
      style={{ backgroundColor: "#0a2e30" }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-12 md:py-4">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Image src="/weblogo.png" alt="DogCareGH" width={36} height={36} className="h-8 w-auto" />
          </Link>
          <Link
            href="/shop"
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: "#00b096" }}
          >
            Shop
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="hidden text-xs font-semibold text-white/50 transition hover:text-white/80 sm:block"
          >
            ← Back to DogCareGH
          </Link>

          {isLoggedIn && (
            <Link href="/shop/orders" className="flex items-center gap-1.5 text-white/60 transition hover:text-white">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span className="text-xs font-semibold">Orders</span>
            </Link>
          )}

          <Link href="/shop/cart" className="relative flex items-center gap-2">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="rgba(255,255,255,.75)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            {count > 0 && (
              <span
                className="absolute -right-2 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                style={{ backgroundColor: "#00b096" }}
              >
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </nav>
  );
}
