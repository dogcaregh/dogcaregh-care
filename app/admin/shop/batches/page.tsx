"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";

const BATCH_STATUS_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  open:             { label: "Open",           color: "#10b981", bg: "rgba(16,185,129,.12)"  },
  closed:           { label: "Closed",         color: "#d97706", bg: "rgba(217,119,6,.12)"   },
  purchasing:       { label: "Purchasing",     color: "#8b5cf6", bg: "rgba(139,92,246,.12)"  },
  out_for_delivery: { label: "Out for Delivery",color: "#f59e0b", bg: "rgba(245,158,11,.12)" },
  done:             { label: "Done",           color: "#6b7280", bg: "rgba(107,114,128,.12)" },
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

  function fetchBatches() {
    setLoading(true);
    fetch("/api/shop/admin/batches")
      .then(r => r.json())
      .then(data => { setBatches(data.batches ?? []); setLoading(false); });
  }

  useEffect(() => { fetchBatches(); }, []);

  async function handleStatusChange(batchId: string, newStatus: string) {
    await fetch(`/api/shop/admin/batches/${batchId}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ status: newStatus }),
    });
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
          <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>Delivery Batches</h1>
          <button
            onClick={() => setShowCreate(s => !s)}
            className="rounded-xl px-4 py-2 text-sm font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: "#00b096" }}
          >
            + New Batch
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="mb-6 rounded-2xl border border-gray-100 bg-white p-5"
          >
            <h2 className="mb-4 text-sm font-bold" style={{ color: "#0a2e30" }}>Create Batch</h2>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-400">Delivery Date</label>
                <input
                  type="date"
                  required
                  value={createDate}
                  onChange={e => setCreateDate(e.target.value)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-teal-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-400">Slot</label>
                <select
                  value={createSlot}
                  onChange={e => setCreateSlot(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:border-teal-400"
                >
                  <option value="wednesday">Wednesday</option>
                  <option value="sunday">Sunday</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                  style={{ backgroundColor: "#0a2e30" }}
                >
                  {creating ? "Creating…" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-500 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
            {createError && <p className="mt-2 text-sm text-red-500">{createError}</p>}
          </form>
        )}

        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left">
                <th className="px-4 py-3 font-semibold text-gray-400">Delivery Date</th>
                <th className="px-4 py-3 font-semibold text-gray-400">Slot</th>
                <th className="hidden px-4 py-3 font-semibold text-gray-400 md:table-cell">Cutoff</th>
                <th className="px-4 py-3 font-semibold text-gray-400">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-400">Orders</th>
                <th className="px-4 py-3 font-semibold text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-sm text-gray-300">Loading…</td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-sm text-gray-300">
                    No batches yet. The cutoff cron creates them automatically every 6 hours.
                  </td>
                </tr>
              ) : (
                batches.map(b => {
                  const bs      = BATCH_STATUS_STYLES[b.status] ?? { label: b.status, color: "#555", bg: "rgba(0,0,0,.06)" };
                  const nextOpts = NEXT_BATCH_STATUSES[b.status] ?? [];
                  return (
                    <tr key={b.id} className="border-b border-gray-50 last:border-0">
                      <td className="px-4 py-3 font-semibold" style={{ color: "#0a2e30" }}>
                        {new Date(b.delivery_date + "T00:00:00Z").toLocaleDateString("en-GH", {
                          weekday: "long", day: "numeric", month: "short",
                        })}
                      </td>
                      <td className="px-4 py-3 capitalize text-gray-500">{b.slot}</td>
                      <td className="hidden px-4 py-3 text-xs text-gray-400 md:table-cell">
                        {new Date(b.cutoff_at).toLocaleString("en-GH", {
                          day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-full px-2 py-0.5 text-xs font-semibold"
                          style={{ color: bs.color, backgroundColor: bs.bg }}
                        >
                          {bs.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-500">
                        <Link
                          href={`/admin/shop/orders?status=`}
                          className="hover:underline"
                          style={{ color: b.order_count > 0 ? "#0a2e30" : undefined }}
                        >
                          {b.order_count}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {nextOpts.map(s => {
                            const nbs = BATCH_STATUS_STYLES[s];
                            return (
                              <button
                                key={s}
                                onClick={() => handleStatusChange(b.id, s)}
                                className="rounded-lg border px-2.5 py-1 text-xs font-semibold transition hover:opacity-70"
                                style={{
                                  borderColor: nbs?.color ?? "rgba(0,0,0,.12)",
                                  color:       nbs?.color ?? "#555",
                                }}
                              >
                                &rarr; {nbs?.label ?? s}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-gray-400">
          Batches auto-created and closed by{" "}
          <code className="rounded bg-gray-100 px-1 py-0.5">/api/shop/cron/cutoff</code>.
          Add{" "}
          <code className="rounded bg-gray-100 px-1 py-0.5">
            {`{"path":"/api/shop/cron/cutoff","schedule":"0 */6 * * *"}`}
          </code>{" "}
          to <code className="rounded bg-gray-100 px-1 py-0.5">vercel.json</code> crons.
        </p>
      </main>
    </>
  );
}
