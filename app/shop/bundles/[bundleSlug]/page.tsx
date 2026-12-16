"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/shop/cart-context";
import { DeliveryCountdown } from "@/components/shop/storefront/delivery-countdown";
import { formatPesewas } from "@/lib/shop/money";
import type { CartLineItem } from "@/types/shop";

interface ProductImg { storage_path: string; alt: string; sort_order: number; is_lifestyle: boolean; }
interface BundleVariant { id: string; label: string; price_pesewas: number; availability: string; weight_kg: number | null; shop_products: { id: string; name: string; slug: string; shop_brands: { name: string } | null; shop_product_images: ProductImg[]; } | null; }
interface BundleItem { id: string; quantity: number; sort_order: number; shop_product_variants: BundleVariant | null; }
interface Bundle {
  id: string; slug: string; name: string; short_desc: string | null; long_desc: string | null; hero_image: string | null;
  kind: string; pricing_mode: string; discount_pct: number | null; fixed_price_pesewas: number | null;
  shop_bundle_items: BundleItem[];
}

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

export default function BundleDetailPage({ params }: { params: { bundleSlug: string } }) {
  const { add } = useCart();
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    fetch(`/api/shop/bundles/${params.bundleSlug}`)
      .then(r => { if (!r.ok) { setNotFound(true); setLoading(false); return null; } return r.json(); })
      .then((b: Bundle | null) => { if (b) setBundle(b); setLoading(false); });
  }, [params.bundleSlug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 md:px-12">
        <div className="animate-pulse grid gap-10 lg:grid-cols-2">
          <div className="rounded-2xl bg-gray-100 aspect-square" />
          <div className="space-y-4">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="rounded bg-gray-100 h-5" />)}</div>
        </div>
      </main>
    );
  }

  if (notFound || !bundle) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-20 text-center md:px-12">
        <p className="text-gray-400">Bundle not found.</p>
        <Link href="/shop/bundles" className="mt-4 inline-block text-sm font-semibold" style={{ color: "#00b096" }}>
          ← All bundles
        </Link>
      </main>
    );
  }

  const price = computePrice(bundle);
  const original = computeOriginal(bundle);
  const saving = original - price;
  const unavailable = bundle.shop_bundle_items.some(
    i => i.shop_product_variants?.availability === "unavailable"
  );

  const sortedItems = [...bundle.shop_bundle_items].sort((a, b) => a.sort_order - b.sort_order);

  function handleAddBundle() {
    if (unavailable) return;
    const item: CartLineItem = {
      type: "bundle",
      bundleId: bundle!.id,
      productName: bundle!.name,
      variantLabel: `${sortedItems.length} items`,
      quantity: 1,
      unitPricePesewas: price,
      bundleItems: sortedItems.map(i => ({
        variantId: i.shop_product_variants?.id ?? "",
        productName: i.shop_product_variants?.shop_products?.name ?? "",
        variantLabel: i.shop_product_variants?.label ?? "",
        quantity: i.quantity,
      })),
    };
    add(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
      <p className="mb-6 text-xs text-gray-400">
        <Link href="/shop" className="hover:underline">Shop</Link>
        {" › "}
        <Link href="/shop/bundles" className="hover:underline">Bundles</Link>
        {" › "}{bundle.name}
      </p>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Hero image */}
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-gray-50">
          {bundle.hero_image ? (
            <Image
              src={supabaseImgUrl(bundle.hero_image)}
              alt={bundle.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
              className="object-cover"
            />
          ) : (
            <div
              className="flex h-full items-center justify-center"
              style={{ backgroundColor: "rgba(0,176,150,.06)" }}
            >
              <span className="text-7xl">📦</span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-5">
          <div>
            <span
              className="mb-2 inline-block rounded-full px-3 py-0.5 text-xs font-bold text-white"
              style={{ backgroundColor: "#00b096" }}
            >
              {bundle.kind.replace(/_/g, " ")}
            </span>
            <h1 className="mt-2 text-2xl font-bold leading-snug md:text-3xl" style={{ color: "#0a2e30" }}>
              {bundle.name}
            </h1>
            {bundle.short_desc && <p className="mt-2 text-gray-600">{bundle.short_desc}</p>}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold" style={{ color: "#0a2e30" }}>{formatPesewas(price)}</span>
            {saving > 0 && (
              <>
                <span className="text-lg text-gray-400 line-through">{formatPesewas(original)}</span>
                <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-bold text-green-700">
                  Save {formatPesewas(saving)}
                </span>
              </>
            )}
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <DeliveryCountdown compact className="text-sm text-gray-600" />
          </div>

          <button
            onClick={handleAddBundle}
            disabled={unavailable}
            className="rounded-xl py-3.5 text-sm font-bold text-white transition disabled:opacity-40"
            style={{ backgroundColor: added ? "#059669" : "#00b096" }}
          >
            {unavailable ? "Temporarily unavailable" : added ? "Added to cart ✓" : "Add bundle to cart"}
          </button>
        </div>
      </div>

      {/* Bundle contents */}
      <div className="mt-10">
        <h2 className="mb-5 text-lg font-bold" style={{ color: "#0a2e30" }}>What&apos;s in this bundle</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {sortedItems.map(item => {
            const v = item.shop_product_variants;
            if (!v) return null;
            const heroImg = v.shop_products?.shop_product_images
              ?.filter((i: ProductImg) => !i.is_lifestyle)
              ?.sort((a: ProductImg, b: ProductImg) => a.sort_order - b.sort_order)[0];
            return (
              <div key={item.id} className="flex items-center gap-4 rounded-2xl border border-gray-100 p-4">
                <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-gray-50">
                  {heroImg ? (
                    <Image
                      src={supabaseImgUrl(heroImg.storage_path)}
                      alt={heroImg.alt || (v.shop_products?.name ?? "")}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-gray-300 text-xs">img</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400">{v.shop_products?.shop_brands?.name}</p>
                  <p className="font-semibold text-sm truncate" style={{ color: "#0a2e30" }}>
                    {v.shop_products?.name}
                  </p>
                  <p className="text-xs text-gray-500">{v.label} × {item.quantity}</p>
                </div>
                <div className="text-sm font-bold" style={{ color: "#0a2e30" }}>
                  {formatPesewas(v.price_pesewas * item.quantity)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {bundle.long_desc && (
        <div className="mt-10 max-w-2xl">
          <h2 className="mb-4 text-lg font-bold" style={{ color: "#0a2e30" }}>About this bundle</h2>
          <div className="text-sm text-gray-600 whitespace-pre-line">{bundle.long_desc}</div>
        </div>
      )}
    </main>
  );
}
