"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { AttributeSchemaBuilder } from "@/components/shop/admin/attribute-schema-builder";
import { slugify } from "@/lib/shop/slugify";
import type { AttributeSchemaField } from "@/types/shop";

interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  attribute_schema: AttributeSchemaField[];
}

export default function EditCategoryPage({ params }: { params: { id: string } }) {
  useAdminGuard();
  const [category, setCategory] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [schema, setSchema] = useState<AttributeSchemaField[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/shop/admin/categories/${params.id}`)
      .then(r => r.json())
      .then((c: Category) => {
        setCategory(c);
        setName(c.name);
        setSlug(c.slug);
        setSlugManual(true);
        setDescription(c.description ?? "");
        setIsActive(c.is_active);
        setSortOrder(c.sort_order);
        setSchema(c.attribute_schema ?? []);
      });
  }, [params.id]);

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/shop/admin/categories/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug,
        description: description || null,
        is_active: isActive,
        sort_order: sortOrder,
        attribute_schema: schema,
      }),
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

  if (!category) {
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
            <h1 className="text-2xl font-bold text-white">Edit category</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link>
              {" › "}
              <Link href="/admin/shop/categories" className="hover:text-white/70">Categories</Link>
              {" › "}{category.name}
            </p>
          </div>
          <Link
            href="/admin/shop/categories"
            className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-white/50 transition hover:bg-white/5 hover:text-white/80"
          >
            ← Back to list
          </Link>
        </div>

        <div className="space-y-6">
          {/* Basic fields */}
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
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Description</label>
                <textarea
                  rows={2}
                  className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                  placeholder="Short description shown on the category page"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">Sort order</label>
                <input
                  type="number"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                  value={sortOrder}
                  onChange={e => setSortOrder(Number(e.target.value))}
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-3 text-sm text-white/70">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={e => setIsActive(e.target.checked)}
                    className="accent-[#00b096]"
                  />
                  Show in storefront
                </label>
              </div>
            </div>
          </section>

          {/* Custom fields */}
          <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
            <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-white/50">Custom fields</h2>
            <p className="mb-5 text-xs text-white/30">
              Fields defined here appear in the product form for products in this category.
              Useful for category-specific specs (e.g. Crates: material, door count, dimension).
            </p>
            <AttributeSchemaBuilder value={schema} onChange={setSchema} />
          </section>

          {/* Save bar */}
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
