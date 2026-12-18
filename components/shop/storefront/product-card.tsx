"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPesewas } from "@/lib/shop/money";
import { useCart } from "@/lib/shop/cart-context";
import type { CartLineItem } from "@/types/shop";

interface Variant {
  id: string;
  label: string;
  price_pesewas: number;
  compare_at_pesewas: number | null;
  availability: string;
  is_default: boolean;
  sort_order: number;
}

interface ProductImage {
  storage_path: string;
  alt: string;
  sort_order: number;
  is_lifestyle: boolean;
  variant_id: string | null;
}

interface Props {
  slug: string;
  name: string;
  short_desc: string | null;
  brandName?: string;
  variants: Variant[];
  images: ProductImage[];
}

function supabaseImgUrl(storagePath: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/shop-media/${storagePath}`;
}

export function ProductCard({ slug, name, short_desc, brandName, variants, images }: Props) {
  const { add } = useCart();
  const [hovered, setHovered] = useState(false);
  const [added, setAdded] = useState(false);

  const sortedVariants = [...variants].sort((a, b) => a.sort_order - b.sort_order);
  const defaultVariant = sortedVariants.find(v => v.is_default) ?? sortedVariants[0];

  const coverImage = images
    .filter(i => !i.is_lifestyle)
    .sort((a, b) => a.sort_order - b.sort_order)[0];
  const lifestyleImage = images
    .filter(i => i.is_lifestyle)
    .sort((a, b) => a.sort_order - b.sort_order)[0];

  const displayImage = hovered && lifestyleImage ? lifestyleImage : coverImage;

  const minPrice = sortedVariants.length
    ? Math.min(...sortedVariants.map(v => v.price_pesewas))
    : 0;
  const hasDiscount = sortedVariants.some(v => v.compare_at_pesewas && v.compare_at_pesewas > v.price_pesewas);

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    if (!defaultVariant || defaultVariant.availability === "unavailable") return;
    const item: CartLineItem = {
      type: "variant",
      variantId: defaultVariant.id,
      productName: name,
      variantLabel: defaultVariant.label,
      quantity: 1,
      unitPricePesewas: defaultVariant.price_pesewas,
      imageUrl: coverImage ? supabaseImgUrl(coverImage.storage_path) : undefined,
    };
    add(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <Link
      href={`/shop/p/${slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition hover:shadow-md"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Image */}
      <div className="relative aspect-[4/5] overflow-hidden bg-gray-50">
        {displayImage ? (
          <Image
            src={supabaseImgUrl(displayImage.storage_path)}
            alt={displayImage.alt || name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-103"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-gray-300">No image</div>
        )}
        {hasDiscount && (
          <div
            className="absolute left-3 top-3 rounded-full px-2 py-0.5 text-xs font-bold text-white"
            style={{ backgroundColor: "#00b096" }}
          >
            Sale
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-4">
        {brandName && (
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
            {brandName}
          </p>
        )}
        <h3 className="mb-1 line-clamp-2 text-sm font-semibold leading-snug" style={{ color: "#0a2e30" }}>
          {name}
        </h3>
        {short_desc && (
          <p className="mb-3 line-clamp-2 text-xs text-gray-500">{short_desc}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2">
          <div>
            <span className="text-sm font-bold" style={{ color: "#0a2e30" }}>
              {sortedVariants.length > 1 ? "From " : ""}{formatPesewas(minPrice)}
            </span>
            {defaultVariant?.compare_at_pesewas && defaultVariant.compare_at_pesewas > defaultVariant.price_pesewas && (
              <span className="ml-1.5 text-xs text-gray-400 line-through">
                {formatPesewas(defaultVariant.compare_at_pesewas)}
              </span>
            )}
          </div>
          <button
            onClick={handleAddToCart}
            disabled={!defaultVariant || defaultVariant.availability === "unavailable"}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition disabled:opacity-40"
            style={{ backgroundColor: added ? "#059669" : "#00b096" }}
          >
            {added ? "Added ✓" : "Add"}
          </button>
        </div>
      </div>
    </Link>
  );
}
