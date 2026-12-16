"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPesewas } from "@/lib/shop/money";

interface BundleItem { id: string; quantity: number; shop_product_variants: { price_pesewas: number } | null; }
interface Bundle { id: string; slug: string; name: string; short_desc: string | null; hero_image: string | null; kind: string; pricing_mode: string; discount_pct: number | null; fixed_price_pesewas: number | null; shop_bundle_items: BundleItem[]; }

function supabaseImgUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/shop-media/${path}`;
}

function computePrice(b: Bundle): number {
  if (b.pricing_mode === "fixed" && b.fixed_price_pesewas != null) return b.fixed_price_pesewas;
  const sum = b.shop_bundle_items.reduce((acc, i) => acc + (i.shop_product_variants?.price_pesewas ?? 0) * i.quantity, 0);
  return Math.round(sum * (1 - (b.discount_pct ?? 0) / 100));
}

function computeOriginal(b: Bundle): number {
  return b.shop_bundle_items.reduce((acc, i) => acc + (i.shop_product_variants?.price_pesewas ?? 0) * i.quantity, 0);
}

export default function BundlesPage() {
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/shop/bundles")
      .then(r => r.json())
      .then(data => { setBundles(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
      <div className="mb-8">
        <p className="mb-1 text-xs text-gray-400">
          <Link href="/shop" className="hover:underline">Shop</Link> › Bundles
        </p>
        <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>Monthly bundles</h1>
        <p className="mt-1 text-sm text-gray-500">Save when you buy the full month&apos;s supply</p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl bg-gray-100 aspect-square" />
          ))}
        </div>
      ) : bundles.length === 0 ? (
        <div className="py-20 text-center text-sm text-gray-400">
          No bundles available yet.{" "}
          <Link href="/shop" className="underline" style={{ color: "#00b096" }}>Browse individual products</Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {bundles.map(b => {
            const price = computePrice(b);
            const original = computeOriginal(b);
            const saving = original - price;
            return (
              <Link
                key={b.id}
                href={`/shop/bundles/${b.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="relative aspect-square overflow-hidden bg-gray-50">
                  {b.hero_image ? (
                    <Image
                      src={supabaseImgUrl(b.hero_image)}
                      alt={b.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="flex h-full items-center justify-center"
                      style={{ backgroundColor: "rgba(0,176,150,.06)" }}
                    >
                      <span className="text-5xl">📦</span>
                    </div>
                  )}
                  {saving > 0 && (
                    <div
                      className="absolute right-4 top-4 rounded-full px-3 py-1.5 text-xs font-bold text-white"
                      style={{ backgroundColor: "#00b096" }}
                    >
                      Save {formatPesewas(saving)}
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="mb-1 font-bold text-lg" style={{ color: "#0a2e30" }}>{b.name}</h2>
                  {b.short_desc && <p className="mb-3 text-sm text-gray-500 line-clamp-2">{b.short_desc}</p>}
                  <div className="mt-auto flex items-baseline gap-2">
                    <span className="text-xl font-bold" style={{ color: "#0a2e30" }}>{formatPesewas(price)}</span>
                    {saving > 0 && (
                      <span className="text-sm text-gray-400 line-through">{formatPesewas(original)}</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-400">{b.shop_bundle_items.length} items · {b.kind.replace(/_/g, " ")}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
