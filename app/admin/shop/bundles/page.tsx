"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas } from "@/lib/shop/money";
import { slugify } from "@/lib/shop/slugify";

interface BundleRow {
  id: string;
  slug: string;
  name: string;
  kind: string;
  pricing_mode: string;
  discount_pct: number | null;
  fixed_price_pesewas: number | null;
  is_active: boolean;
  created_at: string;
  shop_bundle_items: { id: string }[];
}

function pricingLabel(b: BundleRow) {
  if (b.pricing_mode === "fixed" && b.fixed_price_pesewas != null)
    return formatPesewas(b.fixed_price_pesewas);
  if (b.pricing_mode === "sum_minus_pct" && b.discount_pct != null)
    return `${b.discount_pct}% off`;
  return "—";
}

export default function BundlesPage() {
  useAdminGuard();
  const router = useRouter();
  const [bundles, setBundles] = useState<BundleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/shop/admin/bundles")
      .then(r => r.json())
      .then(data => { setBundles(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  async function toggleActive(id: string, current: boolean) {
    setToggling(id);
    const res = await fetch(`/api/shop/admin/bundles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !current }),
    });
    if (res.ok) {
      setBundles(prev => prev.map(b => b.id === id ? { ...b, is_active: !current } : b));
    }
    setToggling(null);
  }

  async function createBundle() {
    if (!newName.trim()) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/shop/admin/bundles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        slug: slugify(newName.trim()),
        kind: "curated",
        pricing_mode: "sum_minus_pct",
        discount_pct: 0,
        is_active: false,
      }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Create failed");
      setSaving(false);
      return;
    }
    const created = await res.json() as BundleRow;
    router.push(`/admin/shop/bundles/${created.id}`);
  }

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Bundles</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link> › Bundles
            </p>
          </div>
          <button
            onClick={() => setCreating(c => !c)}
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
            style={{ backgroundColor: "#00b096" }}
          >
            + New bundle
          </button>
        </div>

        {creating && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4">
            <input
              autoFocus
              className="flex-1 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
              placeholder="Bundle name (e.g. New Puppy Starter Kit)"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && createBundle()}
            />
            <button
              onClick={createBundle}
              disabled={saving || !newName.trim()}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-40"
              style={{ backgroundColor: "#00b096" }}
            >
              {saving ? "Creating…" : "Create →"}
            </button>
            <button onClick={() => setCreating(false)} className="text-sm text-white/40 hover:text-white/70">
              Cancel
            </button>
          </div>
        )}
        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        {loading ? (
          <div className="py-20 text-center text-sm text-white/30">Loading…</div>
        ) : bundles.length === 0 ? (
          <div className="py-20 text-center text-sm text-white/30">No bundles yet.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs text-white/40">
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Kind</th>
                  <th className="px-4 py-3 font-semibold">Pricing</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {bundles.map(b => (
                  <tr key={b.id} className="border-b border-white/5 last:border-0">
                    <td className="px-4 py-3 font-semibold text-white">{b.name}</td>
                    <td className="px-4 py-3 text-sm text-white/60">{b.kind.replace(/_/g, " ")}</td>
                    <td className="px-4 py-3 text-sm text-white/60">{pricingLabel(b)}</td>
                    <td className="px-4 py-3 text-sm text-white/60">{b.shop_bundle_items.length}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(b.id, b.is_active)}
                        disabled={toggling === b.id}
                        className="rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:opacity-80 disabled:opacity-40"
                        style={b.is_active
                          ? { backgroundColor: "rgba(16,185,129,.12)", color: "#10b981" }
                          : { backgroundColor: "rgba(255,255,255,.06)", color: "rgba(255,255,255,.3)" }
                        }
                        title={b.is_active ? "Click to deactivate" : "Click to activate"}
                      >
                        {toggling === b.id ? "…" : b.is_active ? "active" : "inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/shop/bundles/${b.id}`} className="text-xs font-semibold transition" style={{ color: "#00b096" }}>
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
