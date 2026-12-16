"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/shop/storefront/product-card";

interface ProductImage { storage_path: string; alt: string; sort_order: number; is_lifestyle: boolean; variant_id: string | null; }
interface Variant { id: string; label: string; price_pesewas: number; compare_at_pesewas: number | null; availability: string; is_default: boolean; sort_order: number; }
interface Product { id: string; slug: string; name: string; short_desc: string | null; is_featured: boolean; allergen_tags: string[]; life_stages: string[]; size_classes: string[]; shop_brands: { id: string; name: string } | null; shop_categories: { id: string; slug: string; name: string } | null; shop_product_variants: Variant[]; shop_product_images: ProductImage[]; }

interface Category { id: string; slug: string; name: string; }

const LIFE_STAGES = [
  { label: "Puppy", value: "puppy" },
  { label: "Adult", value: "adult" },
  { label: "Senior", value: "senior" },
  { label: "All life stages", value: "all_life_stages" },
];

const SIZE_CLASSES = [
  { label: "Toy", value: "toy" },
  { label: "Small", value: "small" },
  { label: "Medium", value: "medium" },
  { label: "Large", value: "large" },
  { label: "Giant", value: "giant" },
];

export default function CategoryPage({ params }: { params: { categorySlug: string } }) {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-gray-400">Loading…</div>}>
      <CategoryContent slug={params.categorySlug} />
    </Suspense>
  );
}

function CategoryContent({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lifeStage, setLifeStage] = useState(searchParams.get("life_stage") ?? "");
  const [sizeClass, setSizeClass] = useState(searchParams.get("size_class") ?? "");
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    // Get category name
    fetch("/api/shop/categories")
      .then(r => r.json())
      .then((cats: Category[]) => {
        const found = cats.find(c => c.slug === slug);
        if (found) setCategory(found);
      });
  }, [slug]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ category: slug, limit: "24" });
    if (lifeStage) params.set("life_stage", lifeStage);
    if (sizeClass) params.set("size_class", sizeClass);
    fetch(`/api/shop/products?${params}`)
      .then(r => r.json())
      .then(data => {
        let prods: Product[] = data.products ?? [];
        if (sort === "price_asc") {
          prods = [...prods].sort((a, b) => {
            const aMin = Math.min(...a.shop_product_variants.map(v => v.price_pesewas));
            const bMin = Math.min(...b.shop_product_variants.map(v => v.price_pesewas));
            return aMin - bMin;
          });
        } else if (sort === "price_desc") {
          prods = [...prods].sort((a, b) => {
            const aMin = Math.min(...a.shop_product_variants.map(v => v.price_pesewas));
            const bMin = Math.min(...b.shop_product_variants.map(v => v.price_pesewas));
            return bMin - aMin;
          });
        }
        setProducts(prods);
        setTotal(data.total ?? 0);
        setLoading(false);
      });
  }, [slug, lifeStage, sizeClass, sort]);

  function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
    return (
      <button
        onClick={onClick}
        className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
        style={active
          ? { backgroundColor: "#0a2e30", borderColor: "#0a2e30", color: "white" }
          : { backgroundColor: "white", borderColor: "rgba(0,0,0,.12)", color: "#0a2e30" }
        }
      >
        {label}
      </button>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
      <div className="mb-6">
        <p className="mb-1 text-xs text-gray-400">
          <Link href="/shop" className="hover:underline">Shop</Link> › {category?.name ?? slug}
        </p>
        <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>
          {category?.name ?? "Products"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">{total} product{total !== 1 ? "s" : ""}</p>
      </div>

      {/* Filters */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap gap-2">
          <span className="self-center text-xs font-semibold text-gray-500">Life stage:</span>
          <FilterPill label="All" active={!lifeStage} onClick={() => setLifeStage("")} />
          {LIFE_STAGES.map(ls => (
            <FilterPill key={ls.value} label={ls.label} active={lifeStage === ls.value} onClick={() => setLifeStage(ls.value)} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="self-center text-xs font-semibold text-gray-500">Size:</span>
          <FilterPill label="All" active={!sizeClass} onClick={() => setSizeClass("")} />
          {SIZE_CLASSES.map(sc => (
            <FilterPill key={sc.value} label={sc.label} active={sizeClass === sc.value} onClick={() => setSizeClass(sc.value)} />
          ))}
        </div>
        <div className="flex justify-end">
          <select
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl bg-gray-100 aspect-[4/5]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center text-sm text-gray-400">
          No products match these filters.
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
    </main>
  );
}
