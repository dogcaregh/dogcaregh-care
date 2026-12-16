"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase";
import type { ShopProductImage } from "@/types/shop";

interface Props {
  productId: string;
  images: ShopProductImage[];
  onChange: (images: ShopProductImage[]) => void;
}

export function ImageManager({ productId, images, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");

    const supabase = createClient();
    const toProcess = Array.from(files).slice(0, 4 - images.length);

    for (const file of toProcess) {
      const ext = file.name.split(".").pop();
      const path = `products/${productId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("shop-media")
        .upload(path, file, { cacheControl: "31536000", upsert: false });

      if (uploadErr) { setError(uploadErr.message); continue; }

      const res = await fetch(`/api/shop/admin/products/${productId}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storage_path: path,
          alt: file.name.replace(/\.[^.]+$/, ""),
          is_lifestyle: false,
          sort_order: images.length,
        }),
      });

      if (res.ok) {
        const img = await res.json() as ShopProductImage;
        onChange([...images, img]);
      }
    }

    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function remove(img: ShopProductImage) {
    const supabase = createClient();
    await supabase.storage.from("shop-media").remove([img.storage_path]);
    await fetch(`/api/shop/admin/products/${productId}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        images
          .filter(i => i.id !== img.id)
          .map((i, idx) => ({ id: i.id, sort_order: idx }))
      ),
    });
    // Optimistically remove from local state
    onChange(images.filter(i => i.id !== img.id));
  }

  async function move(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const updated = [...images];
    [updated[idx], updated[target]] = [updated[target], updated[idx]];
    const withOrder = updated.map((im, i) => ({ ...im, sort_order: i }));
    onChange(withOrder);

    await fetch(`/api/shop/admin/products/${productId}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withOrder.map(im => ({ id: im.id, sort_order: im.sort_order }))),
    });
  }

  function publicUrl(path: string) {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return `${base}/storage/v1/object/public/shop-media/${path}`;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {images.map((img, idx) => (
          <div key={img.id} className="group relative h-24 w-24 overflow-hidden rounded-xl border border-white/10">
            <img
              src={publicUrl(img.storage_path)}
              alt={img.alt ?? ""}
              className="h-full w-full object-cover"
            />
            {img.is_lifestyle && (
              <span className="absolute left-1 top-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white/70">
                lifestyle
              </span>
            )}
            <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/50 opacity-0 transition group-hover:opacity-100">
              <button
                type="button"
                onClick={() => move(idx, -1)}
                disabled={idx === 0}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white disabled:opacity-30"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => remove(img)}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500/80 text-white"
              >
                ×
              </button>
              <button
                type="button"
                onClick={() => move(idx, 1)}
                disabled={idx === images.length - 1}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white disabled:opacity-30"
              >
                ›
              </button>
            </div>
          </div>
        ))}

        {images.length < 4 && (
          <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/20 text-white/30 transition hover:border-[#00b096]/50 hover:text-[#00b096]/70">
            {uploading ? (
              <span className="text-xs">Uploading…</span>
            ) : (
              <>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
                <span className="text-xs">Add image</span>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={e => upload(e.target.files)}
              disabled={uploading}
            />
          </label>
        )}
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
      <p className="text-xs text-white/30">First image is the cover. Max 4 images. Click an image to reorder or remove.</p>
    </div>
  );
}
