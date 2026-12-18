"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";

const BATCH_STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  open:             { label: "Open",            color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  closed:           { label: "Closed",          color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  purchasing:       { label: "Purchasing",      color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "Out for Delivery",color: "#f59e0b", bg: "rgba(245,158,11,.12)"  },
  done:             { label: "Done",            color: "#6b7280", bg: "rgba(107,114,128,.12)" },
};

const NEXT_BATCH_STATUSES: Record<string, string[]> = {
  open:             ["closed"],
  closed:           ["open", "purchasing"],
  purchasing:       ["out_for_delivery"],
  out_for_delivery: ["done"],
  done:             [],
};

interface BatchRow {
  id: string;
  delivery_date: string;
  slot: string;
  cutoff_at: string;
  status: string;
  order_count: number;
}

export default function AdminBatchesPage() {
  useAdminGuard();

  const [batches,     setBatches]     = useState<BatchRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [showCreate,  setShowCreate]  = useState(false);
  const [createDate,  setCreateDate]  = useState("");
  const [createSlot,  setCreateSlot]  = useState("wednesday");
  const [creating,    setCreating]    = useState(false);
  const [createError, setCreateError] = useState("");
  const [transitioning, setTransitioning] = useState<string | null>(null);

  function fetchBatches() {
    setLoading(true);
    fetch("/api/shop/admin/batches")
      .then(r => r.json())
      .then(data => { setBatches(data.batches ?? []); setLoading(false); });
  }

  useEffect(() => { fetchBatches(); }, []);

  async function handleStatusChange(batchId: string, newStatus: string) {
    setTransitioning(batchId + newStatus);
    await fetch(`/api/shop/admin/batches/${batchId}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ status: newStatus }),
    });
    setTransitioning(null);
    fetchBatches();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError("");
    const res  = await fetch("/api/shop/admin/batches", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ delivery_date: createDate, slot: createSlot }),
    });
    const data = await res.json();
    if (res.ok) {
      setShowCreate(false);
      setCreateDate("");
      fetchBatches();
    } else {
      setCreateError(data.error ?? "Failed to create batch.");
    }
    setCreating(false);
  }

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Delivery Batches</h1>
            <p className="mt-0.5 text-sm text-white/40">
              <Link href="/admin/shop" className="hover:text-white/70">Shop</Link> › Batches
            </p>
          </div>
          <button
            onClick={() => setShowCreate(s => !s)}
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: "#00b096" }}
          >
            + New batch
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="mb-5 rounded-2xl border border-white/10 bg-white/[.03] p-5"
          >
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/50">Create batch</h2>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/40">Delivery date</label>
                <input
                  type="date"
                  required
                  value={createDate}
                  onChange={e => setCreateDate(e.target.value)}
                  className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none focus:border-[#00b096]/50 [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/40">Slot</label>
                <select
                  value={createSlot}
                  onChange={e => setCreateSlot(e.target.value)}
                  className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm text-white outline-none focus:border-[#00b096]/50"
                >
                  <option value="wednesday">Wednesday</option>
                  <option value="sunday">Sunday</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl px-5 py-2.5 text-sm font-bold text-white transition disabled:opacity-50"
                  style={{ backgroundColor: "#00b096" }}
                >
                  {creating ? "Creating…" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-white/50 transition hover:bg-white/5 hover:text-white/80"
                >
                  Cancel
                </button>
              </div>
            </div>
            {createError && <p className="mt-3 text-sm text-red-400">{createError}</p>}
          </form>
        )}

        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs text-white/40">
                <th className="px-4 py-3 font-semibold">Delivery date</th>
                <th className="px-4 py-3 font-semibold">Slot</th>
                <th className="hidden px-4 py-3 font-semibold md:table-cell">Cutoff</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Orders</th>
                <th className="px-4 py-3 font-semibold">Advance to</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-sm text-white/30">Loading…</td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-sm text-white/30">
                    No batches yet. The cutoff cron creates them automatically.
                  </td>
                </tr>
              ) : (
                batches.map(b => {
                  const bs       = BATCH_STATUS_STYLES[b.status] ?? { label: b.status, color: "rgba(255,255,255,.5)", bg: "rgba(255,255,255,.06)" };
                  const nextOpts = NEXT_BATCH_STATUSES[b.status] ?? [];
                  return (
                    <tr key={b.id} className="border-b border-white/5 last:border-0 transition hover:bg-white/[.02]">
                      <td className="px-4 py-3 font-semibold text-white">
                        {new Date(b.delivery_date + "T00:00:00Z").toLocaleDateString("en-GH", {
                          weekday: "long", day: "numeric", month: "short",
                        })}
                      </td>
                      <td className="px-4 py-3 capitalize text-white/60">{b.slot}</td>
                      <td className="hidden px-4 py-3 text-xs text-white/40 md:table-cell">
                        {new Date(b.cutoff_at).toLocaleString("en-GH", {
                          day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                          style={{ color: bs.color, backgroundColor: bs.bg }}
                        >
                          {bs.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {b.order_count > 0 ? (
                          <Link
                            href={`/admin/shop/batches/${b.id}`}
                            className="font-semibold transition hover:opacity-80"
                            style={{ color: "#00b096" }}
                          >
                            {b.order_count}
                          </Link>
                        ) : (
                          <span className="text-white/30">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {nextOpts.map(s => {
                            const nbs = BATCH_STATUS_STYLES[s];
                            const key = b.id + s;
                            return (
                              <button
                                key={s}
                                onClick={() => handleStatusChange(b.id, s)}
                                disabled={transitioning === key}
                                className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition hover:opacity-70 disabled:opacity-40"
                                style={{
                                  borderColor: nbs?.color ?? "rgba(255,255,255,.2)",
                                  color:       nbs?.color ?? "rgba(255,255,255,.5)",
                                }}
                              >
                                {transitioning === key ? "…" : `→ ${nbs?.label ?? s}`}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/shop/batches/${b.id}`}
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
        </div>

        <p className="mt-4 text-xs text-white/30">
          Batches are auto-created and closed by{" "}
          <code className="rounded bg-white/10 px-1 py-0.5 text-white/50">/api/shop/cron/cutoff</code>
          {" "}(runs every 6 hours on Vercel cron).
        </p>
      </main>
    </>
  );
}
