"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";

interface Overview {
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  totalCategories: number;
  totalBrands: number;
  totalBundles: number;
}

export default function ShopOverviewPage() {
  useAdminGuard();
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/shop/admin/products").then(r => r.json()),
      fetch("/api/shop/admin/categories").then(r => r.json()),
      fetch("/api/shop/admin/brands").then(r => r.json()),
      fetch("/api/shop/admin/bundles").then(r => r.json()),
    ]).then(([products, categories, brands, bundles]) => {
      const prods = Array.isArray(products) ? products : [];
      setData({
        totalProducts: prods.length,
        activeProducts: prods.filter((p: { status: string }) => p.status === "active").length,
        draftProducts: prods.filter((p: { status: string }) => p.status === "draft").length,
        totalCategories: Array.isArray(categories) ? categories.length : 0,
        totalBrands: Array.isArray(brands) ? brands.length : 0,
        totalBundles: Array.isArray(bundles) ? bundles.length : 0,
      });
      setLoading(false);
    });
  }, []);

  const tiles = [
    { label: "Total products", value: data?.totalProducts ?? "—", href: "/admin/shop/products" },
    { label: "Active",         value: data?.activeProducts ?? "—", href: "/admin/shop/products?status=active" },
    { label: "Drafts",         value: data?.draftProducts ?? "—",  href: "/admin/shop/products?status=draft" },
    { label: "Categories",     value: data?.totalCategories ?? "—", href: "/admin/shop/categories" },
    { label: "Brands",         value: data?.totalBrands ?? "—",    href: "/admin/shop/brands" },
    { label: "Bundles",        value: data?.totalBundles ?? "—",   href: "/admin/shop/bundles" },
  ];

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Shop</h1>
            <p className="mt-1 text-sm text-white/50">Catalogue overview</p>
          </div>
          <Link
            href="/admin/shop/products/new"
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
            style={{ backgroundColor: "#00b096" }}
          >
            + New product
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {tiles.map(t => (
            <Link
              key={t.label}
              href={t.href}
              className="rounded-2xl border border-white/10 bg-white/[.03] p-5 transition hover:border-[#00b096]/30"
            >
              <div className="text-3xl font-bold text-white">{loading ? "…" : t.value}</div>
              <div className="mt-1 text-xs text-white/50">{t.label}</div>
            </Link>
          ))}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Manage products",   desc: "Add, edit, archive products",         href: "/admin/shop/products"   },
            { label: "Manage categories", desc: "Define category fields",               href: "/admin/shop/categories" },
            { label: "Manage brands",     desc: "Add and edit product brands",          href: "/admin/shop/brands"     },
            { label: "Manage bundles",    desc: "Curated packs and starter kits",       href: "/admin/shop/bundles"    },
          ].map(card => (
            <Link
              key={card.href}
              href={card.href}
              className="rounded-2xl border border-white/10 bg-white/[.03] p-5 transition hover:border-[#00b096]/30"
            >
              <div className="font-semibold text-white">{card.label}</div>
              <div className="mt-1 text-sm text-white/50">{card.desc}</div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
