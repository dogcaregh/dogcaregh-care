"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "pending_payment", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "packed", label: "Packed" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

interface OrderRow {
  id: string;
  order_ref: string;
  customer_name: string;
  email: string;
  neighbourhood: string;
  status: string;
  total_pesewas: number;
  created_at: string;
  paid_at: string | null;
  delivery_batch_id: string | null;
}

const LIMIT = 30;

export default function AdminOrdersPage() {
  useAdminGuard();
  return (
    <>
      <AdminNav />
      <Suspense
        fallback={
          <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
            <div className="py-20 text-center text-sm text-gray-300">Loading…</div>
          </main>
        }
      >
        <AdminOrdersInner />
      </Suspense>
    </>
  );
}

function AdminOrdersInner() {
  const searchParams = useSearchParams();
  const [orders,  setOrders]  = useState<OrderRow[]>([]);
  const [total,   setTotal]   = useState(0);
  const [loading, setLoading] = useState(true);
  const [status,  setStatus]  = useState(searchParams.get("status") ?? "");
  const [q,       setQ]       = useState(searchParams.get("q") ?? "");
  const [inputQ,  setInputQ]  = useState(searchParams.get("q") ?? "");
  const [offset,  setOffset]  = useState(0);

  const fetchOrders = useCallback((s: string, query: string, off: number) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (s)     params.set("status", s);
    if (query) params.set("q", query);
    params.set("limit",  String(LIMIT));
    params.set("offset", String(off));
    fetch(`/api/shop/admin/orders?${params}`)
      .then(r => r.json())
      .then(data => {
        setOrders(prev => off === 0 ? (data.orders ?? []) : [...prev, ...(data.orders ?? [])]);
        setTotal(data.total ?? 0);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    setOffset(0);
    fetchOrders(status, q, 0);
  }, [status, q, fetchOrders]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setQ(inputQ);
  }

  function loadMore() {
    const next = offset + LIMIT;
    setOffset(next);
    fetchOrders(status, q, next);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>Orders</h1>
        <span className="text-sm text-gray-400">{total} order{total !== 1 ? "s" : ""}</span>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-4 flex gap-2">
        <input
          value={inputQ}
          onChange={e => setInputQ(e.target.value)}
          placeholder="Search ref, name, email…"
          className="w-full max-w-sm rounded-xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-teal-400"
        />
        <button
          type="submit"
          className="rounded-xl px-4 py-2 text-sm font-semibold text-white"
          style={{ backgroundColor: "#0a2e30" }}
        >
          Search
        </button>
        {q && (
          <button
            type="button"
            onClick={() => { setQ(""); setInputQ(""); }}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 transition"
          >
            Clear
          </button>
        )}
      </form>

      {/* Status filter chips */}
      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_FILTERS.map(sf => (
          <button
            key={sf.value}
            onClick={() => setStatus(sf.value)}
            className="rounded-full border px-3 py-1 text-xs font-semibold transition"
            style={
              status === sf.value
                ? { backgroundColor: "#0a2e30", borderColor: "#0a2e30", color: "white" }
                : { borderColor: "rgba(0,0,0,.12)", color: "#555" }
            }
          >
            {sf.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left">
              <th className="px-4 py-3 font-semibold text-gray-400">Order</th>
              <th className="px-4 py-3 font-semibold text-gray-400">Customer</th>
              <th className="hidden px-4 py-3 font-semibold text-gray-400 md:table-cell">Area</th>
              <th className="px-4 py-3 font-semibold text-gray-400">Status</th>
              <th className="px-4 py-3 text-right font-semibold text-gray-400">Total</th>
              <th className="hidden px-4 py-3 font-semibold text-gray-400 md:table-cell">Date</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-sm text-gray-300">Loading…</td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-sm text-gray-300">No orders found.</td>
              </tr>
            ) : (
              orders.map(o => {
                const ss = STATUS_STYLES[o.status] ?? { label: o.status, color: "#555", bg: "rgba(0,0,0,.06)" };
                return (
                  <tr key={o.id} className="border-b border-gray-50 last:border-0 transition hover:bg-gray-50/50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold" style={{ color: "#0a2e30" }}>
                        {o.order_ref}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold" style={{ color: "#0a2e30" }}>{o.customer_name}</div>
                      <div className="text-xs text-gray-400">{o.email}</div>
                    </td>
                    <td className="hidden px-4 py-3 text-gray-500 md:table-cell">{o.neighbourhood}</td>
                    <td className="px-4 py-3">
                      <span
                        className="rounded-full px-2 py-0.5 text-xs font-semibold"
                        style={{ color: ss.color, backgroundColor: ss.bg }}
                      >
                        {ss.label}
                      </span>
                    </td>
                    <td
                      className="px-4 py-3 text-right font-semibold tabular-nums"
                      style={{ color: "#0a2e30" }}
                    >
                      {formatPesewas(o.total_pesewas)}
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-gray-400 md:table-cell">
                      {new Date(o.created_at).toLocaleDateString("en-GH", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/shop/orders/${o.id}`}
                        className="rounded-lg border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-500 transition hover:border-gray-400"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {orders.length < total && (
          <div className="border-t border-gray-100 px-4 py-3 text-center">
            <button onClick={loadMore} className="text-sm font-semibold" style={{ color: "#00b096" }}>
              Load more ({total - orders.length} remaining)
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
