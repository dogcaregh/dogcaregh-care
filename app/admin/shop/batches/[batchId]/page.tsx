"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import { formatPesewas } from "@/lib/shop/money";

const BATCH_STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  open:             { label: "Open",            color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  closed:           { label: "Closed",          color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  purchasing:       { label: "Purchasing",      color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "Out for Delivery",color: "#f59e0b", bg: "rgba(245,158,11,.12)"  },
  done:             { label: "Done",            color: "#6b7280", bg: "rgba(107,114,128,.12)" },
};

const ORDER_STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  pending_payment:  { label: "Pending",         color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  paid:             { label: "Paid",            color: "#3b82f6", bg: "rgba(59,130,246,.12)"  },
  packed:           { label: "Packed",          color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "Out for Delivery",color: "#f59e0b", bg: "rgba(245,158,11,.12)"  },
  delivered:        { label: "Delivered",       color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  cancelled:        { label: "Cancelled",       color: "#ef4444", bg: "rgba(239,68,68,.12)"   },
  refunded:         { label: "Refunded",        color: "#6b7280", bg: "rgba(107,114,128,.12)" },
};

const NEXT_BATCH_STATUSES: Record<string, string[]> = {
  open:             ["closed"],
  closed:           ["open", "purchasing"],
  purchasing:       ["out_for_delivery"],
  out_for_delivery: ["done"],
  done:             [],
};

interface BatchOrder {
  id: string;
  order_ref: string;
  customer_name: string;
  neighbourhood: string;
  status: string;
  total_pesewas: number;
}

interface BatchDetail {
  id: string;
  delivery_date: string;
  slot: string;
  cutoff_at: string;
  status: string;
  orders: BatchOrder[];
}

export default function BatchDetailPage({ params }: { params: { batchId: string } }) {
  useAdminGuard();

  const [batch,        setBatch]        = useState<BatchDetail | null>(null);
  const [loading,      setLoading]      = useState(true);
  const [transitioning, setTransitioning] = useState<string | null>(null);
  const [msg,          setMsg]          = useState("");
  const [msgKind,      setMsgKind]      = useState<"ok" | "err">("ok");

  function load() {
    setLoading(true);
    fetch(`/api/shop/admin/batches/${params.batchId}`)
      .then(r => r.json())
      .then(data => { setBatch(data); setLoading(false); });
  }

  useEffect(() => { load(); }, [params.batchId]);

  async function handleStatusChange(newStatus: string) {
    if (!batch) return;
    setTransitioning(newStatus);
    setMsg("");
    const res = await fetch(`/api/shop/admin/batches/${batch.id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setBatch(prev => prev ? { ...prev, status: data.status } : prev);
      setMsg(`Status updated to "${BATCH_STATUS_STYLES[newStatus]?.label ?? newStatus}".`);
      setMsgKind("ok");
    } else {
      setMsg(data.error ?? "Failed to update status.");
      setMsgKind("err");
    }
    setTransitioning(null);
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

  if (!batch) {
    return (
      <>
        <AdminNav />
        <main className="mx-auto max-w-4xl px-4 py-8 md:px-12">
          <p className="text-sm text-white/50">Batch not found.</p>
          <Link href="/admin/shop/batches" className="mt-2 inline-block text-sm" style={{ color: "#00b096" }}>
            ← Back to batches
          </Link>
        </main>
      </>
    );
  }

  const bs         = BATCH_STATUS_STYLES[batch.status] ?? { label: batch.status, color: "rgba(255,255,255,.5)", bg: "rgba(255,255,255,.06)" };
  const nextOpts   = NEXT_BATCH_STATUSES[batch.status] ?? [];
  const totalPesewas = batch.orders.reduce((sum, o) => sum + o.total_pesewas, 0);
  const deliveredCount = batch.orders.filter(o => o.status === "delivered").length;

  const dateLabel = new Date(batch.delivery_date + "T00:00:00Z").toLocaleDateString("en-GH", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const cutoffLabel = new Date(batch.cutoff_at).toLocaleString("en-GH", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  });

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
              <Link href="/admin/shop/batches" className="hover:text-white/70">Batches</Link>
              {" › "}{dateLabel}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-white capitalize">{batch.slot} · {dateLabel}</h1>
              <span
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{ color: bs.color, backgroundColor: bs.bg }}
              >
                {bs.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-white/40">Cutoff: {cutoffLabel}</p>
          </div>
          <Link
            href="/admin/shop/batches"
            className="shrink-0 rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-white/50 transition hover:bg-white/5 hover:text-white/80"
          >
            ← Back to batches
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

          {/* Orders table */}
          <div className="lg:col-span-2">
            <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[.03]">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-white/40">
                  Orders ({batch.orders.length})
                </h2>
                {batch.orders.length > 0 && (
                  <span className="text-xs text-white/40">
                    {deliveredCount}/{batch.orders.length} delivered
                  </span>
                )}
              </div>
              {batch.orders.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-white/30">No orders assigned to this batch.</div>
              ) : (
                <>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/5 text-left text-xs text-white/30">
                        <th className="px-5 py-2.5 font-semibold">Ref</th>
                        <th className="px-5 py-2.5 font-semibold">Customer</th>
                        <th className="hidden px-5 py-2.5 font-semibold md:table-cell">Area</th>
                        <th className="px-5 py-2.5 font-semibold">Status</th>
                        <th className="px-5 py-2.5 text-right font-semibold">Total</th>
                        <th className="px-5 py-2.5" />
                      </tr>
                    </thead>
                    <tbody>
                      {batch.orders.map(o => {
                        const os = ORDER_STATUS_STYLES[o.status] ?? { label: o.status, color: "rgba(255,255,255,.5)", bg: "rgba(255,255,255,.06)" };
                        return (
                          <tr key={o.id} className="border-b border-white/5 last:border-0 hover:bg-white/[.02]">
                            <td className="px-5 py-3 font-mono text-xs font-semibold text-white">{o.order_ref}</td>
                            <td className="px-5 py-3 font-semibold text-white">{o.customer_name}</td>
                            <td className="hidden px-5 py-3 text-white/50 md:table-cell">{o.neighbourhood}</td>
                            <td className="px-5 py-3">
                              <span
                                className="rounded-full px-2 py-0.5 text-xs font-semibold"
                                style={{ color: os.color, backgroundColor: os.bg }}
                              >
                                {os.label}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right tabular-nums text-white">
                              {formatPesewas(o.total_pesewas)}
                            </td>
                            <td className="px-5 py-3">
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
                      })}
                    </tbody>
                  </table>
                  <div className="flex justify-between border-t border-white/10 px-5 py-3 text-sm font-bold text-white">
                    <span>Batch total</span>
                    <span className="tabular-nums">{formatPesewas(totalPesewas)}</span>
                  </div>
                </>
              )}
            </section>
          </div>

          {/* Right: status transitions */}
          <div>
            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/40">Advance Status</h2>
              {nextOpts.length > 0 ? (
                <div className="space-y-2">
                  {nextOpts.map(s => {
                    const nbs = BATCH_STATUS_STYLES[s];
                    return (
                      <button
                        key={s}
                        onClick={() => handleStatusChange(s)}
                        disabled={transitioning === s}
                        className="w-full rounded-xl border py-2.5 text-sm font-semibold transition hover:opacity-80 disabled:opacity-40"
                        style={{
                          borderColor: nbs?.color ?? "rgba(255,255,255,.2)",
                          color:       nbs?.color ?? "rgba(255,255,255,.5)",
                        }}
                      >
                        {transitioning === s ? "Saving…" : `→ ${nbs?.label ?? s}`}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-white/40">No further transitions.</p>
              )}
            </section>
          </div>

        </div>
      </main>
    </>
  );
}
