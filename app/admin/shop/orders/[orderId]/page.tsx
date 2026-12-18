"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas } from "@/lib/shop/money";

const STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  pending_payment:  { label: "Pending Payment",  color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  paid:             { label: "Paid",             color: "#3b82f6", bg: "rgba(59,130,246,.12)"  },
  packed:           { label: "Packed",           color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "Out for Delivery", color: "#f59e0b", bg: "rgba(245,158,11,.12)"  },
  delivered:        { label: "Delivered",        color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  cancelled:        { label: "Cancelled",        color: "#ef4444", bg: "rgba(239,68,68,.12)"   },
  refunded:         { label: "Refunded",         color: "#6b7280", bg: "rgba(107,114,128,.12)" },
};

const NEXT_STATUSES: Record<string, string[]> = {
  pending_payment:  ["paid", "cancelled"],
  paid:             ["packed", "cancelled"],
  packed:           ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered:        [],
  cancelled:        [],
  refunded:         [],
};

interface OrderItem {
  id: string;
  name_snapshot: string;
  label_snapshot: string;
  quantity: number;
  unit_price_pesewas: number;
  line_total_pesewas: number;
}

interface BatchInfo {
  id: string;
  delivery_date: string;
  slot: string;
  status: string;
}

interface BatchOption extends BatchInfo {
  order_count: number;
  cutoff_at: string;
}

interface OrderDetail {
  id: string;
  order_ref: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  neighbourhood: string;
  status: string;
  subtotal_pesewas: number;
  delivery_fee_pesewas: number;
  total_pesewas: number;
  created_at: string;
  paid_at: string | null;
  delivery_batch_id: string | null;
  reminder_opt_in: boolean;
  reminder_channel: string;
  items: OrderItem[];
  batch: BatchInfo | null;
}

export default function AdminOrderDetailPage({ params }: { params: { orderId: string } }) {
  useAdminGuard();

  const [order,         setOrder]         = useState<OrderDetail | null>(null);
  const [batches,       setBatches]       = useState<BatchOption[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [nextStatus,    setNextStatus]    = useState("");
  const [selectedBatch, setSelectedBatch] = useState("");
  const [saving,        setSaving]        = useState(false);
  const [savingBatch,   setSavingBatch]   = useState(false);
  const [msg,           setMsg]           = useState("");
  const [msgKind,       setMsgKind]       = useState<"ok" | "err">("ok");

  useEffect(() => {
    Promise.all([
      fetch(`/api/shop/admin/orders/${params.orderId}`).then(r => r.json()),
      fetch("/api/shop/admin/batches").then(r => r.json()),
    ]).then(([orderData, batchData]) => {
      setOrder(orderData);
      setSelectedBatch(orderData.delivery_batch_id ?? "");
      setBatches(batchData.batches ?? []);
      setLoading(false);
    });
  }, [params.orderId]);

  async function handleStatusChange() {
    if (!nextStatus || !order) return;
    setSaving(true);
    setMsg("");
    const res  = await fetch(`/api/shop/admin/orders/${order.id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrder(o => o ? { ...o, status: data.status } : o);
      setNextStatus("");
      setMsg(`Status updated to "${STATUS_STYLES[nextStatus]?.label ?? nextStatus}".`);
      setMsgKind("ok");
    } else {
      setMsg(data.error ?? "Failed to update status.");
      setMsgKind("err");
    }
    setSaving(false);
  }

  async function handleBatchAssign() {
    if (!order) return;
    setSavingBatch(true);
    setMsg("");
    const res  = await fetch(`/api/shop/admin/orders/${order.id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ delivery_batch_id: selectedBatch || null }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrder(o => o ? { ...o, delivery_batch_id: data.delivery_batch_id } : o);
      setMsg("Batch assignment saved.");
      setMsgKind("ok");
    } else {
      setMsg(data.error ?? "Failed to assign batch.");
      setMsgKind("err");
    }
    setSavingBatch(false);
  }

  if (loading) {
    return (
      <>
        <AdminNav />
        <main className="mx-auto max-w-4xl px-4 py-8 md:px-12">
          <div className="py-20 text-center text-sm text-white/30">Loading…</div>
        </main>
      </>
    );
  }

  if (!order) {
    return (
      <>
        <AdminNav />
        <main className="mx-auto max-w-4xl px-4 py-8 md:px-12">
          <p className="text-sm text-white/50">Order not found.</p>
          <Link href="/admin/shop/orders" className="mt-2 inline-block text-sm" style={{ color: "#00b096" }}>
            ← Back to orders
          </Link>
        </main>
      </>
    );
  }

  const ss         = STATUS_STYLES[order.status] ?? { label: order.status, color: "rgba(255,255,255,.5)", bg: "rgba(255,255,255,.06)" };
  const nextOpts   = NEXT_STATUSES[order.status] ?? [];
  const assignable = batches.filter(b => ["open", "closed", "purchasing"].includes(b.status));

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 md:px-12">

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link>
              {" › "}
              <Link href="/admin/shop/orders" className="hover:text-white/70">Orders</Link>
              {" › "}{order.order_ref}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-white">{order.order_ref}</h1>
              <span
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{ color: ss.color, backgroundColor: ss.bg }}
              >
                {ss.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-white/40">
              Placed{" "}
              {new Date(order.created_at).toLocaleString("en-GH", {
                day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
              })}
              {order.paid_at && (
                <> &middot; Paid{" "}
                  {new Date(order.paid_at).toLocaleString("en-GH", {
                    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                  })}
                </>
              )}
            </p>
          </div>
          <Link
            href="/admin/shop/orders"
            className="shrink-0 rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-white/50 transition hover:bg-white/5 hover:text-white/80"
          >
            ← Back to orders
          </Link>
        </div>

        {msg && (
          <div
            className="rounded-xl border px-4 py-3 text-sm font-medium"
            style={
              msgKind === "ok"
                ? { borderColor: "rgba(16,185,129,.3)", backgroundColor: "rgba(16,185,129,.08)", color: "#6ee7b7" }
                : { borderColor: "rgba(239,68,68,.3)",  backgroundColor: "rgba(239,68,68,.08)",  color: "#fca5a5" }
            }
          >
            {msg}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">

          {/* Left: customer + items */}
          <div className="space-y-6 lg:col-span-2">

            {/* Customer */}
            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/40">Customer</h2>
              <div className="space-y-1 text-sm">
                <div className="font-semibold text-white">{order.customer_name}</div>
                <div className="text-white/50">{order.email}</div>
                <div className="text-white/50">{order.phone}</div>
                <div className="mt-2 text-white/50">{order.address}</div>
                <div className="font-semibold text-white/70">{order.neighbourhood}</div>
              </div>
              {order.reminder_opt_in && (
                <p className="mt-3 text-xs text-white/30">
                  Reminder via {order.reminder_channel}
                </p>
              )}
            </section>

            {/* Items */}
            <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.03]">
              <h2 className="border-b border-white/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white/40">
                Items
              </h2>
              <table className="w-full text-sm">
                <tbody>
                  {order.items.map(item => (
                    <tr key={item.id} className="border-b border-white/5 last:border-0">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-white">{item.name_snapshot}</div>
                        <div className="text-xs text-white/40">{item.label_snapshot}</div>
                      </td>
                      <td className="px-5 py-3 text-center text-xs text-white/40">&times;{item.quantity}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-white">
                        {formatPesewas(item.line_total_pesewas)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="space-y-1.5 border-t border-white/10 px-5 py-3 text-sm">
                <div className="flex justify-between text-white/50">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatPesewas(order.subtotal_pesewas)}</span>
                </div>
                <div className="flex justify-between text-white/50">
                  <span>Delivery</span>
                  <span className="tabular-nums">{formatPesewas(order.delivery_fee_pesewas)}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-1.5 font-bold text-white">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPesewas(order.total_pesewas)}</span>
                </div>
              </div>
            </section>
          </div>

          {/* Right: actions */}
          <div className="space-y-4">

            {/* Status update */}
            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/40">Update Status</h2>
              {nextOpts.length > 0 ? (
                <div className="space-y-3">
                  <select
                    value={nextStatus}
                    onChange={e => setNextStatus(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0a2e30] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00b096]/50"
                  >
                    <option value="">Select next status…</option>
                    {nextOpts.map(s => (
                      <option key={s} value={s}>
                        {STATUS_STYLES[s]?.label ?? s}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleStatusChange}
                    disabled={!nextStatus || saving}
                    className="w-full rounded-xl py-2.5 text-sm font-bold text-white transition disabled:opacity-50"
                    style={{ backgroundColor: "#00b096" }}
                  >
                    {saving ? "Saving…" : "Update Status"}
                  </button>
                  <p className="text-xs text-white/30">
                    Emails are sent on packed, out for delivery, and delivered.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-white/40">No further transitions available.</p>
              )}
            </section>

            {/* Batch assignment */}
            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/40">Delivery Batch</h2>
              {order.batch && (
                <div className="mb-3 text-sm">
                  <div className="font-semibold text-white">
                    {new Date(order.batch.delivery_date + "T00:00:00Z").toLocaleDateString("en-GH", {
                      weekday: "long", day: "numeric", month: "short",
                    })}
                  </div>
                  <div className="mt-0.5 text-xs capitalize text-white/40">
                    {order.batch.slot} &middot; {order.batch.status}
                  </div>
                </div>
              )}
              <select
                value={selectedBatch}
                onChange={e => setSelectedBatch(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0a2e30] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00b096]/50"
              >
                <option value="">Unassigned</option>
                {assignable.map(b => (
                  <option key={b.id} value={b.id}>
                    {new Date(b.delivery_date + "T00:00:00Z").toLocaleDateString("en-GH", {
                      weekday: "short", day: "numeric", month: "short",
                    })}{" "}
                    &middot; {b.slot} &middot; {b.status}
                  </option>
                ))}
              </select>
              <button
                onClick={handleBatchAssign}
                disabled={savingBatch}
                className="mt-3 w-full rounded-xl border border-white/10 py-2.5 text-sm font-semibold text-white/60 transition hover:bg-white/5 hover:text-white/80 disabled:opacity-50"
              >
                {savingBatch ? "Saving…" : "Save Assignment"}
              </button>
            </section>

          </div>
        </div>
      </main>
    </>
  );
}
