"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { slugify } from "@/lib/shop/slugify";

interface Category {
  id: string;
  slug: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  attribute_schema: unknown[];
  created_at: string;
}

export default function CategoriesPage() {
  useAdminGuard();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function toggleActive(id: string, current: boolean) {
    setToggling(id);
    const res = await fetch(`/api/shop/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !current }),
    });
    if (res.ok) {
      setCategories(prev => prev.map(c => c.id === id ? { ...c, is_active: !current } : c));
    }
    setToggling(null);
  }

  useEffect(() => {
    fetch("/api/shop/admin/categories")
      .then(r => r.json())
      .then(data => { setCategories(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  async function createCategory() {
    if (!newName.trim()) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/shop/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        slug: slugify(newName.trim()),
        attribute_schema: [],
        is_active: true,
        sort_order: categories.length,
      }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Create failed");
      setSaving(false);
      return;
    }
    const created = await res.json() as Category;
    router.push(`/admin/shop/categories/${created.id}`);
  }

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Categories</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link> › Categories
            </p>
          </div>
          <button
            onClick={() => setCreating(c => !c)}
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
            style={{ backgroundColor: "#00b096" }}
          >
            + New category
          </button>
        </div>

        {creating && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4">
            <input
              autoFocus
              className="flex-1 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
              placeholder="Category name (e.g. Crates)"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && createCategory()}
            />
            <button
              onClick={createCategory}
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
        ) : categories.length === 0 ? (
          <div className="py-20 text-center text-sm text-white/30">No categories yet.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs text-white/40">
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Slug</th>
                  <th className="px-4 py-3 font-semibold">Fields</th>
                  <th className="px-4 py-3 font-semibold">Active</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {categories.map(c => (
                  <tr key={c.id} className="border-b border-white/5 last:border-0">
                    <td className="px-4 py-3 font-semibold text-white">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-sm text-white/50">{c.slug}</td>
                    <td className="px-4 py-3 text-sm text-white/50">{(c.attribute_schema as unknown[]).length}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(c.id, c.is_active)}
                        disabled={toggling === c.id}
                        className="rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:opacity-80 disabled:opacity-40"
                        style={c.is_active
                          ? { backgroundColor: "rgba(16,185,129,.12)", color: "#10b981" }
                          : { backgroundColor: "rgba(255,255,255,.06)", color: "rgba(255,255,255,.3)" }
                        }
                        title={c.is_active ? "Click to hide" : "Click to show"}
                      >
                        {toggling === c.id ? "…" : c.is_active ? "active" : "hidden"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/shop/categories/${c.id}`}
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
