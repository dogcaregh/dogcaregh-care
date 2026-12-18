"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas } from "@/lib/shop/money";

const STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  pending_payment:  { label: "Pending",         color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  paid:             { label: "Paid",            color: "#3b82f6", bg: "rgba(59,130,246,.12)"  },
  packed:           { label: "Packed",          color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "Out for Delivery",color: "#f59e0b", bg: "rgba(245,158,11,.12)"  },
  delivered:        { label: "Delivered",       color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  cancelled:        { label: "Cancelled",       color: "#ef4444", bg: "rgba(239,68,68,.12)"   },
  refunded:         { label: "Refunded",        color: "#6b7280", bg: "rgba(107,114,128,.12)" },
};

interface Overview {
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  totalCategories: number;
  totalBrands: number;
  totalBundles: number;
  totalOrders: number;
  pendingOrders: number;
  activeBatches: number;
}

interface RecentOrder {
  id: string;
  order_ref: string;
  customer_name: string;
  status: string;
  total_pesewas: number;
  created_at: string;
}

export default function ShopOverviewPage() {
  useAdminGuard();
  const [data,         setData]         = useState<Overview | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/shop/admin/products").then(r => r.json()),
      fetch("/api/shop/admin/categories").then(r => r.json()),
      fetch("/api/shop/admin/brands").then(r => r.json()),
      fetch("/api/shop/admin/bundles").then(r => r.json()),
      fetch("/api/shop/admin/orders?limit=8").then(r => r.json()),
      fetch("/api/shop/admin/orders?status=pending_payment&limit=1").then(r => r.json()),
      fetch("/api/shop/admin/batches").then(r => r.json()),
    ]).then(([products, categories, brands, bundles, orders, pending, batches]) => {
      const prods     = Array.isArray(products) ? products : [];
      const batchList: { status: string }[] = batches.batches ?? [];
      setRecentOrders(orders.orders ?? []);
      setData({
        totalProducts:  prods.length,
        activeProducts: prods.filter((p: { status: string }) => p.status === "active").length,
        draftProducts:  prods.filter((p: { status: string }) => p.status === "draft").length,
        totalCategories: Array.isArray(categories) ? categories.length : 0,
        totalBrands:     Array.isArray(brands)     ? brands.length     : 0,
        totalBundles:    Array.isArray(bundles)     ? bundles.length    : 0,
        totalOrders:   orders.total  ?? 0,
        pendingOrders: pending.total ?? 0,
        activeBatches: batchList.filter(b => b.status !== "done").length,
      });
      setLoading(false);
    });
  }, []);

  const pending = data?.pendingOrders ?? 0;

  const statTiles = [
    { label: "Products",        value: data?.totalProducts  ?? "—", href: "/admin/shop/products"                      },
    { label: "Active",          value: data?.activeProducts ?? "—", href: "/admin/shop/products?status=active"        },
    { label: "Drafts",          value: data?.draftProducts  ?? "—", href: "/admin/shop/products?status=draft"         },
    { label: "Orders",          value: data?.totalOrders    ?? "—", href: "/admin/shop/orders"                        },
    { label: "Pending payment", value: data?.pendingOrders  ?? "—", href: "/admin/shop/orders?status=pending_payment", alert: !loading && pending > 0 },
    { label: "Active batches",  value: data?.activeBatches  ?? "—", href: "/admin/shop/batches"                       },
  ];

  const quickLinks = [
    { label: "Products",   desc: "Add, edit, archive products",    href: "/admin/shop/products"   },
    { label: "Categories", desc: "Define category fields",          href: "/admin/shop/categories" },
    { label: "Brands",     desc: "Add and edit brands",             href: "/admin/shop/brands"     },
    { label: "Bundles",    desc: "Curated packs and kits",          href: "/admin/shop/bundles"    },
    { label: "Orders",     desc: "Manage and fulfil orders",        href: "/admin/shop/orders"     },
    { label: "Batches",    desc: "Delivery batch scheduling",       href: "/admin/shop/batches"    },
    { label: "Planner",    desc: "Diet calculator breed data",      href: "/admin/shop/planner"    },
  ];

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Shop</h1>
            <p className="mt-1 text-sm text-white/50">Overview</p>
          </div>
          <Link
            href="/admin/shop/products/new"
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition"
            style={{ backgroundColor: "#00b096" }}
          >
            + New product
          </Link>
        </div>

        {/* Stat tiles */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {statTiles.map(t => (
            <Link
              key={t.label}
              href={t.href}
              className="rounded-2xl border p-5 transition"
              style={t.alert
                ? { borderColor: "rgba(245,158,11,.35)", backgroundColor: "rgba(245,158,11,.06)" }
                : { borderColor: "rgba(255,255,255,.08)", backgroundColor: "rgba(255,255,255,.03)" }
              }
            >
              <div
                className="text-3xl font-bold"
                style={{ color: t.alert ? "#f59e0b" : "white" }}
              >
                {loading ? "…" : t.value}
              </div>
              <div className="mt-1 text-xs" style={{ color: t.alert ? "rgba(245,158,11,.7)" : "rgba(255,255,255,.45)" }}>
                {t.label}
              </div>
            </Link>
          ))}
        </div>

        {/* Recent orders */}
        {(!loading && recentOrders.length > 0) && (
          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white/50">Recent orders</h2>
              <Link
                href="/admin/shop/orders"
                className="text-xs font-semibold transition hover:opacity-80"
                style={{ color: "#00b096" }}
              >
                See all →
              </Link>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full min-w-[500px] text-sm">
                <tbody>
                  {recentOrders.map(o => {
                    const ss = STATUS_STYLES[o.status] ?? { label: o.status, color: "rgba(255,255,255,.5)", bg: "rgba(255,255,255,.06)" };
                    return (
                      <tr key={o.id} className="border-b border-white/5 last:border-0 transition hover:bg-white/[.02]">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-white">{o.order_ref}</td>
                        <td className="px-4 py-3 text-white/70">{o.customer_name}</td>
                        <td className="px-4 py-3">
                          <span
                            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                            style={{ color: ss.color, backgroundColor: ss.bg }}
                          >
                            {ss.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-white/60">
                          {formatPesewas(o.total_pesewas)}
                        </td>
                        <td className="hidden px-4 py-3 text-xs text-white/30 md:table-cell">
                          {new Date(o.created_at).toLocaleDateString("en-GH", { day: "numeric", month: "short" })}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/admin/shop/orders/${o.id}`}
                            className="text-xs font-semibold transition hover:opacity-80"
                            style={{ color: "#00b096" }}
                          >
                            View →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Quick links */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {quickLinks.map(card => (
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
