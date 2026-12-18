"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas } from "@/lib/shop/money";

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  product_type: string;
  created_at: string;
  shop_categories: { id: string; name: string } | null;
  shop_brands: { id: string; name: string } | null;
  shop_product_variants: { id: string; label: string; price_pesewas: number; availability: string }[];
  shop_product_images: { storage_path: string; sort_order: number }[];
}

const STATUS_COLORS: Record<string, { color: string; bg: string }> = {
  active:   { color: "#10b981", bg: "rgba(16,185,129,.12)" },
  draft:    { color: "#d97706", bg: "rgba(251,191,36,.12)" },
  archived: { color: "rgba(255,255,255,.3)", bg: "rgba(255,255,255,.06)" },
};

export default function ProductsListPage() {
  useAdminGuard();
  return (
    <>
      <AdminNav />
      <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-8 md:px-12"><div className="py-20 text-center text-sm text-white/30">Loading…</div></main>}>
        <ProductsListInner />
      </Suspense>
    </>
  );
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

function coverUrl(images: { storage_path: string; sort_order: number }[]): string | null {
  if (!images.length) return null;
  const cover = [...images].sort((a, b) => a.sort_order - b.sort_order)[0];
  return `${SUPABASE_URL}/storage/v1/object/public/shop-media/${cover.storage_path}`;
}

function ProductsListInner() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [archiving, setArchiving] = useState<string | null>(null);

  async function quickArchive(id: string) {
    setArchiving(id);
    const res = await fetch(`/api/shop/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "archived" }),
    });
    if (res.ok) {
      setProducts(prev => prev.map(p => p.id === id ? { ...p, status: "archived" } : p));
    }
    setArchiving(null);
  }

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (q) params.set("q", q);
    fetch(`/api/shop/admin/products?${params}`)
      .then(r => r.json())
      .then(data => { setProducts(Array.isArray(data) ? data : []); setLoading(false); });
  }, [status, q]);

  const minPrice = (variants: ProductRow["shop_product_variants"]) => {
    if (!variants.length) return null;
    return Math.min(...variants.map(v => v.price_pesewas));
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Products</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link> › Products
            </p>
          </div>
          <Link
            href="/admin/shop/products/new"
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
            style={{ backgroundColor: "#00b096" }}
          >
            + New product
          </Link>
        </div>

        {/* Filters */}
        <div className="mb-5 flex flex-wrap gap-3">
          <input
            className="min-w-48 flex-1 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
            placeholder="Search products…"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <select
            className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none"
            value={status}
            onChange={e => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-white/30">Loading…</div>
        ) : products.length === 0 ? (
          <div className="py-20 text-center text-sm text-white/30">No products found.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs text-white/40">
                  <th className="px-4 py-3 font-semibold w-14" />
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">From</th>
                  <th className="px-4 py-3 font-semibold">Variants</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {products.map(p => {
                  const sc = STATUS_COLORS[p.status] ?? STATUS_COLORS.archived;
                  const lowestPrice = minPrice(p.shop_product_variants);
                  const thumb = coverUrl(p.shop_product_images ?? []);
                  return (
                    <tr key={p.id} className="border-b border-white/5 last:border-0">
                      <td className="px-4 py-2">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="h-10 w-10 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-white/5 flex items-center justify-center">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="1.5">
                              <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>
                            </svg>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{p.name}</div>
                        <div className="text-xs text-white/40">{p.shop_brands?.name}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-white/60">{p.product_type.replace(/_/g, " ")}</td>
                      <td className="px-4 py-3 text-sm text-white/60">{p.shop_categories?.name ?? "—"}</td>
                      <td className="px-4 py-3 text-sm text-white">
                        {lowestPrice != null ? formatPesewas(lowestPrice) : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-white/60">{p.shop_product_variants.length}</td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                          style={{ backgroundColor: sc.bg, color: sc.color }}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/admin/shop/products/${p.id}`}
                            className="text-xs font-semibold transition"
                            style={{ color: "#00b096" }}
                          >
                            Edit →
                          </Link>
                          {p.status !== "archived" && (
                            <button
                              type="button"
                              onClick={() => quickArchive(p.id)}
                              disabled={archiving === p.id}
                              className="text-xs text-white/30 transition hover:text-white/60 disabled:opacity-40"
                            >
                              {archiving === p.id ? "…" : "Archive"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
    </main>
  );
}
