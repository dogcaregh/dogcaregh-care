"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/shop/cart-context";
import { VariantPicker } from "@/components/shop/storefront/variant-picker";
import { DeliveryCountdown } from "@/components/shop/storefront/delivery-countdown";
import { formatPesewas, savingPesewas } from "@/lib/shop/money";
import type { CartLineItem } from "@/types/shop";

interface ProductImage { id: string; storage_path: string; alt: string; sort_order: number; is_lifestyle: boolean; }
interface Variant { id: string; label: string; price_pesewas: number; compare_at_pesewas: number | null; availability: "in_stock" | "on_order" | "unavailable"; weight_kg: number | null; net_qty_g: number | null; is_default: boolean; sort_order: number; }
interface FoodProfile { food_form: string; kcal_per_kg: number; protein_pct: number | null; fat_pct: number | null; fibre_pct: number | null; moisture_pct: number | null; }
interface Product {
  id: string; slug: string; name: string; short_desc: string | null; long_desc: string | null;
  product_type: string; attributes: Record<string, unknown>; allergen_tags: string[]; life_stages: string[]; size_classes: string[];
  shop_brands: { id: string; name: string } | null;
  shop_categories: { id: string; slug: string; name: string } | null;
  shop_product_variants: Variant[];
  shop_product_images: ProductImage[];
  shop_food_profiles: FoodProfile[];
}

function supabaseImgUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/shop-media/${path}`;
}

export default function ProductPage({ params }: { params: { productSlug: string } }) {
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [mainImageIdx, setMainImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    fetch(`/api/shop/products/${params.productSlug}`)
      .then(r => { if (!r.ok) { setNotFound(true); setLoading(false); return null; } return r.json(); })
      .then((p: Product | null) => {
        if (!p) return;
        setProduct(p);
        const def = p.shop_product_variants.find(v => v.is_default) ?? p.shop_product_variants[0];
        if (def) setSelectedVariantId(def.id);
        setLoading(false);
      });
  }, [params.productSlug]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 md:px-12">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="animate-pulse rounded-2xl bg-gray-100 aspect-square" />
          <div className="space-y-4">
            {[80, 60, 40, 100, 50].map((w, i) => (
              <div key={i} className="animate-pulse rounded bg-gray-100 h-5" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !product) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-20 text-center md:px-12">
        <p className="text-gray-400">Product not found.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-semibold" style={{ color: "#00b096" }}>← Back to shop</Link>
      </main>
    );
  }

  const images = [...product.shop_product_images].sort((a, b) => a.sort_order - b.sort_order);
  const variants = [...product.shop_product_variants].sort((a, b) => a.sort_order - b.sort_order);
  const selectedVariant = variants.find(v => v.id === selectedVariantId) ?? variants[0];
  const foodProfile = product.shop_food_profiles?.[0];

  const saving = selectedVariant?.compare_at_pesewas
    ? savingPesewas(selectedVariant.compare_at_pesewas, selectedVariant.price_pesewas)
    : 0;

  function handleAddToCart() {
    if (!selectedVariant || selectedVariant.availability === "unavailable") return;
    const coverImg = images.find(i => !i.is_lifestyle) ?? images[0];
    const item: CartLineItem = {
      type: "variant",
      variantId: selectedVariant.id,
      productName: product!.name,
      variantLabel: selectedVariant.label,
      quantity: qty,
      unitPricePesewas: selectedVariant.price_pesewas,
      imageUrl: coverImg ? supabaseImgUrl(coverImg.storage_path) : undefined,
    };
    add(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
      <p className="mb-6 text-xs text-gray-400">
        <Link href="/shop" className="hover:underline">Shop</Link>
        {product.shop_categories && (
          <> › <Link href={`/shop/c/${product.shop_categories.slug}`} className="hover:underline">{product.shop_categories.name}</Link></>
        )}
        {" › "}{product.name}
      </p>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-gray-50">
            {images[mainImageIdx] ? (
              <Image
                src={supabaseImgUrl(images[mainImageIdx].storage_path)}
                alt={images[mainImageIdx].alt || product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-gray-300 text-sm">No image</div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setMainImageIdx(idx)}
                  className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl border-2 transition"
                  style={{ borderColor: idx === mainImageIdx ? "#00b096" : "transparent" }}
                >
                  <Image
                    src={supabaseImgUrl(img.storage_path)}
                    alt={img.alt || ""}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="flex flex-col gap-5">
          {product.shop_brands && (
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">{product.shop_brands.name}</p>
          )}
          <h1 className="text-2xl font-bold leading-snug md:text-3xl" style={{ color: "#0a2e30" }}>
            {product.name}
          </h1>
          {product.short_desc && (
            <p className="text-gray-600">{product.short_desc}</p>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold" style={{ color: "#0a2e30" }}>
              {selectedVariant ? formatPesewas(selectedVariant.price_pesewas) : "—"}
            </span>
            {selectedVariant?.compare_at_pesewas && selectedVariant.compare_at_pesewas > selectedVariant.price_pesewas && (
              <>
                <span className="text-lg text-gray-400 line-through">{formatPesewas(selectedVariant.compare_at_pesewas)}</span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: "#00b096" }}
                >
                  Save {formatPesewas(saving)}
                </span>
              </>
            )}
          </div>

          {/* Variants */}
          {variants.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Size</p>
              <VariantPicker variants={variants} selected={selectedVariantId} onChange={setSelectedVariantId} />
            </div>
          )}

          {/* Quantity + add to cart */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex items-center rounded-xl border border-gray-200 overflow-hidden">
              <button
                onClick={() => setQty(q => Math.max(1, q - 1))}
                className="flex h-12 w-12 items-center justify-center text-gray-500 transition hover:bg-gray-50"
              >
                −
              </button>
              <span className="w-10 text-center text-sm font-semibold">{qty}</span>
              <button
                onClick={() => setQty(q => q + 1)}
                className="flex h-12 w-12 items-center justify-center text-gray-500 transition hover:bg-gray-50"
              >
                +
              </button>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={!selectedVariant || selectedVariant.availability === "unavailable"}
              className="flex-1 rounded-xl py-3 text-sm font-bold text-white transition disabled:opacity-40"
              style={{ backgroundColor: added ? "#059669" : "#00b096" }}
            >
              {added ? "Added to cart ✓" : selectedVariant?.availability === "unavailable" ? "Out of stock" : "Add to cart"}
            </button>
          </div>

          {/* Delivery info */}
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <DeliveryCountdown compact className="text-sm text-gray-600" />
          </div>

          {/* Life stages / size classes tags */}
          {(product.life_stages.length > 0 || product.size_classes.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {product.life_stages.map(s => (
                <span key={s} className="rounded-full border border-gray-200 px-3 py-0.5 text-xs text-gray-600">
                  {s.replace(/_/g, " ")}
                </span>
              ))}
              {product.size_classes.map(s => (
                <span key={s} className="rounded-full border border-gray-200 px-3 py-0.5 text-xs text-gray-600">
                  {s} breed
                </span>
              ))}
            </div>
          )}

          {/* Allergen tags */}
          {product.allergen_tags.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-gray-500">Contains:</p>
              <div className="flex flex-wrap gap-1.5">
                {product.allergen_tags.map(tag => (
                  <span key={tag} className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Long description */}
      {product.long_desc && (
        <div className="mt-10 max-w-2xl">
          <h2 className="mb-4 text-lg font-bold" style={{ color: "#0a2e30" }}>About this product</h2>
          <div className="prose prose-sm text-gray-600 whitespace-pre-line">{product.long_desc}</div>
        </div>
      )}

      {/* Nutrition table */}
      {foodProfile && (
        <div className="mt-10 max-w-2xl">
          <h2 className="mb-4 text-lg font-bold" style={{ color: "#0a2e30" }}>Nutritional info</h2>
          <div className="overflow-hidden rounded-2xl border border-gray-100">
            <table className="w-full text-sm">
              <tbody>
                {[
                  { label: "Food form",        value: foodProfile.food_form?.replace(/_/g, " ") },
                  { label: "Energy (kcal/kg)", value: foodProfile.kcal_per_kg ? `${foodProfile.kcal_per_kg} kcal/kg` : null },
                  { label: "Crude protein",    value: foodProfile.protein_pct != null ? `${foodProfile.protein_pct}%` : null },
                  { label: "Crude fat",        value: foodProfile.fat_pct != null ? `${foodProfile.fat_pct}%` : null },
                  { label: "Crude fibre",      value: foodProfile.fibre_pct != null ? `${foodProfile.fibre_pct}%` : null },
                  { label: "Moisture",         value: foodProfile.moisture_pct != null ? `${foodProfile.moisture_pct}%` : null },
                ].filter(row => row.value).map((row, i) => (
                  <tr key={row.label} className={i % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                    <td className="px-4 py-2.5 font-medium text-gray-600">{row.label}</td>
                    <td className="px-4 py-2.5 text-gray-800">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
