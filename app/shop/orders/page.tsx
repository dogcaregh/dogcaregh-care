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

interface OrderItem {
  name_snapshot: string;
  label_snapshot: string;
  quantity: number;
  unit_price_pesewas: number;
  line_total_pesewas: number;
}

interface OrderSummary {
  id: string;
  order_ref: string;
  status: string;
  total_pesewas: number;
  created_at: string;
  paid_at: string | null;
}

interface OrderDetail extends OrderSummary {
  subtotal_pesewas: number;
  delivery_fee_pesewas: number;
  customer_name: string;
  neighbourhood: string;
  shop_order_items: OrderItem[];
}

function StatusBadge({ status }: { status: string }) {
  const ss = STATUS_STYLES[status] ?? { label: status, color: "#555", bg: "rgba(0,0,0,.06)" };
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ color: ss.color, backgroundColor: ss.bg }}
    >
      {ss.label}
    </span>
  );
}

function GuestLookup() {
  const [email,   setEmail]   = useState("");
  const [ref,     setRef]     = useState("");
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState<OrderDetail | null>(null);
  const [error,   setError]   = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    const params = new URLSearchParams({ email: email.trim(), ref: ref.trim() });
    const res = await fetch(`/api/shop/orders/lookup?${params}`);
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error ?? "Something went wrong."); return; }
    setResult(data.order);
  }

  return (
    <div>
      <h2 className="mb-1 text-base font-bold" style={{ color: "#0a2e30" }}>Look up a guest order</h2>
      <p className="mb-4 text-sm text-gray-500">Enter the email and reference number from your confirmation.</p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-500 uppercase tracking-wide">Email address</label>
          <input
            required type="email"
            value={email} onChange={e => setEmail(e.target.value)}
            placeholder="ama@example.com"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-teal-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-500 uppercase tracking-wide">Order reference</label>
          <input
            required
            value={ref} onChange={e => setRef(e.target.value)}
            placeholder="e.g. DCG-SHOP-00001"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-mono outline-none focus:border-teal-400"
          />
          <p className="mt-1 text-xs text-gray-400">Found in your order confirmation email.</p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
        )}

        <button
          type="submit" disabled={loading}
          className="w-full rounded-xl py-3 text-sm font-bold text-white transition disabled:opacity-50"
          style={{ backgroundColor: "#0a2e30" }}
        >
          {loading ? "Looking up…" : "Track my order"}
        </button>
      </form>

      {result && (
        <div className="mt-6 rounded-2xl border border-gray-100 bg-white overflow-hidden">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100">
            <div>
              <p className="font-mono text-sm font-bold" style={{ color: "#0a2e30" }}>{result.order_ref}</p>
              <p className="mt-0.5 text-xs text-gray-400">
                {new Date(result.created_at).toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>
            <StatusBadge status={result.status} />
          </div>

          {/* Items */}
          {result.shop_order_items?.length > 0 && (
            <div className="px-5 py-3 space-y-2 border-b border-gray-100">
              {result.shop_order_items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-gray-600 leading-snug">
                    {item.name_snapshot}
                    {item.label_snapshot && <span className="text-gray-400"> · {item.label_snapshot}</span>}
                    <span className="text-gray-400"> ×{item.quantity}</span>
                  </span>
                  <span className="tabular-nums font-semibold" style={{ color: "#0a2e30" }}>
                    {formatPesewas(item.line_total_pesewas)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Totals */}
          <div className="px-5 py-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span><span className="tabular-nums">{formatPesewas(result.subtotal_pesewas)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Delivery</span><span className="tabular-nums">{formatPesewas(result.delivery_fee_pesewas)}</span>
            </div>
            <div className="flex justify-between font-bold pt-1 border-t border-gray-100" style={{ color: "#0a2e30" }}>
              <span>Total</span><span className="tabular-nums">{formatPesewas(result.total_pesewas)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShopOrdersPage() {
  const [orders,      setOrders]      = useState<OrderSummary[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [notLoggedIn, setNotLoggedIn] = useState(false);

  useEffect(() => {
    fetch("/api/shop/orders")
      .then(async r => {
        if (r.status === 401) { setNotLoggedIn(true); setLoading(false); return; }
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
      <main className="mx-auto max-w-4xl px-4 py-10 md:px-12">
        <h1 className="mb-8 text-2xl font-bold" style={{ color: "#0a2e30" }}>Order History</h1>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Sign in panel */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6">
            <h2 className="mb-1 text-base font-bold" style={{ color: "#0a2e30" }}>DogCareGH account</h2>
            <p className="mb-5 text-sm text-gray-500">Sign in to see all your past orders in one place.</p>
            <Link
              href="/login?redirect=/shop/orders"
              className="block w-full rounded-xl py-3 text-center text-sm font-bold text-white transition hover:opacity-90"
              style={{ backgroundColor: "#00b096" }}
            >
              Sign in
            </Link>
            <p className="mt-3 text-center text-xs text-gray-400">
              No account?{" "}
              <Link href="/register" className="font-semibold underline" style={{ color: "#00b096" }}>
                Create one free
              </Link>
            </p>
          </div>

          {/* Guest lookup panel */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6">
            <GuestLookup />
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link href="/shop" className="text-sm font-semibold" style={{ color: "#00b096" }}>
            &larr; Back to shop
          </Link>
        </div>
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
        {orders.map(o => (
          <Link
            key={o.id}
            href={`/shop/orders/${o.id}`}
            className="block rounded-2xl border border-gray-100 bg-white p-5 transition hover:border-gray-300 hover:shadow-sm"
          >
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
                <StatusBadge status={o.status} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link href="/shop" className="text-sm font-semibold" style={{ color: "#00b096" }}>
          &larr; Continue shopping
        </Link>
      </div>
    </main>
  );
}
