"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { slugify } from "@/lib/shop/slugify";

interface Brand {
  id: string;
  slug: string;
  name: string;
  logo: string | null;
  created_at: string;
}

export default function BrandsPage() {
  useAdminGuard();
  const router = useRouter();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/shop/admin/brands")
      .then(r => r.json())
      .then(data => { setBrands(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  async function createBrand() {
    if (!newName.trim()) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/shop/admin/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), slug: slugify(newName.trim()) }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Create failed");
      setSaving(false);
      return;
    }
    const created = await res.json() as Brand;
    router.push(`/admin/shop/brands/${created.id}`);
  }

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Brands</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link> › Brands
            </p>
          </div>
          <button
            onClick={() => setCreating(c => !c)}
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
            style={{ backgroundColor: "#00b096" }}
          >
            + New brand
          </button>
        </div>

        {creating && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4">
            <input
              autoFocus
              className="flex-1 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
              placeholder="Brand name (e.g. Royal Canin)"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") createBrand(); if (e.key === "Escape") setCreating(false); }}
            />
            <button
              onClick={createBrand}
              disabled={saving || !newName.trim()}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-40"
              style={{ backgroundColor: "#00b096" }}
            >
              {saving ? "Creating…" : "Create →"}
            </button>
            <button
              onClick={() => setCreating(false)}
              className="text-sm text-white/40 hover:text-white/70"
            >
              Cancel
            </button>
          </div>
        )}
        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        {loading ? (
          <div className="py-20 text-center text-sm text-white/30">Loading…</div>
        ) : brands.length === 0 ? (
          <div className="py-20 text-center text-sm text-white/30">No brands yet.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs text-white/40">
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Slug</th>
                  <th className="px-4 py-3 font-semibold">Logo</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {brands.map(b => (
                  <tr key={b.id} className="border-b border-white/5 last:border-0">
                    <td className="px-4 py-3 font-semibold text-white">{b.name}</td>
                    <td className="px-4 py-3 font-mono text-sm text-white/50">{b.slug}</td>
                    <td className="px-4 py-3">
                      {b.logo ? (
                        <img src={b.logo} alt="" className="h-7 w-auto max-w-[80px] object-contain opacity-80" />
                      ) : (
                        <span className="text-xs text-white/25">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/shop/brands/${b.id}`}
                        className="text-xs font-semibold transition"
                        style={{ color: "#00b096" }}
                      >
                        Edit →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
