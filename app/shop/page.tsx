"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/shop/storefront/product-card";
import { DeliveryCountdown } from "@/components/shop/storefront/delivery-countdown";
import { formatPesewas } from "@/lib/shop/money";
import Image from "next/image";

interface ProductImage { storage_path: string; alt: string; sort_order: number; is_lifestyle: boolean; variant_id: string | null; }
interface Variant { id: string; label: string; price_pesewas: number; compare_at_pesewas: number | null; availability: string; is_default: boolean; sort_order: number; }
interface Product { id: string; slug: string; name: string; short_desc: string | null; is_featured: boolean; allergen_tags: string[]; life_stages: string[]; size_classes: string[]; shop_brands: { id: string; name: string } | null; shop_categories: { id: string; slug: string; name: string } | null; shop_product_variants: Variant[]; shop_product_images: ProductImage[]; }

interface BundleItem { id: string; quantity: number; shop_product_variants: { price_pesewas: number } | null; }
interface Bundle { id: string; slug: string; name: string; short_desc: string | null; hero_image: string | null; pricing_mode: string; discount_pct: number | null; fixed_price_pesewas: number | null; shop_bundle_items: BundleItem[]; }

const FILTER_CHIPS = [
  { label: "All", value: "" },
  { label: "Puppy", value: "puppy" },
  { label: "Adult", value: "adult" },
  { label: "Senior", value: "senior" },
  { label: "Small breed", value: "small" },
  { label: "Large breed", value: "large" },
  { label: "Giant breed", value: "giant" },
];

function supabaseImgUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/shop-media/${path}`;
}

function computeBundlePrice(b: Bundle): number {
  if (b.pricing_mode === "fixed" && b.fixed_price_pesewas != null) return b.fixed_price_pesewas;
  const sum = b.shop_bundle_items.reduce((acc, i) => acc + (i.shop_product_variants?.price_pesewas ?? 0) * i.quantity, 0);
  return Math.round(sum * (1 - (b.discount_pct ?? 0) / 100));
}

function computeBundleOriginal(b: Bundle): number {
  return b.shop_bundle_items.reduce((acc, i) => acc + (i.shop_product_variants?.price_pesewas ?? 0) * i.quantity, 0);
}

export default function ShopLandingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [lifeStageFilter, setLifeStageFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({ limit: "12" });
    if (lifeStageFilter) {
      if (["small", "large", "giant"].includes(lifeStageFilter)) {
        params.set("size_class", lifeStageFilter);
      } else {
        params.set("life_stage", lifeStageFilter);
      }
    }
    fetch(`/api/shop/products?${params}`)
      .then(r => r.json())
      .then(data => { setProducts(data.products ?? []); setLoading(false); });
  }, [lifeStageFilter]);

  useEffect(() => {
    fetch("/api/shop/bundles")
      .then(r => r.json())
      .then(data => setBundles(Array.isArray(data) ? data.slice(0, 4) : []));
  }, []);

  const HOW_IT_WORKS = [
    { step: "1", title: "Build your dog's plan", desc: "Tell us your dog's breed, age and any allergies. We calculate the right food and quantity." },
    { step: "2", title: "Order by the cutoff", desc: "Order by Tuesday 12:00 for Wednesday, or Friday 17:00 for Sunday delivery." },
    { step: "3", title: "Delivered to your door", desc: "Premium dog food delivered across Accra, twice a week." },
    { step: "4", title: "We remind you next month", desc: "Get a WhatsApp or email reminder when it's time to restock. Stop anytime." },
  ];

  return (
    <main>
      {/* Hero */}
      <section className="relative flex min-h-[560px] flex-col items-center justify-center px-4 py-24 text-center md:min-h-[640px]">
        {/* Background image */}
        <Image
          src="/services/dog-daycare.jpg"
          alt=""
          fill
          className="object-cover object-center"
          sizes="100vw"
          priority
          aria-hidden="true"
        />
        {/* Dark overlay */}
        <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(10,46,48,0.82) 0%, rgba(10,46,48,0.72) 60%, rgba(10,46,48,0.88) 100%)" }} />
        {/* Teal glow */}
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 60% 50% at 50% 40%, rgba(0,176,150,0.15), transparent)" }} />

        <div className="relative z-10 mx-auto max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest" style={{ color: "#00b096" }}>
            Premium dog food · Delivered twice a week
          </p>
          <h1 className="mb-5 text-4xl font-bold leading-tight text-white md:text-5xl">
            The right food,<br />delivered to your door
          </h1>
          <p className="mb-8 text-lg text-white/70">
            Tell us about your dog and we&apos;ll build a personalised monthly feeding plan — then deliver it to you in Accra every Wednesday and Sunday.
          </p>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/shop/planner"
              className="rounded-2xl px-7 py-3.5 text-sm font-bold text-white transition hover:opacity-90"
              style={{ backgroundColor: "#00b096" }}
            >
              Build my dog&apos;s plan
            </Link>
            <Link
              href="/shop/c/dog-food"
              className="rounded-2xl border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              Shop dog food →
            </Link>
          </div>
        </div>
      </section>

      {/* Delivery strip */}
      <div
        className="border-b border-white/10 py-4 text-center"
        style={{ backgroundColor: "#061e20" }}
      >
        <DeliveryCountdown />
      </div>

      {/* Diet planner CTA */}
      <section className="mx-auto max-w-6xl px-4 py-12 md:px-12">
        <div
          className="relative flex flex-col overflow-hidden rounded-3xl md:flex-row"
          style={{ background: "linear-gradient(135deg, #0a2e30 0%, #0d3d40 100%)" }}
        >
          {/* Text side */}
          <div className="relative z-10 flex flex-1 flex-col justify-center px-8 py-10 md:px-12 md:py-12">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest" style={{ color: "#00b096" }}>
              Free · Takes 2 minutes
            </p>
            <h2 className="mb-3 text-2xl font-bold text-white md:text-3xl">
              Not sure what your dog should eat?
            </h2>
            <p className="mb-6 text-white/70">
              Enter your dog&apos;s breed, age and any allergies. We&apos;ll calculate the right food, the right amount, and the best monthly bundle — based on the feeding guide on the bag.
            </p>
            <div>
              <Link
                href="/shop/planner"
                className="inline-block rounded-2xl px-7 py-3 text-sm font-bold text-white transition hover:opacity-90"
                style={{ backgroundColor: "#00b096" }}
              >
                Start the diet planner →
              </Link>
            </div>
          </div>
          {/* Product image side */}
          <div className="relative hidden h-64 w-72 shrink-0 md:block">
            <Image
              src="/shop-panel.jpg"
              alt="G.C. Classic dog food"
              fill
              className="object-cover object-center"
              sizes="288px"
            />
            <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to right, #0a2e30 0%, transparent 40%)" }} />
          </div>
        </div>
      </section>

      {/* Monthly bundles */}
      {bundles.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-12 md:px-12">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-xl font-bold" style={{ color: "#0a2e30" }}>Monthly bundles</h2>
              <p className="mt-1 text-sm text-gray-500">Save when you buy the full month&apos;s supply</p>
            </div>
            <Link href="/shop/bundles" className="text-sm font-semibold transition" style={{ color: "#00b096" }}>
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {bundles.map(b => {
              const price = computeBundlePrice(b);
              const original = computeBundleOriginal(b);
              const saving = original - price;
              return (
                <Link
                  key={b.id}
                  href={`/shop/bundles/${b.slug}`}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="relative aspect-square overflow-hidden bg-gray-50">
                    {b.hero_image ? (
                      <Image
                        src={supabaseImgUrl(b.hero_image)}
                        alt={b.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 25vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center" style={{ backgroundColor: "rgba(0,176,150,.06)" }}>
                        <span className="text-4xl">📦</span>
                      </div>
                    )}
                    {saving > 0 && (
                      <div
                        className="absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold text-white"
                        style={{ backgroundColor: "#00b096" }}
                      >
                        Save {formatPesewas(saving)}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold leading-snug" style={{ color: "#0a2e30" }}>{b.name}</h3>
                    {b.short_desc && <p className="mt-1 text-xs text-gray-500 line-clamp-2">{b.short_desc}</p>}
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-base font-bold" style={{ color: "#0a2e30" }}>{formatPesewas(price)}</span>
                      {saving > 0 && (
                        <span className="text-sm text-gray-400 line-through">{formatPesewas(original)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured products */}
      <section className="mx-auto max-w-6xl px-4 pb-14 md:px-12">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold" style={{ color: "#0a2e30" }}>Shop dog food</h2>
            <p className="mt-1 text-sm text-gray-500">Filter by your dog&apos;s life stage or size</p>
          </div>
          <Link href="/shop/c/dog-food" className="text-sm font-semibold transition" style={{ color: "#00b096" }}>
            All products →
          </Link>
        </div>

        {/* Filter chips */}
        <div className="mb-6 flex flex-wrap gap-2">
          {FILTER_CHIPS.map(chip => (
            <button
              key={chip.value}
              onClick={() => setLifeStageFilter(chip.value)}
              className="rounded-full border px-4 py-1.5 text-xs font-semibold transition"
              style={lifeStageFilter === chip.value
                ? { backgroundColor: "#0a2e30", borderColor: "#0a2e30", color: "white" }
                : { backgroundColor: "white", borderColor: "rgba(0,0,0,.12)", color: "#0a2e30" }
              }
            >
              {chip.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl bg-gray-100 aspect-[4/5]" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400">
            No products yet — check back soon or{" "}
            <a href="https://wa.me/233XXXXXXXXX" className="underline" style={{ color: "#00b096" }}>
              message us on WhatsApp
            </a>.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map(p => (
              <ProductCard
                key={p.id}
                slug={p.slug}
                name={p.name}
                short_desc={p.short_desc}
                brandName={p.shop_brands?.name}
                variants={p.shop_product_variants}
                images={p.shop_product_images}
              />
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section
        className="px-4 py-14 md:px-12"
        style={{ backgroundColor: "#f8fffe" }}
      >
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-10 text-center text-2xl font-bold" style={{ color: "#0a2e30" }}>
            How it works
          </h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map(step => (
              <div key={step.step} className="flex flex-col items-center text-center">
                <div
                  className="mb-4 flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white"
                  style={{ backgroundColor: "#00b096" }}
                >
                  {step.step}
                </div>
                <h3 className="mb-2 font-semibold" style={{ color: "#0a2e30" }}>{step.title}</h3>
                <p className="text-sm text-gray-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust section */}
      <section
        className="border-t border-black/5 px-4 py-10 text-center md:px-12"
        style={{ backgroundColor: "#0a2e30" }}
      >
        <div className="mx-auto max-w-2xl">
          <p className="mb-2 text-sm font-semibold text-white">From the team behind DogCareGH</p>
          <p className="text-sm text-white/50">
            K9 professionals since 2014 · 500+ dogs cared for across Accra ·{" "}
            <a
              href="https://wa.me/233XXXXXXXXX"
              className="underline transition hover:text-white/80"
              style={{ color: "#00b096" }}
            >
              WhatsApp support
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
