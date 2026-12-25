"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";
import type { ReportData, RBooking, RUser, RProvider } from "@/lib/report-html";

// ── Helpers ────────────────────────────────────────────────────────────────

function fmtGHS(n: number) {
  return "GH₵ " + n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function firstName(name: string | null) {
  if (!name) return "—";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0];
  return parts[0] + " " + parts[parts.length - 1][0] + ".";
}

// ── Stats ──────────────────────────────────────────────────────────────────

type Stats = {
  totalBookings: number;
  totalGMV: number;
  totalCommission: number;
  bestProviderName: string;
  bestProviderCount: number;
  bestClientName: string;
  bestClientCount: number;
  uniqueDogs: number;
  avgRating: number;
  totalActiveClients: number;
  totalActiveProviders: number;
};

function computeStats(data: ReportData): Stats {
  const done = data.bookings.filter((b: RBooking) => b.status === "closed");

  const totalGMV = done.reduce((s, b) => s + (+(b.gross_amount ?? 0)), 0);
  const totalCommission = done.reduce((s, b) => s + (+(b.commission_amount ?? 0)), 0);

  const provMap: Record<string, number> = {};
  done.forEach(b => { if (b.provider_id) provMap[b.provider_id] = (provMap[b.provider_id] ?? 0) + 1; });
  const [bestProvId, bestProvCount] = (Object.entries(provMap).sort((a, b) => b[1] - a[1])[0] ?? ["", 0]) as [string, number];
  const bestProvRecord = data.providers.find((p: RProvider) => p.id === bestProvId);
  const bestProvUser = data.users.find((u: RUser) => u.id === bestProvRecord?.user_id);

  const clientMap: Record<string, number> = {};
  done.forEach(b => { clientMap[b.owner_id] = (clientMap[b.owner_id] ?? 0) + 1; });
  const [bestClientId, bestClientCount] = (Object.entries(clientMap).sort((a, b) => b[1] - a[1])[0] ?? ["", 0]) as [string, number];
  const bestClientUser = data.users.find((u: RUser) => u.id === bestClientId);

  const uniqueDogs = new Set(done.map(b => b.dog_id).filter(Boolean)).size;
  const ratings = data.reviews.map(r => r.rating).filter((r): r is number => r != null);
  const avgRating = ratings.length ? ratings.reduce((s, r) => s + r, 0) / ratings.length : 0;

  return {
    totalBookings: done.length,
    totalGMV,
    totalCommission,
    bestProviderName: firstName(bestProvUser?.name ?? null),
    bestProviderCount: bestProvCount,
    bestClientName: firstName(bestClientUser?.name ?? null),
    bestClientCount: bestClientCount,
    uniqueDogs,
    avgRating,
    totalActiveClients: new Set(done.map(b => b.owner_id)).size,
    totalActiveProviders: new Set(done.map(b => b.provider_id).filter(Boolean)).size,
  };
}

// ── Card component ─────────────────────────────────────────────────────────

const CARDS = [
  {
    id: "bookings",
    icon: "🎄",
    label: "Bookings Completed",
    accent: "#00b096",
    bg: "linear-gradient(135deg, #071c1e 0%, #0d2f24 100%)",
    getValue: (s: Stats) => s.totalBookings.toLocaleString("en-GH"),
    getSub: (s: Stats) => `Across ${s.totalActiveClients} clients & ${s.totalActiveProviders} providers`,
  },
  {
    id: "commission",
    icon: "🏆",
    label: "Platform Revenue",
    accent: "#d4af37",
    bg: "linear-gradient(135deg, #1a1200 0%, #2a1e00 100%)",
    getValue: (s: Stats) => fmtGHS(s.totalCommission),
    getSub: () => "25% commission earned",
  },
  {
    id: "gmv",
    icon: "💰",
    label: "Total Booking Value",
    accent: "#34d399",
    bg: "linear-gradient(135deg, #071c1e 0%, #0a2a1a 100%)",
    getValue: (s: Stats) => fmtGHS(s.totalGMV),
    getSub: () => "Gross merchandise value",
  },
  {
    id: "provider",
    icon: "⭐",
    label: "Top Provider",
    accent: "#fbbf24",
    bg: "linear-gradient(135deg, #1a1000 0%, #251800 100%)",
    getValue: (s: Stats) => s.bestProviderName,
    getSub: (s: Stats) => `${s.bestProviderCount} completed bookings`,
  },
  {
    id: "client",
    icon: "👑",
    label: "Most Loyal Client",
    accent: "#a78bfa",
    bg: "linear-gradient(135deg, #0e0a1e 0%, #180f2a 100%)",
    getValue: (s: Stats) => s.bestClientName,
    getSub: (s: Stats) => `${s.bestClientCount} bookings this year`,
  },
  {
    id: "dogs",
    icon: "🐾",
    label: "Dogs Cared For",
    accent: "#fb923c",
    bg: "linear-gradient(135deg, #1a0a00 0%, #251200 100%)",
    getValue: (s: Stats) => s.uniqueDogs.toLocaleString("en-GH"),
    getSub: (s: Stats) => `Avg ${s.avgRating > 0 ? s.avgRating.toFixed(1) + " ★ rating" : "no ratings yet"}`,
  },
];

