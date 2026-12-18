"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPesewas } from "@/lib/shop/money";

const STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  pending_payment:  { label: "Pending Payment", color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  paid:             { label: "Paid",            color: "#3b82f6", bg: "rgba(59,130,246,.12)"  },
  packed:           { label: "Being Packed",    color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "On Its Way",      color: "#f59e0b", bg: "rgba(245,158,11,.12)"  },
  delivered:        { label: "Delivered",       color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  cancelled:        { label: "Cancelled",       color: "#ef4444", bg: "rgba(239,68,68,.12)"   },
  refunded:         { label: "Refunded",        color: "#6b7280", bg: "rgba(107,114,128,.12)" },
};

interface OrderSummary {
  id: string;
  order_ref: string;
  status: string;
  total_pesewas: number;
  created_at: string;
  paid_at: string | null;
}

export default function ShopOrdersPage() {
  const [orders,       setOrders]       = useState<OrderSummary[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [notLoggedIn,  setNotLoggedIn]  = useState(false);

  useEffect(() => {
    fetch("/api/shop/orders")
      .then(async r => {
        if (r.status === 401) {
          setNotLoggedIn(true);
          setLoading(false);
          return;
        }
        const data = await r.json();
        setOrders(data.orders ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="animate-pulse text-sm text-gray-400">Loading…</div>
      </main>
    );
  }

  if (notLoggedIn) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-6 text-gray-500">Sign in to view your order history.</p>
        <Link
          href="/login?next=/shop/orders"
          className="rounded-2xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90"
          style={{ backgroundColor: "#0a2e30" }}
        >
          Sign in
        </Link>
        <p className="mt-6">
          <Link href="/shop" className="text-sm font-semibold" style={{ color: "#00b096" }}>
            &larr; Back to shop
          </Link>
        </p>
      </main>
    );
  }

  if (orders.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-6 text-gray-400">You haven&apos;t placed any orders yet.</p>
        <Link
          href="/shop"
          className="rounded-2xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90"
          style={{ backgroundColor: "#00b096" }}
        >
          Start shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 md:px-12">
      <h1 className="mb-6 text-2xl font-bold" style={{ color: "#0a2e30" }}>Your Orders</h1>

      <div className="space-y-3">
        {orders.map(o => {
          const ss = STATUS_STYLES[o.status] ?? { label: o.status, color: "#555", bg: "rgba(0,0,0,.06)" };
          return (
            <div key={o.id} className="rounded-2xl border border-gray-100 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-sm font-bold" style={{ color: "#0a2e30" }}>
                    {o.order_ref}
                  </span>
                  <div className="mt-0.5 text-xs text-gray-400">
                    {new Date(o.created_at).toLocaleDateString("en-GH", {
                      day: "numeric", month: "short", year: "numeric",
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold tabular-nums" style={{ color: "#0a2e30" }}>
                    {formatPesewas(o.total_pesewas)}
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{ color: ss.color, backgroundColor: ss.bg }}
                  >
                    {ss.label}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 text-center">
        <Link href="/shop" className="text-sm font-semibold" style={{ color: "#00b096" }}>
          &larr; Continue shopping
        </Link>
      </div>
    </main>
  );
}
