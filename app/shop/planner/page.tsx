"use client";

import Link from "next/link";

export default function PlannerPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-20 text-center md:px-12">
      <div
        className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl text-2xl"
        style={{ backgroundColor: "rgba(0,176,150,.1)" }}
      >
        🐾
      </div>
      <h1 className="mb-3 text-2xl font-bold" style={{ color: "#0a2e30" }}>
        Diet Planner — Coming Soon
      </h1>
      <p className="mb-6 text-gray-500">
        The personalised feeding plan calculator is being built. In the meantime, browse our dog food range or message us on WhatsApp to get a recommendation.
      </p>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/shop/c/dog-food"
          className="rounded-2xl px-7 py-3 text-sm font-bold text-white transition hover:opacity-90"
          style={{ backgroundColor: "#00b096" }}
        >
          Browse dog food
        </Link>
        <Link
          href="/shop"
          className="rounded-2xl border border-gray-200 px-7 py-3 text-sm font-semibold text-gray-600 transition hover:border-gray-400"
        >
          ← Back to shop
        </Link>
      </div>
    </main>
  );
}