function StatCard({
  card,
  stats,
  large,
}: {
  card: typeof CARDS[0];
  stats: Stats;
  large?: boolean;
}) {
  const value = card.getValue(stats);
  const sub = card.getSub(stats);
  const isTextValue = isNaN(Number(value.replace(/[,\s]/g, "")));

  return (
    <div
      className="relative overflow-hidden rounded-3xl flex flex-col items-center justify-between p-7 print-card"
      style={{
        background: card.bg,
        border: "1px solid rgba(255,255,255,0.08)",
        aspectRatio: "1 / 1",
        minHeight: large ? 380 : 280,
      }}
    >
      {/* Corner sparkles */}
      <span className="absolute left-4 top-4 text-xs opacity-30" style={{ color: card.accent }}>✦ ✦</span>
      <span className="absolute right-4 bottom-4 text-xs opacity-30" style={{ color: card.accent }}>✦ ✦</span>

      {/* Subtle glow circle */}
      <div
        className="absolute inset-0 rounded-3xl opacity-10 pointer-events-none"
        style={{ background: `radial-gradient(circle at 50% 30%, ${card.accent}, transparent 65%)` }}
      />

      {/* Top: icon */}
      <div className="relative z-10 flex flex-col items-center gap-1 w-full">
        <span style={{ fontSize: large ? 48 : 36 }}>{card.icon}</span>
        <p
          className="text-center font-bold uppercase tracking-widest"
          style={{ color: card.accent, fontSize: large ? 11 : 9, letterSpacing: "0.15em" }}
        >
          {card.label}
        </p>
      </div>

      {/* Middle: big value */}
      <div className="relative z-10 flex-1 flex items-center justify-center w-full px-2">
        <p
          className="text-center font-extrabold leading-none break-words w-full"
          style={{
            color: "white",
            fontSize: isTextValue
              ? (large ? "clamp(24px,6vw,42px)" : "clamp(20px,5vw,32px)")
              : (large ? "clamp(28px,7vw,52px)" : "clamp(22px,5vw,38px)"),
          }}
        >
          {value}
        </p>
      </div>

      {/* Bottom: sub + logo */}
      <div className="relative z-10 flex flex-col items-center gap-2 w-full">
        <p className="text-center text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
          {sub}
        </p>
        <div className="flex items-center gap-2 mt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/weblogo.png" alt="DogCareGH" style={{ height: large ? 22 : 18, width: "auto", filter: "brightness(0) invert(1)", opacity: 0.85 }} />
          <span className="font-semibold" style={{ color: "rgba(255,255,255,0.35)", fontSize: 9, letterSpacing: "0.12em" }}>
            2026
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function ChristmasPage() {
  useAdminGuard();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/report")
      .then(r => r.ok ? r.json() : r.json().then((e: { error: string }) => Promise.reject(e.error)))
      .then((data: ReportData) => { setStats(computeStats(data)); setLoading(false); })
      .catch((e: unknown) => { setError(String(e)); setLoading(false); });
  }, []);

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, .admin-shell { background: #071c1e !important; }
          .print-card { break-inside: avoid; page-break-inside: avoid; }
          .print-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
        }
      `}</style>

      <div className="no-print"><AdminNav /></div>

      <main className="mx-auto max-w-5xl px-4 py-10 md:px-12">
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="mb-2 text-2xl">🎄 ❄️ 🎅</p>
          <h1 className="text-3xl font-extrabold text-white md:text-4xl">
            DogCareGH <span style={{ color: "#d4af37" }}>2026</span> Year in Review
          </h1>
          <p className="mt-2 text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
            Thank you for an incredible year of dog care in Ghana 🐾
          </p>

          <div className="no-print mt-5 flex justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-80"
              style={{ backgroundColor: "#00b096" }}
            >
              🖨 Print / Save cards
            </button>
          </div>
        </div>

        {loading && (
          <div className="py-20 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#00b096] border-t-transparent" />
            <p className="mt-3 text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>Tallying the year…</p>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-900/30 p-4 text-center text-sm text-red-400">{error}</div>
        )}

        {stats && (
          <div className="print-grid grid grid-cols-2 gap-5 sm:grid-cols-3">
            {CARDS.map(card => (
              <StatCard key={card.id} card={card} stats={stats} />
            ))}
          </div>
        )}

        {/* Footer */}
        {stats && (
          <p className="no-print mt-8 text-center text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>
            All-time figures · generated {new Date().toLocaleDateString("en-GH", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        )}
      </main>
    </>
  );
}
