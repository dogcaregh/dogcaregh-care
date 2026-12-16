"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas, ghsToPesewas, pesewasToGhs } from "@/lib/shop/money";
import type { ShopBundleKind, ShopPricingMode } from "@/types/shop";

interface BundleItem {
  id: string;
  quantity: number;
  sort_order: number;
  shop_product_variants: {
    id: string;
    label: string;
    price_pesewas: number;
    shop_products: { id: string; name: string; slug: string } | null;
  } | null;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  kind: ShopBundleKind;
  pricing_mode: ShopPricingMode;
  discount_pct: number | null;
  fixed_price_pesewas: number | null;
  is_active: boolean;
  short_desc: string | null;
  long_desc: string | null;
  shop_bundle_items: BundleItem[];
}

const KINDS: ShopBundleKind[] = ["curated", "planner", "starter_kit"];
const PRICING_MODES: ShopPricingMode[] = ["sum_minus_pct", "fixed"];

export default function EditBundlePage({ params }: { params: { id: string } }) {
  useAdminGuard();
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [kind, setKind] = useState<ShopBundleKind>("curated");
  const [pricingMode, setPricingMode] = useState<ShopPricingMode>("sum_minus_pct");
  const [discountPct, setDiscountPct] = useState(0);
  const [fixedPricePesewas, setFixedPricePesewas] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [shortDesc, setShortDesc] = useState("");
  const [longDesc, setLongDesc] = useState("");
  const [items, setItems] = useState<BundleItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/shop/admin/bundles/${params.id}`)
      .then(r => r.json())
      .then((b: Bundle) => {
        setBundle(b);
        setName(b.name);
        setSlug(b.slug);
        setKind(b.kind);
        setPricingMode(b.pricing_mode);
        setDiscountPct(b.discount_pct ?? 0);
        setFixedPricePesewas(b.fixed_price_pesewas);
        setIsActive(b.is_active);
        setShortDesc(b.short_desc ?? "");
        setLongDesc(b.long_desc ?? "");
        setItems(b.shop_bundle_items ?? []);
      });
  }, [params.id]);

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/shop/admin/bundles/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug,
        kind,
        pricing_mode: pricingMode,
        discount_pct: discountPct,
        fixed_price_pesewas: fixedPricePesewas,
        is_active: isActive,
        short_desc: shortDesc || null,
        long_desc: longDesc || null,
      }),
    });
    if (!res.ok) {
      setError((await res.json()).error ?? "Save failed");
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  }

  // Compute totals
  const sumPesewas = items.reduce((acc, item) => {
    return acc + (item.shop_product_variants?.price_pesewas ?? 0) * item.quantity;
  }, 0);

  const bundlePrice = pricingMode === "fixed" && fixedPricePesewas != null
    ? fixedPricePesewas
    : Math.round(sumPesewas * (1 - (discountPct ?? 0) / 100));

  if (!bundle) {
    return (
      <>
        <AdminNav />
        <main className="mx-auto max-w-4xl px-4 py-8 md:px-12">
          <div className="py-20 text-center text-sm text-white/30">Loading…</div>
        </main>
      </>
    );
  }

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-4xl px-4 py-8 md:px-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Edit bundle</h1>
          <p className="mt-0.5 text-sm text-white/40">
            <Link href="/admin/shop" className="hover:text-white/70">Shop</Link>
            {" › "}
            <Link href="/admin/shop/bundles" className="hover:text-white/70">Bundles</Link>
            {" › "}{bundle.name}
          </p>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
            <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Bundle details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Name</label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Kind</label>
                <select
                  className="w-full rounded-xl border border-white/10 bg-[#0a2e30] px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                  value={kind}
                  onChange={e => setKind(e.target.value as ShopBundleKind)}
                >
                  {KINDS.map(k => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Pricing mode</label>
                <select
                  className="w-full rounded-xl border border-white/10 bg-[#0a2e30] px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                  value={pricingMode}
                  onChange={e => setPricingMode(e.target.value as ShopPricingMode)}
                >
                  {PRICING_MODES.map(m => <option key={m} value={m}>{m.replace(/_/g, " ")}</option>)}
                </select>
              </div>
              {pricingMode === "sum_minus_pct" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Discount %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                    value={discountPct}
                    onChange={e => setDiscountPct(Number(e.target.value))}
                  />
                </div>
              )}
              {pricingMode === "fixed" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Fixed price (GHS)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                    value={fixedPricePesewas != null ? pesewasToGhs(fixedPricePesewas) : ""}
                    onChange={e => setFixedPricePesewas(e.target.value ? ghsToPesewas(Number(e.target.value)) : null)}
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Short description</label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                  value={shortDesc}
                  onChange={e => setShortDesc(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <input
                  type="checkbox"
                  id="active"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="accent-[#00b096]"
                />
                <label htmlFor="active" className="text-sm text-white/70">Active (visible in storefront)</label>
              </div>
            </div>
          </section>

          {/* Items */}
          <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
            <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Bundle items</h2>
            {items.length === 0 ? (
              <p className="text-sm text-white/30">No items yet. Add products through the API or database.</p>
            ) : (
              <div className="space-y-2">
                {items
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map(item => (
                    <div key={item.id} className="flex items-center gap-4 rounded-xl border border-white/5 px-4 py-3">
                      <div className="flex-1 text-sm text-white">
                        {item.shop_product_variants?.shop_products?.name ?? "—"}
                        {" — "}
                        <span className="text-white/60">{item.shop_product_variants?.label}</span>
                      </div>
                      <div className="text-sm text-white/50">
                        {formatPesewas(item.shop_product_variants?.price_pesewas ?? 0)} × {item.quantity}
                      </div>
                    </div>
                  ))}
                <div className="flex items-center justify-between rounded-xl border border-[#00b096]/20 bg-[#00b096]/5 px-4 py-3">
                  <span className="text-sm font-semibold" style={{ color: "#00b096" }}>Bundle price</span>
                  <span className="font-bold text-white">{formatPesewas(bundlePrice)}</span>
                </div>
              </div>
            )}
          </section>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[.03] p-4">
            <div>
              {error && <p className="text-sm text-red-400">{error}</p>}
              {saved && <p className="text-sm" style={{ color: "#00b096" }}>Saved successfully</p>}
            </div>
            <button
              onClick={save}
              disabled={saving}
              className="rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition disabled:opacity-40"
              style={{ backgroundColor: "#00b096" }}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
