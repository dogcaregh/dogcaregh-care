"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/lib/shop/cart-context";
import { formatPesewas } from "@/lib/shop/money";
import { createClient } from "@/lib/supabase";

function SuccessInner() {
  const searchParams = useSearchParams();
  const { clear } = useCart();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const ref   = searchParams.get("ref")   ?? "";
  const name  = searchParams.get("name")  ?? "";
  const total = Number(searchParams.get("total") ?? "0");

  useEffect(() => {
    clear();
    createClient().auth.getUser().then(({ data: { user } }) => setIsLoggedIn(!!user));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center md:px-12">
      <div
        className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full text-3xl"
        style={{ backgroundColor: "rgba(0,176,150,.12)" }}
      >
        ✓
      </div>

      <h1 className="mb-2 text-2xl font-bold" style={{ color: "#0a2e30" }}>Order confirmed!</h1>
      {name && (
        <p className="mb-1 text-gray-500">Thank you, {name}.</p>
      )}
      <p className="mb-6 text-sm text-gray-400">
        A confirmation has been sent to your email.
      </p>

      <div className="mb-8 overflow-hidden rounded-2xl border border-gray-100 bg-white">
        <div className="border-b border-gray-100 px-5 py-4">
          <p className="text-xs text-gray-400">Order reference</p>
          <p className="mt-0.5 text-lg font-bold tracking-wide" style={{ color: "#0a2e30" }}>{ref}</p>
        </div>
        {total > 0 && (
          <div className="px-5 py-4">
            <p className="text-xs text-gray-400">Total paid</p>
            <p className="mt-0.5 text-lg font-bold" style={{ color: "#0a2e30" }}>{formatPesewas(total)}</p>
          </div>
        )}
      </div>

      <div
        className="mb-8 rounded-2xl px-5 py-5 text-sm text-left"
        style={{ backgroundColor: "rgba(0,176,150,.06)" }}
      >
        <p className="mb-2 font-semibold" style={{ color: "#0a2e30" }}>What happens next?</p>
        <ul className="space-y-1.5 text-gray-500">
          <li>✓ Your order is being prepared</li>
          <li>✓ We deliver to you on the next Wednesday or Sunday</li>
          <li>✓ You&apos;ll get a WhatsApp or email reminder when it&apos;s time to restock</li>
        </ul>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/shop"
          className="rounded-2xl px-7 py-3 text-sm font-bold text-white transition hover:opacity-90"
          style={{ backgroundColor: "#00b096" }}
        >
          Continue shopping
        </Link>
        {isLoggedIn && (
          <Link
            href="/shop/orders"
            className="rounded-2xl border px-7 py-3 text-sm font-semibold transition hover:opacity-90"
            style={{ borderColor: "#00b096", color: "#00b096" }}
          >
            View my orders
          </Link>
        )}
        <Link
          href="/"
          className="rounded-2xl border border-gray-200 px-7 py-3 text-sm font-semibold text-gray-600 transition hover:border-gray-400"
        >
          Back to DogCareGH
        </Link>
      </div>
    </main>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="animate-pulse text-sm text-gray-400">Loading…</div>
      </div>
    }>
      <SuccessInner />
    </Suspense>
  );
}
