"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/lib/shop/cart-context";
import { formatPesewas } from "@/lib/shop/money";
import type { RecommendedBundleItem } from "@/types/shop";

type LifeStage = "puppy" | "adult" | "senior";

interface Breed   { id: string; name: string; size_class: string; adult_weight_min_kg: number; adult_weight_max_kg: number; is_mixed: boolean; }
interface Allergen { id: string; slug: string; label: string; }

interface PlanResult {
  planId: string;
  dogName: string;
  breedName: string;
  sizeClass: string;
  lifeStage: LifeStage;
  estWeightMinKg: number;
  estWeightMaxKg: number;
  feedsPerDay: number;
  dailyGrams: number;
  monthlyGrams: number;
  recommendedItems: RecommendedBundleItem[];
  bundlePricePesewas: number;
}

const SIZE_CLASSES = [
  { value: "toy",    label: "Toy breed (< 5 kg adult)" },
  { value: "small",  label: "Small breed (5–11 kg)" },
  { value: "medium", label: "Medium breed (11–25 kg)" },
  { value: "large",  label: "Large breed (25–45 kg)" },
  { value: "giant",  label: "Giant breed (45+ kg)" },
];

const LIFE_STAGE_LABELS: Record<LifeStage, string> = {
  puppy: "Puppy",
  adult: "Adult",
  senior: "Senior",
};

