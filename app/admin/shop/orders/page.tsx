"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas } from "@/lib/shop/money";

const STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  pending_payment:  { label: "Pending",          color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  paid:             { label: "Paid",             color: "#3b82f6", bg: "rgba(59,130,246,.12)"  },
  packed:           { label: "Packed",           color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "Out for Delivery", color: "#f59e0b", bg: "rgba(245,158,11,.12)"  },
  delivered:        { label: "Delivered",        color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  cancelled:        { label: "Cancelled",        color: "#ef4444", bg: "rgba(239,68,68,.12)"   },
  refunded:         { label: "Refunded",         color: "#6b7280", bg: "rgba(107,114,128,.12)" },
};

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "pending_payment",  label: "Pending" },
  { value: "paid",             label: "Paid" },
  { value: "packed",           label: "Packed" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered",        label: "Delivered" },
  { value: "cancelled",        label: "Cancelled" },
];

const BULK_STATUSES = [
  { value: "packed",           label: "Packed"           },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered",        label: "Delivered"        },
  { value: "cancelled",        label: "Cancelled"        },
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
            <div className="py-20 text-center text-sm text-white/30">Loading…</div>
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
  const [orders,     setOrders]     = useState<OrderRow[]>([]);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [status,     setStatus]     = useState(searchParams.get("status") ?? "");
  const [q,          setQ]          = useState(searchParams.get("q") ?? "");
  const [inputQ,     setInputQ]     = useState(searchParams.get("q") ?? "");
  const [offset,     setOffset]     = useState(0);

  // Bulk selection state
  const [selected,     setSelected]     = useState<Set<string>>(new Set());
  const [bulkStatus,   setBulkStatus]   = useState("packed");
  const [applying,     setApplying]     = useState(false);
  const [bulkResult,   setBulkResult]   = useState<{ updated: number; skipped: number } | null>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);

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
    setSelected(new Set());
    fetchOrders(status, q, 0);
  }, [status, q, fetchOrders]);

  // Sync the select-all checkbox indeterminate state
  useEffect(() => {
    if (!selectAllRef.current) return;
    const allSelected = orders.length > 0 && orders.every(o => selected.has(o.id));
    const someSelected = orders.some(o => selected.has(o.id));
    selectAllRef.current.checked       = allSelected;
    selectAllRef.current.indeterminate = someSelected && !allSelected;
  }, [selected, orders]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setQ(inputQ);
  }

  function loadMore() {
    const next = offset + LIMIT;
    setOffset(next);
    fetchOrders(status, q, next);
  }

  function toggleOrder(id: string) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
    setBulkResult(null);
  }

  function toggleAll() {
    const allSelected = orders.every(o => selected.has(o.id));
    if (allSelected) {
      setSelected(prev => {
        const next = new Set(prev);
        orders.forEach(o => next.delete(o.id));
        return next;
      });
    } else {
      setSelected(prev => {
        const next = new Set(prev);
        orders.forEach(o => next.add(o.id));
        return next;
      });
    }
    setBulkResult(null);
  }

  async function applyBulk() {
    if (selected.size === 0 || !bulkStatus || applying) return;
    setApplying(true);
    setBulkResult(null);
    try {
      const res = await fetch("/api/shop/admin/orders", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ ids: Array.from(selected), status: bulkStatus }),
      });
      const data = await res.json() as { updated: number; skipped: number };
      setBulkResult(data);
      if (data.updated > 0) {
        setSelected(new Set());
        fetchOrders(status, q, 0);
        setOffset(0);
      }
    } finally {
      setApplying(false);
    }
  }

  const selectedCount = selected.size;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Orders</h1>
          <p className="mt-0.5 text-sm text-white/40">
            <Link href="/admin/shop" className="hover:text-white/70">Shop</Link> › Orders
          </p>
        </div>
        <span className="text-sm text-white/40">{total} order{total !== 1 ? "s" : ""}</span>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-4 flex gap-2">
        <input
          value={inputQ}
          onChange={e => setInputQ(e.target.value)}
          placeholder="Search ref, name, email…"
          className="w-full max-w-sm rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none placeholder-white/30 focus:border-[#00b096]/50"
        />
        <button
          type="submit"
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition"
          style={{ backgroundColor: "#00b096" }}
        >
          Search
        </button>
        {q && (
          <button
            type="button"
            onClick={() => { setQ(""); setInputQ(""); }}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-white/50 transition hover:bg-white/5 hover:text-white/80"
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
            onClick={() => { setStatus(sf.value); setOffset(0); }}
            className="rounded-full border px-3 py-1 text-xs font-semibold transition"
            style={
              status === sf.value
                ? { backgroundColor: "rgba(0,176,150,.18)", borderColor: "rgba(0,176,150,.3)", color: "#00b096" }
                : { borderColor: "rgba(255,255,255,.12)", color: "rgba(255,255,255,.5)" }
            }
          >
            {sf.label}
          </button>
        ))}
      </div>

      {/* Bulk action bar */}
      {selectedCount > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <span className="text-sm font-semibold text-white">
            {selectedCount} order{selectedCount !== 1 ? "s" : ""} selected
          </span>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <span className="text-sm text-white/40">Change status to:</span>
            <select
              value={bulkStatus}
              onChange={e => { setBulkStatus(e.target.value); setBulkResult(null); }}
              className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white outline-none focus:border-[#00b096]/50"
            >
              {BULK_STATUSES.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <button
              onClick={applyBulk}
              disabled={applying}
              className="rounded-lg px-4 py-1.5 text-sm font-bold text-white transition disabled:opacity-50"
              style={{ backgroundColor: "#00b096" }}
            >
              {applying ? "Applying…" : "Apply"}
            </button>
            {bulkResult && (
              <span className="text-sm" style={{ color: bulkResult.updated > 0 ? "#00b096" : "#f87171" }}>
                {bulkResult.updated > 0
                  ? `✓ ${bulkResult.updated} updated${bulkResult.skipped > 0 ? `, ${bulkResult.skipped} skipped` : ""}`
                  : `Nothing updated — transition not allowed for selected orders`}
              </span>
            )}
          </div>
          <button
            onClick={() => { setSelected(new Set()); setBulkResult(null); }}
            className="text-xs text-white/40 transition hover:text-white/70"
          >
            Clear
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs text-white/40">
              <th className="px-4 py-3">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  onChange={toggleAll}
                  className="h-4 w-4 cursor-pointer rounded accent-teal-400"
                />
              </th>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="hidden px-4 py-3 font-semibold md:table-cell">Area</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Total</th>
              <th className="hidden px-4 py-3 font-semibold md:table-cell">Date</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading && orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-16 text-center text-sm text-white/30">Loading…</td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-16 text-center text-sm text-white/30">No orders found.</td>
              </tr>
            ) : (
              orders.map(o => {
                const ss      = STATUS_STYLES[o.status] ?? { label: o.status, color: "rgba(255,255,255,.5)", bg: "rgba(255,255,255,.06)" };
                const checked = selected.has(o.id);
                return (
                  <tr
                    key={o.id}
                    className="border-b border-white/5 last:border-0 transition hover:bg-white/[.02]"
                    style={checked ? { backgroundColor: "rgba(0,176,150,.06)" } : undefined}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOrder(o.id)}
                        className="h-4 w-4 cursor-pointer rounded accent-teal-400"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-white">{o.order_ref}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{o.customer_name}</div>
                      <div className="text-xs text-white/40">{o.email}</div>
                    </td>
                    <td className="hidden px-4 py-3 text-white/50 md:table-cell">{o.neighbourhood}</td>
                    <td className="px-4 py-3">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{ color: ss.color, backgroundColor: ss.bg }}
                      >
                        {ss.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-white">
                      {formatPesewas(o.total_pesewas)}
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-white/40 md:table-cell">
                      {new Date(o.created_at).toLocaleDateString("en-GH", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/shop/orders/${o.id}`}
                        className="text-xs font-semibold transition"
                        style={{ color: "#00b096" }}
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {orders.length < total && (
          <div className="border-t border-white/10 px-4 py-3 text-center">
            <button
              onClick={loadMore}
              className="text-sm font-semibold transition hover:opacity-80"
              style={{ color: "#00b096" }}
            >
              Load more ({total - orders.length} remaining)
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
