"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { ProductForm } from "@/components/shop/admin/product-form";

export default function EditProductPage({ params }: { params: { id: string } }) {
  useAdminGuard();

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-4xl px-4 py-8 md:px-12">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Edit product</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link>
              {" › "}
              <Link href="/admin/shop/products" className="hover:text-white/70">Products</Link>
              {" › Edit"}
            </p>
          </div>
          <Link
            href="/admin/shop/products"
            className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-white/50 transition hover:bg-white/5 hover:text-white/80"
          >
            ← Back to list
          </Link>
        </div>
        <ProductForm productId={params.id} />
      </main>
    </>
  );
}