export default function PlannerPage() {
  const router = useRouter();
  const { add } = useCart();

  const [step,     setStep]     = useState(1);
  const [breeds,   setBreeds]   = useState<Breed[]>([]);
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [loading,  setLoading]  = useState(true);

  // Form state
  const [dogName,         setDogName]         = useState("");
  const [breedId,         setBreedId]         = useState("");
  const [sizeClassOverride, setSizeClassOverride] = useState("medium");
  const [ageYears,        setAgeYears]        = useState(1);
  const [ageMonthsPart,   setAgeMonthsPart]   = useState(0);
  const [allergenSlugs,   setAllergenSlugs]   = useState<string[]>([]);

  // Result
  const [result,    setResult]    = useState<PlanResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error,     setError]     = useState("");

  useEffect(() => {
    fetch("/api/shop/planner")
      .then(r => r.json())
      .then(data => {
        setBreeds(data.breeds ?? []);
        setAllergens(data.allergens ?? []);
        setLoading(false);
      });
  }, []);

  const selectedBreed = breeds.find(b => b.id === breedId);
  const isMixed = selectedBreed?.is_mixed ?? false;
  const ageMonths = ageYears * 12 + ageMonthsPart;

  function toggleAllergen(slug: string) {
    setAllergenSlugs(prev =>
      prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug],
    );
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/shop/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dogName,
          breedId,
          ageMonths,
          allergenSlugs,
          sizeClassOverride: isMixed ? sizeClassOverride : undefined,
        }),
      });
      if (!res.ok) throw new Error("Calculation failed");
      const data = await res.json() as PlanResult;
      setResult(data);
      setStep(3);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleAddToCart() {
    if (!result) return;
    for (const item of result.recommendedItems) {
      add({
        type: "variant",
        variantId: item.variant_id,
        productName: item.product_name,
        variantLabel: item.variant_label,
        quantity: item.quantity,
        unitPricePesewas: item.unit_price_pesewas,
      });
    }
    router.push("/shop/cart");
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center md:px-12">
        <div className="animate-pulse text-sm text-gray-400">Loading planner…</div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-10 md:px-12">
      {/* Header */}
      <div className="mb-8 text-center">
        <div
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl"
          style={{ backgroundColor: "rgba(0,176,150,.1)" }}
        >
          🐾
        </div>
        <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>Dog Diet Planner</h1>
        <p className="mt-2 text-sm text-gray-500">
          Tell us about your dog — we&apos;ll calculate the right food and quantity for the month.
        </p>
      </div>

      {/* Step indicators */}
      {step < 3 && (
        <div className="mb-8 flex items-center justify-center gap-2">
          {[1, 2].map(s => (
            <div key={s} className="flex items-center gap-2">
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white transition"
                style={{ backgroundColor: step >= s ? "#00b096" : "rgba(0,0,0,.12)", color: step >= s ? "white" : "#aaa" }}
              >
                {s}
              </div>
              <span className="text-xs font-semibold" style={{ color: step >= s ? "#0a2e30" : "#aaa" }}>
                {s === 1 ? "Your dog" : "Allergies"}
              </span>
              {s < 2 && <span className="text-gray-200">—</span>}
            </div>
          ))}
        </div>
      )}

      {/* ── Step 1: Dog info ── */}
      {step === 1 && (
        <div className="space-y-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div>
            <label className="mb-1.5 block text-sm font-semibold" style={{ color: "#0a2e30" }}>
              Dog&apos;s name
            </label>
            <input
              type="text"
              value={dogName}
              onChange={e => setDogName(e.target.value)}
              placeholder="e.g. Bella"
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-teal-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold" style={{ color: "#0a2e30" }}>
              Breed
            </label>
            <select
              value={breedId}
              onChange={e => setBreedId(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-teal-400"
            >
              <option value="">Select a breed…</option>
              {breeds.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Size class selector for mixed breeds */}
          {isMixed && (
            <div>
              <label className="mb-1.5 block text-sm font-semibold" style={{ color: "#0a2e30" }}>
                Approximate adult size
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SIZE_CLASSES.map(sc => (
                  <button
                    key={sc.value}
                    type="button"
                    onClick={() => setSizeClassOverride(sc.value)}
                    className="rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition"
                    style={sizeClassOverride === sc.value
                      ? { backgroundColor: "#0a2e30", borderColor: "#0a2e30", color: "white" }
                      : { borderColor: "rgba(0,0,0,.12)", color: "#555" }
                    }
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-semibold" style={{ color: "#0a2e30" }}>Age</label>
            <div className="flex gap-3">
              <div className="flex-1">
                <select
                  value={ageYears}
                  onChange={e => setAgeYears(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none"
                >
                  {Array.from({ length: 16 }, (_, i) => (
                    <option key={i} value={i}>{i === 0 ? "Under 1 year" : `${i} year${i !== 1 ? "s" : ""}`}</option>
                  ))}
                </select>
              </div>
              {ageYears < 2 && (
                <div className="flex-1">
                  <select
                    value={ageMonthsPart}
                    onChange={e => setAgeMonthsPart(Number(e.target.value))}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none"
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i} value={i}>{i} month{i !== 1 ? "s" : ""}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-400">Total: {ageMonths} month{ageMonths !== 1 ? "s" : ""}</p>
          </div>

          <button
            disabled={!dogName.trim() || !breedId}
            onClick={() => setStep(2)}
            className="w-full rounded-xl py-3 text-sm font-bold text-white transition disabled:opacity-40"
            style={{ backgroundColor: "#00b096" }}
          >
            Next: Food sensitivities →
          </button>
        </div>
      )}

      {/* ── Step 2: Allergens ── */}
      {step === 2 && (
        <div className="space-y-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div>
            <p className="text-sm font-semibold" style={{ color: "#0a2e30" }}>
              Any known food sensitivities for {dogName}?
            </p>
            <p className="mt-1 text-xs text-gray-400">
              We&apos;ll exclude products containing these ingredients. Skip if none.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {allergens.map(a => {
              const checked = allergenSlugs.includes(a.slug);
              return (
                <button
                  key={a.slug}
                  type="button"
                  onClick={() => toggleAllergen(a.slug)}
                  className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition"
                  style={checked
                    ? { backgroundColor: "#0a2e30", borderColor: "#0a2e30", color: "white" }
                    : { borderColor: "rgba(0,0,0,.12)", color: "#555" }
                  }
                >
                  <span className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] text-white ${checked ? "border-transparent bg-teal-400" : "border-gray-300"}`}>
                    {checked && "✓"}
                  </span>
                  {a.label}
                </button>
              );
            })}
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex gap-3">
            <button
              onClick={() => setStep(1)}
              className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 transition hover:border-gray-400"
            >
              ← Back
            </button>
            <button
              disabled={submitting}
              onClick={handleSubmit}
              className="flex-1 rounded-xl py-3 text-sm font-bold text-white transition disabled:opacity-60"
              style={{ backgroundColor: "#00b096" }}
            >
              {submitting ? "Calculating…" : "Calculate my plan →"}
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Results ── */}
      {step === 3 && result && (
        <div className="space-y-5">
          {/* Dog profile card */}
          <div
            className="rounded-2xl px-6 py-5 text-white"
            style={{ backgroundColor: "#0a2e30" }}
          >
            <p className="mb-1 text-xs font-bold uppercase tracking-widest" style={{ color: "#00b096" }}>
              {LIFE_STAGE_LABELS[result.lifeStage]} · {result.sizeClass} breed
            </p>
            <h2 className="text-xl font-bold">{result.dogName}</h2>
            <p className="mt-1 text-sm text-white/70">
              {result.breedName} · est. {result.estWeightMinKg}–{result.estWeightMaxKg} kg
            </p>
          </div>

          {/* Feeding plan */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Per day", value: `${result.dailyGrams} g` },
              { label: "Meals/day", value: String(result.feedsPerDay) },
              { label: "Per meal", value: `${Math.round(result.dailyGrams / result.feedsPerDay)} g` },
            ].map(stat => (
              <div key={stat.label} className="rounded-2xl border border-gray-100 bg-white p-4 text-center">
                <p className="text-xl font-bold" style={{ color: "#0a2e30" }}>{stat.value}</p>
                <p className="mt-0.5 text-xs text-gray-400">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-600">
            Monthly requirement: <strong style={{ color: "#0a2e30" }}>{result.monthlyGrams.toLocaleString()} g</strong> ({(result.monthlyGrams / 1000).toFixed(1)} kg) per month
          </div>

          {/* Recommended products */}
          {result.recommendedItems.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold" style={{ color: "#0a2e30" }}>Recommended for this month</p>
              {result.recommendedItems.map(item => (
                <div key={item.variant_id} className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "#0a2e30" }}>{item.product_name}</p>
                    <p className="text-xs text-gray-400">{item.variant_label} × {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold" style={{ color: "#0a2e30" }}>
                      {formatPesewas(item.unit_price_pesewas * item.quantity)}
                    </p>
                    <p className="text-xs text-gray-400">{formatPesewas(item.unit_price_pesewas)} each</p>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                <span className="text-sm font-bold" style={{ color: "#0a2e30" }}>Monthly food cost</span>
                <span className="text-base font-bold" style={{ color: "#0a2e30" }}>{formatPesewas(result.bundlePricePesewas)}</span>
              </div>

              <button
                onClick={handleAddToCart}
                className="w-full rounded-xl py-3.5 text-sm font-bold text-white transition hover:opacity-90"
                style={{ backgroundColor: "#00b096" }}
              >
                Add to cart →
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-100 bg-white px-5 py-6 text-center">
              <p className="text-sm font-semibold" style={{ color: "#0a2e30" }}>No matching products yet</p>
              <p className="mt-1 text-xs text-gray-400">
                Your dog needs ~{result.dailyGrams} g/day. Browse our range or message us for a recommendation.
              </p>
              <Link
                href="/shop/c/dog-food"
                className="mt-4 inline-block rounded-xl px-6 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
                style={{ backgroundColor: "#00b096" }}
              >
                Browse dog food
              </Link>
            </div>
          )}

          {/* Secondary actions */}
          <div className="flex gap-3">
            <button
              onClick={() => { setStep(1); setResult(null); setDogName(""); setBreedId(""); setAllergenSlugs([]); }}
              className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 transition hover:border-gray-400"
            >
              New plan
            </button>
            <Link
              href="/shop"
              className="flex-1 rounded-xl border border-gray-200 py-2.5 text-center text-sm font-semibold text-gray-600 transition hover:border-gray-400"
            >
              Back to shop
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
