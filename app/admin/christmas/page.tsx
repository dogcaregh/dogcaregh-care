"use client";

export const dynamic = "force-dynamic";

import { useEffect, useRef, useState } from "react";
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
  const adminIds = new Set(data.users.filter((u: RUser) => u.role === "admin").map(u => u.id));
  const providerUserIds = new Set(data.providers.map((p: RProvider) => p.user_id));

  const totalGMV = done.reduce((s, b) => s + (+(b.gross_amount ?? 0)), 0);
  const totalCommission = done.reduce((s, b) => s + (+(b.commission_amount ?? 0)), 0);

  // Best provider — only verified providers, exclude admin users
  const verifiedProviderIds = new Set(
    data.providers
      .filter((p: RProvider) => p.verified === true && !adminIds.has(p.user_id))
      .map((p: RProvider) => p.id)
  );
  const provMap: Record<string, number> = {};
  done.forEach(b => {
    if (!b.provider_id || !verifiedProviderIds.has(b.provider_id)) return;
    provMap[b.provider_id] = (provMap[b.provider_id] ?? 0) + 1;
  });
  const [bestProvId, bestProvCount] = (Object.entries(provMap).sort((a, b) => b[1] - a[1])[0] ?? ["", 0]) as [string, number];
  const bestProvRecord = data.providers.find((p: RProvider) => p.id === bestProvId);
  const bestProvUser = data.users.find((u: RUser) => u.id === bestProvRecord?.user_id);

  // Best client — exclude admins and providers (who may book test jobs)
  const clientMap: Record<string, number> = {};
  done.forEach(b => {
    if (adminIds.has(b.owner_id) || providerUserIds.has(b.owner_id)) return;
    clientMap[b.owner_id] = (clientMap[b.owner_id] ?? 0) + 1;
  });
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

// ── Card definitions ───────────────────────────────────────────────────────

const CARDS = [
  {
    id: "bookings",
    icon: "🎄",
    label: "Bookings Completed",
    accent: "#00b096",
    bg: "linear-gradient(145deg, #061a1c 0%, #0d3326 60%, #071c1e 100%)",
    getValue: (s: Stats) => s.totalBookings.toLocaleString("en-GH"),
    getSub: () => "Every booking was a wag, a walk, and a memory made. Merry Christmas! 🎄",
    isName: false,
  },
  {
    id: "commission",
    icon: "🏆",
    label: "Platform Revenue",
    accent: "#d4af37",
    bg: "linear-gradient(145deg, #130e00 0%, #2a1f00 60%, #1a1200 100%)",
    getValue: (s: Stats) => fmtGHS(s.totalCommission),
    getSub: () => "Proof that doing good and doing well go paw in paw. Happy New Year! ✨",
    isName: false,
  },
  {
    id: "gmv",
    icon: "💰",
    label: "Total Booking Value",
    accent: "#34d399",
    bg: "linear-gradient(145deg, #061a14 0%, #0a2e1e 60%, #071c1e 100%)",
    getValue: (s: Stats) => fmtGHS(s.totalGMV),
    getSub: () => "The trust Ghana's dog owners placed in us this year. Season's greetings! 🌟",
    isName: false,
  },
  {
    id: "provider",
    icon: "⭐",
    label: "Top Provider",
    accent: "#fbbf24",
    bg: "linear-gradient(145deg, #130c00 0%, #251800 60%, #1a1000 100%)",
    getValue: (s: Stats) => s.bestProviderName,
    getSub: (s: Stats) => `${s.bestProviderCount} bookings — our MVP this year. Thank you for going above and beyond! 🎅`,
    isName: true,
  },
  {
    id: "client",
    icon: "👑",
    label: "Most Loyal Client",
    accent: "#a78bfa",
    bg: "linear-gradient(145deg, #0a0718 0%, #160e28 60%, #0e0a1e 100%)",
    getValue: (s: Stats) => s.bestClientName,
    getSub: (s: Stats) => `${s.bestClientCount} bookings — your loyalty made our year. Wishing you a wonderful Christmas! 🎁`,
    isName: true,
  },
  {
    id: "dogs",
    icon: "🐾",
    label: "Dogs Cared For",
    accent: "#fb923c",
    bg: "linear-gradient(145deg, #160800 0%, #2a1200 60%, #1a0a00 100%)",
    getValue: (s: Stats) => s.uniqueDogs.toLocaleString("en-GH"),
    getSub: () => "Every paw print left a mark on our hearts. Here's to more in 2027! 🎉",
    isName: false,
  },
];

// ── Card component ─────────────────────────────────────────────────────────

