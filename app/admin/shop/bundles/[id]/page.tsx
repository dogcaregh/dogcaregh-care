"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas, ghsToPesewas, pesewasToGhs } from "@/lib/shop/money";
import { slugify } from "@/lib/shop/slugify";
import type { ShopBundleKind, ShopPricingMode } from "@/types/shop";

interface BundleItem {
  id: string;
  quantity: number;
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

interface SearchVariant {
  id: string;
  label: string;
  price_pesewas: number;
  availability: string;
}

interface SearchProduct {
  id: string;
  name: string;
  slug: string;
  shop_product_variants: SearchVariant[];
}

const KINDS: ShopBundleKind[] = ["curated", "planner", "starter_kit"];
const PRICING_MODES: ShopPricingMode[] = ["sum_minus_pct", "fixed"];

export default function EditBundlePage({ params }: { params: { id: string } }) {
  useAdminGuard();
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [kind, setKind] = useState<ShopBundleKind>("curated");
  const [pricingMode, setPricingMode] = useState<ShopPricingMode>("sum_minus_pct");
  const [discountPct, setDiscountPct] = useState(0);
  const [fixedPricePesewas, setFixedPricePesewas] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [shortDesc, setShortDesc] = useState("");
  const [longDesc, setLongDesc] = useState("");
  const [items, setItems] = useState<BundleItem[]>([]);
  const [draftQty, setDraftQty] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // item search
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<SearchProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/shop/admin/bundles/${params.id}`)
      .then(r => r.json())
      .then((b: Bundle) => {
        setBundle(b);
        setName(b.name);
        setSlug(b.slug);
        setSlugManual(true);
        setKind(b.kind);
        setPricingMode(b.pricing_mode);
        setDiscountPct(b.discount_pct ?? 0);
        setFixedPricePesewas(b.fixed_price_pesewas);
        setIsActive(b.is_active);
        setShortDesc(b.short_desc ?? "");
        setLongDesc(b.long_desc ?? "");
        const bundleItems = b.shop_bundle_items ?? [];
        setItems(bundleItems);
        const qtyMap: Record<string, number> = {};
        bundleItems.forEach(i => { qtyMap[i.id] = i.quantity; });
        setDraftQty(qtyMap);
      });
  }, [params.id]);

  // Debounced search
  useEffect(() => {
    if (!searchQ.trim()) { setSearchResults([]); return; }
    setSearching(true);
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/shop/admin/products?q=${encodeURIComponent(searchQ.trim())}`);
      const data = await res.json();
      setSearchResults(
        Array.isArray(data)
          ? data.filter((p: SearchProduct) => p.shop_product_variants?.length > 0)
          : []
      );
      setSearching(false);
    }, 350);
    return () => { clearTimeout(timer); setSearching(false); };
  }, [searchQ]);

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/shop/admin/bundles/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name, slug, kind,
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

  async function deleteBundle() {
    setDeleting(true);
    await fetch(`/api/shop/admin/bundles/${params.id}`, { method: "DELETE" });
    window.location.href = "/admin/shop/bundles";
  }

  async function addItem(variantId: string) {
    setAdding(variantId);
    const res = await fetch(`/api/shop/admin/bundles/${params.id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variant_id: variantId, quantity: 1 }),
    });
    if (res.ok) {
      const newItem = await res.json() as BundleItem;
      setItems(prev => [...prev, newItem]);
      setDraftQty(prev => ({ ...prev, [newItem.id]: 1 }));
    }
    setAdding(null);
  }

  async function removeItem(itemId: string) {
    const res = await fetch(`/api/shop/admin/bundles/${params.id}/items`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: itemId }),
    });
    if (res.ok) {
      setItems(prev => prev.filter(i => i.id !== itemId));
      setDraftQty(prev => { const copy = { ...prev }; delete copy[itemId]; return copy; });
    }
  }

  async function commitQty(itemId: string) {
    const qty = draftQty[itemId];
    const item = items.find(i => i.id === itemId);
    if (!item || qty === item.quantity || qty < 1) return;
    const res = await fetch(`/api/shop/admin/bundles/${params.id}/items`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([{ id: itemId, quantity: qty }]),
    });
    if (res.ok) {
      setItems(prev => prev.map(i => i.id === itemId ? { ...i, quantity: qty } : i));
    }
  }

  const sumPesewas = items.reduce((acc, item) =>
    acc + (item.shop_product_variants?.price_pesewas ?? 0) * item.quantity, 0);
  const bundlePrice = pricingMode === "fixed" && fixedPricePesewas != null
    ? fixedPricePesewas
    : Math.round(sumPesewas * (1 - (discountPct ?? 0) / 100));
  const addedVariantIds = new Set(items.map(i => i.shop_product_variants?.id).filter(Boolean) as string[]);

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
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Edit bundle</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link>
              {" › "}
              <Link href="/admin/shop/bundles" className="hover:text-white/70">Bundles</Link>
              {" › "}{bundle.name}
            </p>
          </div>
          <Link
            href="/admin/shop/bundles"
            className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-white/50 transition hover:bg-white/5 hover:text-white/80"
          >
            ← Back to list
          </Link>
        </div>

        <div className="space-y-6">
          {/* Bundle details */}
          <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
            <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Bundle details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Name</label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                  value={name}
                  onChange={e => {
                    setName(e.target.value);
                    if (!slugManual) setSlug(slugify(e.target.value));
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Slug</label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-sm text-white outline-none focus:border-[#00b096]/50"
                  value={slug}
                  onChange={e => { setSlug(e.target.value); setSlugManual(true); }}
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
                  {PRICING_MODES.map(m => (
                    <option key={m} value={m}>
                      {m === "sum_minus_pct" ? "Sum minus %" : "Fixed price"}
                    </option>
                  ))}
                </select>
              </div>
              {pricingMode === "sum_minus_pct" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Discount %</label>
                  <input
                    type="number" min={0} max={100}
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
                    type="number" step="0.01"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                    value={fixedPricePesewas != null ? pesewasToGhs(fixedPricePesewas) : ""}
                    onChange={e => setFixedPricePesewas(e.target.value ? ghsToPesewas(Number(e.target.value)) : null)}
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Short description</label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                  placeholder="One-line summary shown in cards"
                  value={shortDesc}
                  onChange={e => setShortDesc(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Long description</label>
                <textarea
                  rows={4}
                  className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                  placeholder="Full description shown on the bundle detail page"
                  value={longDesc}
                  onChange={e => setLongDesc(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <input
                  type="checkbox" id="active"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="accent-[#00b096]"
                />
                <label htmlFor="active" className="text-sm text-white/70">Active (visible in storefront)</label>
              </div>
            </div>
          </section>

          {/* Bundle items */}
          <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
            <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Bundle items</h2>

            {/* Search / Add */}
            <div className="mb-5">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/40">
                Add product variant
              </label>
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                placeholder="Search by product name…"
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
              />
              {(searchQ.trim().length > 0) && (
                <div className="mt-1.5 overflow-hidden rounded-xl border border-white/10 bg-[#061e20]">
                  {searching ? (
                    <div className="px-4 py-3 text-sm text-white/30">Searching…</div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-sm text-white/30">No products found.</div>
                  ) : (
                    searchResults.map(product =>
                      product.shop_product_variants.map(v => {
                        const alreadyAdded = addedVariantIds.has(v.id);
                        return (
                          <div
                            key={v.id}
                            className="flex items-center gap-3 border-b border-white/5 px-4 py-2.5 last:border-0"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="text-sm font-semibold text-white">{product.name}</span>
                              <span className="text-sm text-white/50"> — {v.label}</span>
                            </div>
                            <span className="shrink-0 text-xs text-white/40">{formatPesewas(v.price_pesewas)}</span>
                            <button
                              type="button"
                              disabled={alreadyAdded || adding === v.id}
                              onClick={() => { if (!alreadyAdded) addItem(v.id); }}
                              className="shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition disabled:opacity-40"
                              style={alreadyAdded
                                ? { backgroundColor: "rgba(255,255,255,.06)", color: "rgba(255,255,255,.3)" }
                                : { backgroundColor: "rgba(0,176,150,.15)", color: "#00b096" }
                              }
                            >
                              {alreadyAdded ? "Added" : adding === v.id ? "…" : "+ Add"}
                            </button>
                          </div>
                        );
                      })
                    )
                  )}
                </div>
              )}
            </div>

            {/* Items list */}
            {items.length === 0 ? (
              <p className="text-sm text-white/30">No items yet. Use the search above to add variants.</p>
            ) : (
              <div className="space-y-1.5">
                <div className="mb-2 grid grid-cols-[1fr_auto_auto_auto] gap-3 px-1 text-xs font-semibold uppercase tracking-wider text-white/30">
                  <span>Variant</span>
                  <span>Unit price</span>
                  <span>Qty</span>
                  <span />
                </div>
                {items.map(item => (
                  <div
                    key={item.id}
                    className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 rounded-xl border border-white/5 bg-white/[.015] px-4 py-2.5"
                  >
                    <div className="min-w-0 text-sm">
                      <span className="font-semibold text-white">
                        {item.shop_product_variants?.shop_products?.name ?? "—"}
                      </span>
                      <span className="text-white/50"> — {item.shop_product_variants?.label}</span>
                    </div>
                    <span className="text-sm text-white/50">
                      {formatPesewas(item.shop_product_variants?.price_pesewas ?? 0)}
                    </span>
                    <input
                      type="number"
                      min={1}
                      className="w-14 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-center text-sm text-white outline-none focus:border-[#00b096]/50"
                      value={draftQty[item.id] ?? item.quantity}
                      onChange={e => setDraftQty(prev => ({ ...prev, [item.id]: Number(e.target.value) }))}
                      onBlur={() => commitQty(item.id)}
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-xs text-red-400/60 transition hover:text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                {/* Price summary */}
                <div className="mt-3 space-y-1.5 rounded-xl border border-[#00b096]/20 bg-[#00b096]/5 px-4 py-3">
                  <div className="flex justify-between text-sm text-white/50">
                    <span>Retail total</span>
                    <span>{formatPesewas(sumPesewas)}</span>
                  </div>
                  {pricingMode === "sum_minus_pct" && discountPct > 0 && (
                    <div className="flex justify-between text-sm text-white/50">
                      <span>Discount ({discountPct}%)</span>
                      <span>– {formatPesewas(sumPesewas - bundlePrice)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#00b096]/20 pt-1.5 font-bold text-white">
                    <span>Bundle price</span>
                    <span>{formatPesewas(bundlePrice)}</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Save + Delete */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[.03] p-4">
            <div className="flex items-center gap-4">
              {confirmDelete ? (
                <>
                  <span className="text-sm text-red-400">Delete this bundle?</span>
                  <button
                    onClick={deleteBundle}
                    disabled={deleting}
                    className="rounded-lg bg-red-600/20 px-4 py-1.5 text-xs font-semibold text-red-400 transition hover:bg-red-600/30 disabled:opacity-40"
                  >
                    {deleting ? "Deleting…" : "Yes, delete"}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs text-white/40 hover:text-white/70"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs text-red-400/60 transition hover:text-red-400"
                >
                  Delete bundle
                </button>
              )}
            </div>
            <div className="flex items-center gap-4">
              {error && <p className="text-sm text-red-400">{error}</p>}
              {saved && <p className="text-sm" style={{ color: "#00b096" }}>Saved</p>}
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
        </div>
      </main>
    </>
  );
}
