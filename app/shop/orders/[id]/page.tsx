"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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

const STATUS_MESSAGE: Record<string, string> = {
  pending_payment:  "Waiting for payment confirmation.",
  paid:             "Payment confirmed — we're preparing your order.",
  packed:           "Your order is packed and ready for dispatch.",
  out_for_delivery: "Your order is on its way to you!",
  delivered:        "Delivered. Enjoy!",
  cancelled:        "This order was cancelled.",
  refunded:         "This order has been refunded.",
};

interface OrderItem {
  name_snapshot: string;
  label_snapshot: string;
  quantity: number;
  unit_price_pesewas: number;
  line_total_pesewas: number;
}

interface Order {
  id: string;
  order_ref: string;
  status: string;
  created_at: string;
  paid_at: string | null;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  neighbourhood: string;
  subtotal_pesewas: number;
  delivery_fee_pesewas: number;
  total_pesewas: number;
  shop_order_items: OrderItem[];
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order,   setOrder]   = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    fetch(`/api/shop/orders/${id}`)
      .then(async r => {
        if (r.status === 401) { setAuthError(true);  setLoading(false); return; }
        if (r.status === 404) { setNotFound(true);   setLoading(false); return; }
        const data = await r.json();
        setOrder(data.order);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="animate-pulse text-sm text-gray-400">Loading…</div>
      </main>
    );
  }

  if (authError) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-6 text-gray-500">Sign in to view your orders.</p>
        <Link
          href={`/login?redirect=/shop/orders/${id}`}
          className="rounded-2xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-90"
          style={{ backgroundColor: "#0a2e30" }}
        >
          Sign in
        </Link>
      </main>
    );
  }

  if (notFound || !order) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-2 text-gray-500">Order not found.</p>
        <p className="mb-6 text-sm text-gray-400">It may belong to a different account.</p>
        <Link href="/shop/orders" className="text-sm font-semibold" style={{ color: "#00b096" }}>
          ← Your orders
        </Link>
      </main>
    );
  }

  const ss = STATUS_STYLES[order.status] ?? { label: order.status, color: "#555", bg: "rgba(0,0,0,.06)" };
  const statusMsg = STATUS_MESSAGE[order.status];

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 md:px-12">
      {/* Breadcrumb */}
      <p className="mb-5 text-xs text-gray-400">
        <Link href="/shop/orders" className="hover:underline">Orders</Link> › {order.order_ref}
      </p>

      {/* Status banner */}
      <div
        className="mb-6 flex items-center gap-4 rounded-2xl px-5 py-4"
        style={{ backgroundColor: ss.bg }}
      >
        <div className="flex-1">
          <span
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={{ color: ss.color, backgroundColor: ss.bg, border: `1px solid ${ss.color}30` }}
          >
            {ss.label}
          </span>
          {statusMsg && <p className="mt-2 text-sm" style={{ color: ss.color }}>{statusMsg}</p>}
        </div>
      </div>

      {/* Order header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold font-mono" style={{ color: "#0a2e30" }}>{order.order_ref}</h1>
        <p className="mt-0.5 text-sm text-gray-400">
          Placed{" "}
          {new Date(order.created_at).toLocaleDateString("en-GH", {
            day: "numeric", month: "long", year: "numeric",
          })}
          {order.paid_at && (
            <> · Paid {new Date(order.paid_at).toLocaleDateString("en-GH", { day: "numeric", month: "long", year: "numeric" })}</>
          )}
        </p>
      </div>

      <div className="space-y-4">
        {/* Items */}
        <section className="rounded-2xl border border-gray-100 bg-white overflow-hidden">
          <div className="border-b border-gray-100 px-5 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">Items</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {order.shop_order_items.map((item, i) => (
              <div key={i} className="flex items-start justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="text-sm font-semibold leading-snug" style={{ color: "#0a2e30" }}>
                    {item.name_snapshot}
                  </p>
                  {item.label_snapshot && (
                    <p className="text-xs text-gray-400 mt-0.5">{item.label_snapshot}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatPesewas(item.unit_price_pesewas)} × {item.quantity}
                  </p>
                </div>
                <span className="tabular-nums text-sm font-bold shrink-0" style={{ color: "#0a2e30" }}>
                  {formatPesewas(item.line_total_pesewas)}
                </span>
              </div>
            ))}
          </div>
          {/* Totals */}
          <div className="border-t border-gray-100 px-5 py-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPesewas(order.subtotal_pesewas)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Delivery</span>
              <span className="tabular-nums">{formatPesewas(order.delivery_fee_pesewas)}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-1.5 border-t border-gray-100" style={{ color: "#0a2e30" }}>
              <span>Total</span>
              <span className="tabular-nums">{formatPesewas(order.total_pesewas)}</span>
            </div>
          </div>
        </section>

        {/* Delivery address */}
        <section className="rounded-2xl border border-gray-100 bg-white px-5 py-4">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">Delivery address</h2>
          <p className="text-sm font-semibold" style={{ color: "#0a2e30" }}>{order.customer_name}</p>
          <p className="mt-0.5 text-sm text-gray-500">{order.address}</p>
          <p className="text-sm text-gray-500">{order.neighbourhood}</p>
          <p className="mt-1 text-sm text-gray-400">{order.phone}</p>
        </section>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/shop/orders" className="text-sm font-semibold" style={{ color: "#00b096" }}>
          ← All orders
        </Link>
        <Link
          href="/shop"
          className="rounded-2xl border border-gray-200 px-6 py-2.5 text-center text-sm font-semibold text-gray-600 transition hover:border-gray-400"
        >
          Continue shopping
        </Link>
      </div>
    </main>
  );
}
