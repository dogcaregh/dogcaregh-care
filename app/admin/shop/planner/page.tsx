"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdminGuard } from "@/lib/use-admin-guard";

interface Breed {
  id: string;
  name: string;
  size_class: string;
  adult_weight_min_kg: number;
  adult_weight_max_kg: number;
  is_mixed: boolean;
}
interface FeedRule { id: string; age_min_months: number; age_max_months: number | null; feeds_per_day: number; }
interface Settings { activity_factors: Record<string, number>; wet_mix_ratio: number; }

const SIZE_ORDER = ["toy", "small", "medium", "large", "giant"];

const ACTIVITY_LABELS: Record<string, string> = {
  puppy_0_3:   "Puppy 0–3 mo",
  puppy_3_6:   "Puppy 3–6 mo",
  puppy_6_12:  "Puppy 6–12 mo",
  adult:       "Adult",
  senior:      "Senior (7+ yr)",
};

export default function AdminPlannerPage() {
  useAdminGuard();

  const [breeds,   setBreeds]   = useState<Breed[]>([]);
  const [rules,    setRules]    = useState<FeedRule[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    fetch("/api/shop/admin/planner-data")
      .then(r => r.json())
      .then(data => {
        setBreeds(data.breeds ?? []);
        setRules(data.feedsPerDay ?? []);
        setSettings(data.settings ?? null);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-sm text-gray-400">Loading…</div>
      </div>
    );
  }

  const breedsBySize = SIZE_ORDER.map(sc => ({
    size: sc,
    breeds: breeds.filter(b => b.size_class === sc),
  }));

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 md:px-12">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="mb-1 text-xs text-gray-400">
            <Link href="/admin/shop" className="hover:underline">Shop</Link> › Planner
          </p>
          <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>Diet Planner Data</h1>
          <p className="mt-1 text-sm text-gray-500">Breeds, feeding rules, and activity factors used by the planner calculator.</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Activity factors */}
        <div className="lg:col-span-1 space-y-4">
          <section className="rounded-2xl border border-gray-100 bg-white p-5">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-400">Activity Factors (MER multipliers)</h2>
            {settings ? (
              <table className="w-full text-sm">
                <tbody>
                  {Object.entries(settings.activity_factors).map(([key, val]) => (
                    <tr key={key} className="border-b border-gray-50 last:border-0">
                      <td className="py-2 font-medium" style={{ color: "#0a2e30" }}>{ACTIVITY_LABELS[key] ?? key}</td>
                      <td className="py-2 text-right font-bold tabular-nums" style={{ color: "#00b096" }}>{Number(val).toFixed(1)}×</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-gray-400">Delivery settings not found — run seed SQL.</p>
            )}
            <p className="mt-3 text-xs text-gray-400">
              Formula: RER = 70 × (weight_kg ^ 0.75) · MER = RER × factor
            </p>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-5">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-400">Config</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Wet food mix ratio</span>
                <span className="font-bold" style={{ color: "#0a2e30" }}>
                  {settings ? `${Math.round((settings.wet_mix_ratio ?? 0.3) * 100)}%` : "—"}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-5">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-400">Meals Per Day Rules</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                  <th className="pb-2">Age range</th>
                  <th className="pb-2 text-right">Meals/day</th>
                </tr>
              </thead>
              <tbody>
                {rules.map(r => (
                  <tr key={r.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-2 text-gray-600">
                      {r.age_min_months}–{r.age_max_months ?? "∞"} mo
                    </td>
                    <td className="py-2 text-right font-bold" style={{ color: "#0a2e30" }}>{r.feeds_per_day}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        {/* Breeds */}
        <section className="lg:col-span-2 rounded-2xl border border-gray-100 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">
              Breeds ({breeds.length})
            </h2>
          </div>
          {breedsBySize.map(({ size, breeds: sizeBreeds }) => (
            sizeBreeds.length === 0 ? null : (
              <div key={size} className="mb-5 last:mb-0">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider capitalize" style={{ color: "#00b096" }}>
                  {size}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody>
                      {sizeBreeds.map(b => (
                        <tr key={b.id} className="border-b border-gray-50 last:border-0">
                          <td className="py-2 font-medium" style={{ color: "#0a2e30" }}>
                            {b.name}
                            {b.is_mixed && (
                              <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-400 uppercase">mixed</span>
                            )}
                          </td>
                          <td className="py-2 text-right text-xs text-gray-400 tabular-nums">
                            {b.adult_weight_min_kg}–{b.adult_weight_max_kg} kg
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          ))}
          {breeds.length === 0 && (
            <p className="text-sm text-gray-400">No breeds found — run the seed SQL to populate.</p>
          )}
        </section>
      </div>

      <div className="mt-6 rounded-xl border border-amber-100 bg-amber-50 px-5 py-4 text-sm text-amber-700">
        <strong>To add or edit breeds, allergens, growth curves, or activity factors</strong> — update the seed SQL and re-run, or modify via the Supabase dashboard directly.
        Activity factors and wet mix ratio are stored in <code className="rounded bg-amber-100 px-1">shop_delivery_settings</code>.
      </div>
    </main>
  );
}
