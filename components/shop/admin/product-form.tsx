"use client";

import React, { useState, useEffect, useRef } from "react";
import type {
  ShopProduct,
  ShopProductType,
  ShopProductStatus,
  ShopProductImage,
  ShopSizeClass,
  AttributeSchemaField,
} from "@/types/shop";
import { slugify } from "@/lib/shop/slugify";
import { VariantTable, type DraftVariant } from "./variant-table";
import { FoodBlock, type FoodProfileDraft } from "./food-block";
import { ImageManager } from "./image-manager";

interface Category {
  id: string;
  name: string;
  slug: string;
  attribute_schema: AttributeSchemaField[];
}

interface Brand {
  id: string;
  name: string;
  slug: string;
}

interface Allergen {
  id: string;
  label: string;
  slug: string;
}

interface Props {
  productId?: string;
}

const PRODUCT_TYPES: ShopProductType[] = ["food", "gear", "bundle_only"];
const STATUS_OPTIONS: ShopProductStatus[] = ["draft", "active", "archived"];

const iStyle: React.CSSProperties = {
  backgroundColor: "rgba(255,255,255,0.12)",
  border: "1px solid rgba(255,255,255,0.45)",
  color: "white",
};

export function ProductForm({ productId }: Props) {
  const [resolvedId, setResolvedId] = useState<string | undefined>(productId);
  const isNew = !resolvedId;
  const skipNextFetchRef = useRef(false);
  const imagesSectionRef = useRef<HTMLDivElement>(null);
  const [justCreated, setJustCreated] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [productType, setProductType] = useState<ShopProductType>("food");
  const [status, setStatus] = useState<ShopProductStatus>("draft");
  const [shortDesc, setShortDesc] = useState("");
  const [longDesc, setLongDesc] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [attributes, setAttributes] = useState<Record<string, unknown>>({});

  // Food-specific product fields
  const [allergenTags, setAllergenTags] = useState<string[]>([]);
  const [lifeStages, setLifeStages] = useState<string[]>([]);
  const [sizeClasses, setSizeClasses] = useState<ShopSizeClass[]>([]);

  // Relations
  const [variants, setVariants] = useState<DraftVariant[]>([]);
  const [images, setImages] = useState<ShopProductImage[]>([]);
  const [foodProfile, setFoodProfile] = useState<FoodProfileDraft>({});

  // Reference data
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [allergens, setAllergens] = useState<Allergen[]>([]);

  const [refsLoading, setRefsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // Inline create
  const [newBrandName, setNewBrandName]       = useState("");
  const [showNewBrand, setShowNewBrand]       = useState(false);
  const [creatingBrand, setCreatingBrand]     = useState(false);
  const [newCatName, setNewCatName]           = useState("");
  const [showNewCat, setShowNewCat]           = useState(false);
  const [creatingCat, setCreatingCat]         = useState(false);

  const selectedCategory = categories.find(c => c.id === categoryId);

  useEffect(() => {
    setRefsLoading(true);
    Promise.all([
      fetch("/api/shop/admin/categories").then(r => r.json()),
      fetch("/api/shop/admin/brands").then(r => r.json()),
      fetch("/api/shop/admin/allergens").then(r => r.json()),
    ]).then(([cats, brds, allgs]) => {
      setCategories(Array.isArray(cats) ? cats : []);
      setBrands(Array.isArray(brds) ? brds : []);
      setAllergens(Array.isArray(allgs) ? allgs : []);
    }).catch(() => {}).finally(() => setRefsLoading(false));
  }, []);

  useEffect(() => {
    if (!resolvedId) return;
    if (skipNextFetchRef.current) { skipNextFetchRef.current = false; return; }
    fetch(`/api/shop/admin/products/${resolvedId}`)
      .then(r => r.json())
      .then((p: ShopProduct & {
        shop_product_variants?: DraftVariant[];
        shop_product_images?: ShopProductImage[];
        shop_food_profiles?: FoodProfileDraft[];
      }) => {
        setName(p.name);
        setSlug(p.slug);
        setSlugManual(true);
        setCategoryId(p.category_id ?? "");
        setBrandId(p.brand_id ?? "");
        setProductType(p.product_type);
        setStatus(p.status);
        setShortDesc(p.short_desc ?? "");
        setLongDesc(p.long_desc ?? "");
        setIsFeatured(p.is_featured);
        setAttributes(p.attributes ?? {});
        setAllergenTags(p.allergen_tags ?? []);
        setLifeStages(p.life_stages ?? []);
        setSizeClasses((p.size_classes ?? []) as ShopSizeClass[]);
        setVariants(p.shop_product_variants ?? []);
        setImages(p.shop_product_images ?? []);
        const fp = p.shop_food_profiles?.[0];
        if (fp) setFoodProfile(fp);
      });
  }, [resolvedId]);

  useEffect(() => {
    if (!justCreated) return;
    const t = setTimeout(() => {
      imagesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setJustCreated(false);
    }, 150);
    return () => clearTimeout(t);
  }, [justCreated]);

  function handleNameChange(v: string) {
    setName(v);
    if (!slugManual) setSlug(slugify(v));
  }

  async function createBrand() {
    if (!newBrandName.trim()) return;
    setCreatingBrand(true);
    const res = await fetch("/api/shop/admin/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newBrandName.trim(), slug: slugify(newBrandName.trim()) }),
    });
    if (res.ok) {
      const created: Brand = await res.json();
      setBrands(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setBrandId(created.id);
      setNewBrandName("");
      setShowNewBrand(false);
    }
    setCreatingBrand(false);
  }

  async function createCategory() {
    if (!newCatName.trim()) return;
    setCreatingCat(true);
    const res = await fetch("/api/shop/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim(), slug: slugify(newCatName.trim()), attribute_schema: [] }),
    });
    if (res.ok) {
      const created: Category = await res.json();
      setCategories(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setCategoryId(created.id);
      setNewCatName("");
      setShowNewCat(false);
    }
    setCreatingCat(false);
  }

  async function saveAll() {
    setSaving(true);
    setError("");

    const payload = {
      name,
      slug,
      category_id: categoryId || null,
      brand_id: brandId || null,
      product_type: productType,
      status,
      short_desc: shortDesc || null,
      long_desc: longDesc || null,
      is_featured: isFeatured,
      attributes,
      allergen_tags: allergenTags,
      life_stages: lifeStages,
      size_classes: sizeClasses,
    };

    const url = isNew ? "/api/shop/admin/products" : `/api/shop/admin/products/${resolvedId}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Save failed");
      setSaving(false);
      return;
    }

    const savedProduct = await res.json() as ShopProduct;

    if (isNew) {
      skipNextFetchRef.current = true;
      setResolvedId(savedProduct.id);
      setJustCreated(true);
      window.history.replaceState(null, "", `/admin/shop/products/${savedProduct.id}`);
      setSaving(false);
      return;
    }

    const pid = resolvedId!;

    // Save food profile
    if (productType === "food") {
      await fetch(`/api/shop/admin/products/${pid}/food-profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(foodProfile),
      });
    }

    // Delete removed variants
    const toDelete = variants.filter(v => v._deleted && v.id);
    for (const v of toDelete) {
      await fetch(`/api/shop/admin/products/${pid}/variants`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: v.id }),
      });
    }
    if (toDelete.length) {
      setVariants(prev => prev.filter(v => !v._deleted));
    }

    // Save new and dirty variants
    const dirty = variants.filter(v => !v._deleted && v._dirty);
    const updatedVariants = [...variants.filter(v => !v._deleted)];
    for (const v of dirty) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { _dirty, _deleted, id, ...fields } = v;
      if (id) {
        await fetch(`/api/shop/admin/products/${pid}/variants`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify([{ id, ...fields }]),
        });
      } else {
        const r = await fetch(`/api/shop/admin/products/${pid}/variants`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fields),
        });
        if (r.ok) {
          const created = await r.json();
          const idx = updatedVariants.findIndex(uv => !uv.id && uv.label === v.label);
          if (idx >= 0) updatedVariants[idx] = { ...updatedVariants[idx], id: created.id };
        }
      }
    }
    setVariants(updatedVariants.map(v => ({ ...v, _dirty: false })));

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    setSaving(false);
  }

  const isSaveReady = name.trim().length > 0 && slug.trim().length > 0;

  return (
    <div className="space-y-8">
      {justCreated && (
        <div
          className="rounded-xl px-4 py-3 text-sm font-semibold"
          style={{ backgroundColor: "rgba(0,176,150,.12)", color: "#00b096" }}
        >
          Product created — now add images and variants below.
        </div>
      )}
      {/* Basic info */}
      <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
        <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Basic info</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
              Product name *
            </label>
            <input
              className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
              style={iStyle}
              placeholder="e.g. Royal Canin Maxi Adult"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
              Slug *
            </label>
            <input
              className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 font-mono text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
              style={iStyle}
              value={slug}
              onChange={e => { setSlug(e.target.value); setSlugManual(true); }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
              Type
            </label>
            <select
              className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
              style={iStyle}
              value={productType}
              onChange={e => setProductType(e.target.value as ShopProductType)}
            >
              {PRODUCT_TYPES.map(t => (
                <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/50">Category</label>
              <button
                type="button"
                onClick={() => { setShowNewCat(v => !v); setNewCatName(""); }}
                className="text-xs font-semibold transition"
                style={{ color: "#00b096" }}
              >
                {showNewCat ? "Cancel" : "+ New"}
              </button>
            </div>
            {showNewCat ? (
              <div className="flex gap-2">
                <input
                  autoFocus
                  className="flex-1 rounded-xl border border-white/30 bg-white/10 px-3 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                  style={iStyle}
                  placeholder="Category name"
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") createCategory(); if (e.key === "Escape") setShowNewCat(false); }}
                />
                <button
                  type="button"
                  onClick={createCategory}
                  disabled={creatingCat || !newCatName.trim()}
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-40"
                  style={{ backgroundColor: "#00b096" }}
                >
                  {creatingCat ? "…" : "Create"}
                </button>
              </div>
            ) : (
              <select
                className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                style={iStyle}
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                {refsLoading ? (
                  <option value="">Loading…</option>
                ) : (
                  <>
                    <option value="">— none —</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </>
                )}
              </select>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/50">Brand</label>
              <button
                type="button"
                onClick={() => { setShowNewBrand(v => !v); setNewBrandName(""); }}
                className="text-xs font-semibold transition"
                style={{ color: "#00b096" }}
              >
                {showNewBrand ? "Cancel" : "+ New"}
              </button>
            </div>
            {showNewBrand ? (
              <div className="flex gap-2">
                <input
                  autoFocus
                  className="flex-1 rounded-xl border border-white/30 bg-white/10 px-3 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                  style={iStyle}
                  placeholder="Brand name"
                  value={newBrandName}
                  onChange={e => setNewBrandName(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") createBrand(); if (e.key === "Escape") setShowNewBrand(false); }}
                />
                <button
                  type="button"
                  onClick={createBrand}
                  disabled={creatingBrand || !newBrandName.trim()}
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-40"
                  style={{ backgroundColor: "#00b096" }}
                >
                  {creatingBrand ? "…" : "Create"}
                </button>
              </div>
            ) : (
              <select
                className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                style={iStyle}
                value={brandId}
                onChange={e => setBrandId(e.target.value)}
              >
                {refsLoading ? (
                  <option value="">Loading…</option>
                ) : (
                  <>
                    <option value="">— none —</option>
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </>
                )}
              </select>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
              Status
            </label>
            <select
              className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
              style={iStyle}
              value={status}
              onChange={e => setStatus(e.target.value as ShopProductStatus)}
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 sm:col-span-2">
            <input
              type="checkbox"
              id="featured"
              checked={isFeatured}
              onChange={e => setIsFeatured(e.target.checked)}
              className="accent-[#00b096]"
            />
            <label htmlFor="featured" className="text-sm text-white/70">
              Featured product (show in homepage highlights)
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
              Short description
            </label>
            <input
              className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
              style={iStyle}
              placeholder="One-line summary for product cards"
              value={shortDesc}
              onChange={e => setShortDesc(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
              Long description
            </label>
            <textarea
              rows={5}
              className="w-full resize-y rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
              style={iStyle}
              placeholder="Full product description shown on the product page"
              value={longDesc}
              onChange={e => setLongDesc(e.target.value)}
            />
          </div>
        </div>

        {/* Dynamic category attributes */}
        {selectedCategory && selectedCategory.attribute_schema.length > 0 && (
          <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/40">
              {selectedCategory.name} fields
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {selectedCategory.attribute_schema.map(field => (
                <div key={field.key}>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
                    {field.label}{field.required && " *"}
                  </label>
                  {field.type === "boolean" ? (
                    <input
                      type="checkbox"
                      checked={!!(attributes[field.key])}
                      onChange={e => setAttributes(prev => ({ ...prev, [field.key]: e.target.checked }))}
                      className="accent-[#00b096]"
                    />
                  ) : field.type === "select" ? (
                    <select
                      className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none focus:border-[#00b096]/50"
                      style={iStyle}
                      value={String(attributes[field.key] ?? "")}
                      onChange={e => setAttributes(prev => ({ ...prev, [field.key]: e.target.value }))}
                    >
                      <option value="">— select —</option>
                      {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      type={field.type === "number" ? "number" : "text"}
                      className="w-full rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
                      style={iStyle}
                      value={String(attributes[field.key] ?? "")}
                      onChange={e => setAttributes(prev => ({
                        ...prev,
                        [field.key]: field.type === "number" ? Number(e.target.value) : e.target.value,
                      }))}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Food nutrition block — only for food products on the edit page */}
      {!isNew && productType === "food" && (
        <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
          <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Nutrition &amp; diet info</h2>
          <FoodBlock
            profile={foodProfile}
            onProfileChange={setFoodProfile}
            lifeStages={lifeStages}
            onLifeStagesChange={setLifeStages}
            sizeClasses={sizeClasses}
            onSizeClassesChange={setSizeClasses}
            allergens={allergens}
            allergenTags={allergenTags}
            onAllergenTagsChange={setAllergenTags}
          />
        </section>
      )}

      {/* Variants — only on edit page */}
      {!isNew && (
        <section className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
          <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Variants / sizes</h2>
          <VariantTable variants={variants} onChange={setVariants} />
        </section>
      )}

      {/* Images — visible after product is created */}
      {!isNew && resolvedId && (
        <section ref={imagesSectionRef} className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
          <h2 className="mb-5 text-sm font-bold uppercase tracking-wider text-white/50">Images</h2>
          <ImageManager
            productId={resolvedId}
            images={images}
            onChange={setImages}
          />
        </section>
      )}

      {/* Save bar */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[.03] p-4">
        <div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          {saved && <p className="text-sm" style={{ color: "#00b096" }}>Saved successfully</p>}
        </div>
        <button
          type="button"
          onClick={saveAll}
          disabled={saving || !isSaveReady}
          className="rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition disabled:opacity-40"
          style={{ backgroundColor: "#00b096" }}
        >
          {saving ? "Saving…" : isNew ? "Create product →" : "Save all"}
        </button>
      </div>
    </div>
  );
}
