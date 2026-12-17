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
}

export default function EditBrandPage({ params }: { params: { id: string } }) {
  useAdminGuard();
  const router = useRouter();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [logo, setLogo] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    fetch(`/api/shop/admin/brands/${params.id}`)
      .then(r => r.json())
      .then((b: Brand) => {
        setBrand(b);
        setName(b.name);
        setSlug(b.slug);
        setSlugManual(true);
        setLogo(b.logo ?? "");
      });
  }, [params.id]);

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/shop/admin/brands/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slug, logo: logo || null }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Save failed");
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  }

  async function deleteBrand() {
    setDeleting(true);
    const res = await fetch(`/api/shop/admin/brands/${params.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/admin/shop/brands");
    } else {
      const data = await res.json();
      setError(data.error ?? "Delete failed");
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (!brand) {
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
            <h1 className="text-2xl font-bold text-white">Edit brand</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link>
              {" › "}
              <Link href="/admin/shop/brands" className="hover:text-white/70">Brands</Link>
              {" › "}{brand.name}
            </p>
          </div>
          <Link
            href="/admin/shop/brands"
            className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-white/50 transition hover:bg-white/5 hover:text-white/80"
          >
            ← Back to list
          </Link>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
            <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Name</label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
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
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
                  Logo URL
                </label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                  placeholder="https://…"
                  value={logo}
                  onChange={e => setLogo(e.target.value)}
                />
                {logo && (
                  <div className="mt-3 flex items-center gap-3">
                    <img src={logo} alt="" className="h-10 w-auto max-w-[120px] rounded object-contain" />
                    <span className="text-xs text-white/30">Preview</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[.03] p-4">
            <div className="flex items-center gap-4">
              {error && <p className="text-sm text-red-400">{error}</p>}
              {saved && <p className="text-sm" style={{ color: "#00b096" }}>Saved</p>}
              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/50">Delete this brand?</span>
                  <button
                    onClick={deleteBrand}
                    disabled={deleting}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition disabled:opacity-40"
                    style={{ backgroundColor: "#dc2626" }}
                  >
                    {deleting ? "Deleting…" : "Yes, delete"}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs text-white/40 hover:text-white/70"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs text-white/30 transition hover:text-red-400"
                >
                  Delete brand
                </button>
              )}
            </div>
            <button
              onClick={save}
              disabled={saving || !name.trim() || !slug.trim()}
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