function StatCard({ card, stats }: { card: typeof CARDS[0]; stats: Stats }) {
  const value = card.getValue(stats);
  const sub = card.getSub(stats);
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  async function downloadImage() {
    if (!cardRef.current) return;
    setDownloading(true);
    const html2canvas = (await import("html2canvas")).default;
    const canvas = await html2canvas(cardRef.current, {
      scale: 3,
      useCORS: true,
      backgroundColor: null,
      logging: false,
    });
    const link = document.createElement("a");
    link.download = `dogcaregh-2026-${card.id}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    setDownloading(false);
  }

  return (
    <div className="group relative">
      {/* Download button — shown on hover */}
      <button
        onClick={downloadImage}
        disabled={downloading}
        className="no-print absolute -top-3 -right-3 z-20 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-lg opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-60"
        style={{ backgroundColor: card.accent }}
      >
        {downloading ? "…" : "⬇ Save"}
      </button>

    <div
      ref={cardRef}
      className="relative overflow-hidden rounded-3xl flex flex-col print-card"
      style={{
        background: card.bg,
        boxShadow: `0 0 0 1px rgba(255,255,255,0.08), 0 8px 32px rgba(0,0,0,0.6), 0 0 60px ${card.accent}18`,
        minHeight: 460,
      }}
    >
      {/* Top accent bar */}
      <div style={{ height: 5, background: `linear-gradient(90deg, ${card.accent}, ${card.accent}88)`, flexShrink: 0 }} />

      {/* Dot grid texture */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, ${card.accent}20 1.5px, transparent 1.5px)`,
          backgroundSize: "26px 26px",
        }}
      />

      {/* Centre radial glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "30%", left: "50%", transform: "translateX(-50%)",
          width: "120%", height: "55%",
          background: `radial-gradient(ellipse, ${card.accent}20 0%, transparent 70%)`,
        }}
      />

      {/* Giant watermark icon */}
      <div
        className="absolute pointer-events-none select-none"
        style={{
          bottom: "10%", right: "-4%",
          fontSize: 200,
          lineHeight: 1,
          opacity: 0.07,
          transform: "rotate(-8deg)",
          userSelect: "none",
        }}
      >
        {card.icon}
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col flex-1 p-8 gap-6">

        {/* Label row */}
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-2xl shrink-0"
            style={{ background: `${card.accent}18`, border: `1px solid ${card.accent}30` }}
          >
            {card.icon}
          </span>
          <p
            className="font-black uppercase"
            style={{ color: card.accent, fontSize: 11, letterSpacing: "0.2em", lineHeight: 1.3 }}
          >
            {card.label}
          </p>
        </div>

        {/* Big value */}
        <div className="flex-1 flex flex-col justify-center">
          <p
            className="font-black leading-none"
            style={{
              color: "white",
              fontSize: card.isName ? "clamp(38px, 7vw, 58px)" : "clamp(44px, 8vw, 72px)",
              textShadow: `0 0 60px ${card.accent}60`,
              wordBreak: "break-word",
            }}
          >
            {value}
          </p>
          <p
            className="mt-3 font-medium"
            style={{ color: "rgba(255,255,255,0.45)", fontSize: 14 }}
          >
            {sub}
          </p>
        </div>

        {/* Logo bar */}
        <div
          className="flex items-center justify-between pt-4"
          style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/weblogo.png"
            alt="DogCareGH"
            style={{ height: 30, width: "auto", filter: "brightness(0) invert(1)", opacity: 0.9 }}
          />
          <div className="flex items-center gap-2">
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: card.accent }} />
            <span
              className="font-bold"
              style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, letterSpacing: "0.12em" }}
            >
              2026
            </span>
          </div>
        </div>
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
          .print-card { break-inside: avoid; page-break-inside: avoid; min-height: 420px !important; }
          .print-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
        }
      `}</style>

      <div className="no-print"><AdminNav /></div>

      <main className="mx-auto max-w-4xl px-4 py-10 md:px-10">
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="mb-3 text-3xl tracking-wide">🎄 ❄️ 🎅</p>
          <h1 className="text-4xl font-black text-white md:text-5xl tracking-tight">
            DogCareGH <span style={{ color: "#d4af37" }}>2026</span>
          </h1>
          <p className="mt-1 text-lg font-semibold" style={{ color: "rgba(255,255,255,0.4)" }}>
            Year in Review
          </p>
          <p className="mt-2 text-sm" style={{ color: "rgba(255,255,255,0.3)" }}>
            Thank you for an incredible year of dog care in Ghana 🐾
          </p>
          <div className="no-print mt-6 flex justify-center">
            <button
              onClick={() => window.print()}
              className="rounded-xl px-6 py-3 text-sm font-bold text-white transition hover:opacity-80"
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
          <div className="print-grid grid grid-cols-1 gap-5 sm:grid-cols-2">
            {CARDS.map(card => (
              <StatCard key={card.id} card={card} stats={stats} />
            ))}
          </div>
        )}

        {stats && (
          <p className="no-print mt-8 text-center text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>
            All-time figures · generated {new Date().toLocaleDateString("en-GH", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        )}
      </main>
    </>
  );
}
