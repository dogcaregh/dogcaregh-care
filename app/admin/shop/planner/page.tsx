"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";
import { AdminNav } from "@/components/admin-nav";

interface Breed {
  id: string;
  name: string;
  size_class: string;
  adult_weight_min_kg: number;
  adult_weight_max_kg: number;
  is_mixed: boolean;
}
interface FeedRule {
  id: string;
  age_min_months: number;
  age_max_months: number | null;
  feeds_per_day: number;
}
interface Settings {
  id: string;
  activity_factors: Record<string, number>;
  wet_mix_ratio: number;
}

const SIZE_ORDER = ["toy", "small", "medium", "large", "giant"];

const ACTIVITY_LABELS: Record<string, string> = {
  puppy_0_3:  "Puppy 0–3 mo",
  puppy_3_6:  "Puppy 3–6 mo",
  puppy_6_12: "Puppy 6–12 mo",
  adult:      "Adult",
  senior:     "Senior (7+ yr)",
};

export default function AdminPlannerPage() {
  useAdminGuard();

  const [breeds,   setBreeds]   = useState<Breed[]>([]);
  const [rules,    setRules]    = useState<FeedRule[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading,  setLoading]  = useState(true);

  // editable settings state
  const [activityFactors, setActivityFactors] = useState<Record<string, number>>({});
  const [wetMixPct,       setWetMixPct]       = useState(30);
  const [saving,    setSaving]    = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    fetch("/api/shop/admin/planner-data")
      .then(r => r.json())
      .then(data => {
        setBreeds(data.breeds ?? []);
        setRules(data.feedsPerDay ?? []);
        const s: Settings | null = data.settings ?? null;
        setSettings(s);
        if (s) {
          setActivityFactors({ ...s.activity_factors });
          setWetMixPct(Math.round((s.wet_mix_ratio ?? 0.3) * 100));
        }
        setLoading(false);
      });
  }, []);

  async function saveSettings() {
    if (!settings) return;
    setSaving(true);
    setSaveError("");
    const res = await fetch("/api/shop/admin/planner-data", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: settings.id,
        activity_factors: activityFactors,
        wet_mix_ratio: wetMixPct / 100,
      }),
    });
    if (!res.ok) {
      setSaveError((await res.json()).error ?? "Save failed");
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <>
        <AdminNav />
        <main className="mx-auto max-w-4xl px-4 py-10 md:px-12">
          <div className="py-20 text-center text-sm text-white/30">Loading…</div>
        </main>
      </>
    );
  }

  const breedsBySize = SIZE_ORDER.map(sc => ({
    size: sc,
    list: breeds.filter(b => b.size_class === sc),
  }));

  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-4xl px-4 py-10 md:px-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Diet Planner Data</h1>
          <p className="mt-0.5 text-sm text-white/40">
            <Link href="/admin/shop" className="hover:text-white/70">Shop</Link> › Planner
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">

          {/* Left: settings + rules */}
          <div className="space-y-5 lg:col-span-1">

            {/* Activity factors + wet mix — editable */}
            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
              <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-white/50">Activity Factors</h2>
              <p className="mb-4 text-xs text-white/30">MER = RER × factor · RER = 70 × (kg ^ 0.75)</p>

              {settings ? (
                <>
                  {Object.entries(activityFactors).map(([key, val]) => (
                    <div key={key} className="mb-2.5 flex items-center gap-2">
                      <label className="flex-1 text-sm text-white/70">{ACTIVITY_LABELS[key] ?? key}</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        className="w-20 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-right text-sm text-white outline-none focus:border-[#00b096]/50"
                        value={val}
                        onChange={e => setActivityFactors(prev => ({ ...prev, [key]: Number(e.target.value) }))}
                      />
                      <span className="w-3 text-xs text-white/30">×</span>
                    </div>
                  ))}

                  <div className="mb-4 mt-3 flex items-center gap-2 border-t border-white/5 pt-3">
                    <label className="flex-1 text-sm text-white/70">Wet food mix</label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      className="w-20 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-right text-sm text-white outline-none focus:border-[#00b096]/50"
                      value={wetMixPct}
                      onChange={e => setWetMixPct(Number(e.target.value))}
                    />
                    <span className="w-3 text-xs text-white/30">%</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      {saveError && <p className="text-xs text-red-400">{saveError}</p>}
                      {saved && <p className="text-xs" style={{ color: "#00b096" }}>Saved</p>}
                    </div>
                    <button
                      onClick={saveSettings}
                      disabled={saving}
                      className="rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-40"
                      style={{ backgroundColor: "#00b096" }}
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-white/30">Settings not found — run seed SQL.</p>
              )}
            </section>

            {/* Meals per day */}
            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/50">Meals Per Day</h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs text-white/30">
                    <th className="pb-2">Age</th>
                    <th className="pb-2 text-right">Meals/day</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map(r => (
                    <tr key={r.id} className="border-b border-white/5 last:border-0">
                      <td className="py-2 text-white/60">{r.age_min_months}–{r.age_max_months ?? "∞"} mo</td>
                      <td className="py-2 text-right font-bold text-white">{r.feeds_per_day}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-white/20">Edit via Supabase · shop_feeds_per_day_rules</p>
            </section>
          </div>

          {/* Breeds */}
          <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white/50">
                Breeds ({breeds.length})
              </h2>
              <span className="text-xs text-white/20">Edit via Supabase · shop_breeds</span>
            </div>

            {breeds.length === 0 ? (
              <p className="text-sm text-white/30">No breeds — run the AKC seed migration in Supabase SQL editor.</p>
            ) : (
              breedsBySize.map(({ size, list }) =>
                list.length === 0 ? null : (
                  <div key={size} className="mb-5 last:mb-0">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider capitalize" style={{ color: "#00b096" }}>
                      {size} · {list.length}
                    </p>
                    <table className="w-full text-sm">
                      <tbody>
                        {list.map(b => (
                          <tr key={b.id} className="border-b border-white/5 last:border-0">
                            <td className="py-1.5 font-medium text-white">
                              {b.name}
                              {b.is_mixed && (
                                <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-white/40">
                                  mixed
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 text-right text-xs tabular-nums text-white/30">
                              {b.adult_weight_min_kg}–{b.adult_weight_max_kg} kg
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )
            )}
          </section>
        </div>
      </main>
    </>
  );
}
