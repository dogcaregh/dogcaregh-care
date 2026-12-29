// Diet planner calculation engine.
// RER formula: 70 × (weight_kg ^ 0.75) kcal/day (Kleiber)
// MER = RER × activity_factor (life-stage/age specific, stored in delivery_settings)

import type { ShopGrowthCurveEntry, ShopSizeClass, RecommendedBundleItem } from "@/types/shop";

export type LifeStage = "puppy" | "adult" | "senior";

export interface PlannerBreed {
  id: string;
  name: string;
  size_class: ShopSizeClass;
  adult_weight_min_kg: number;
  adult_weight_max_kg: number;
  is_mixed: boolean;
}

export interface PlannerFoodProduct {
  id: string;
  slug: string;
  name: string;
  allergen_tags: string[];
  life_stages: string[];
  size_classes: string[];
  food_form: string;
  kcal_per_kg: number;
  feeding_guide: Array<{
    weight_min_kg: number;
    weight_max_kg: number;
    life_stage: string;
    grams_per_day_min: number;
    grams_per_day_max: number;
  }>;
  variants: Array<{
    id: string;
    label: string;
    price_pesewas: number;
    availability: string;
    net_qty_g: number | null;
  }>;
}

export interface PlannerInput {
  breed: PlannerBreed;
  ageMonths: number;
  allergenSlugs: string[];
  growthCurve: ShopGrowthCurveEntry[];
  feedsPerDayRules: Array<{ age_min_months: number; age_max_months: number | null; feeds_per_day: number }>;
  activityFactors: Record<string, number>;
  wetMixRatio: number;
  products: PlannerFoodProduct[];
}

export interface PlannerResult {
  lifeStage: LifeStage;
  estWeightMinKg: number;
  estWeightMaxKg: number;
  feedsPerDay: number;
  dailyGrams: number;
  monthlyGrams: number;
  recommendedItems: RecommendedBundleItem[];
  bundlePricePesewas: number;
}

export function calcLifeStage(ageMonths: number): LifeStage {
  if (ageMonths < 12) return "puppy";
  if (ageMonths >= 84) return "senior";
  return "adult";
}

function interpolateCurve(ageMonths: number, curve: ShopGrowthCurveEntry[]): number {
  const sorted = [...curve].sort((a, b) => a.age_months - b.age_months);
  if (sorted.length === 0) return 100;
  if (ageMonths <= sorted[0].age_months) return sorted[0].pct_of_adult_weight;
  const last = sorted[sorted.length - 1];
  if (ageMonths >= last.age_months) return last.pct_of_adult_weight;

  for (let i = 0; i < sorted.length - 1; i++) {
    const lo = sorted[i];
    const hi = sorted[i + 1];
    if (ageMonths >= lo.age_months && ageMonths <= hi.age_months) {
      const t = (ageMonths - lo.age_months) / (hi.age_months - lo.age_months);
      return lo.pct_of_adult_weight + t * (hi.pct_of_adult_weight - lo.pct_of_adult_weight);
    }
  }
  return 100;
}

export function estimateCurrentWeight(
  ageMonths: number,
  adultWeightMinKg: number,
  adultWeightMaxKg: number,
  sizeClass: ShopSizeClass,
  growthCurve: ShopGrowthCurveEntry[],
): { min: number; max: number } {
  const curveForSize = growthCurve.filter(e => e.size_class === sizeClass);
  const pct = interpolateCurve(ageMonths, curveForSize) / 100;
  return {
    min: Math.round(adultWeightMinKg * pct * 10) / 10,
    max: Math.round(adultWeightMaxKg * pct * 10) / 10,
  };
}

function getActivityFactor(ageMonths: number, factors: Record<string, number>): number {
  if (ageMonths < 3)   return factors["puppy_0_3"]  ?? 3.0;
  if (ageMonths < 6)   return factors["puppy_3_6"]  ?? 2.5;
  if (ageMonths < 12)  return factors["puppy_6_12"] ?? 2.0;
  if (ageMonths >= 84) return factors["senior"]     ?? 1.4;
  return factors["adult"] ?? 1.6;
}

function getFeedsPerDay(
  ageMonths: number,
  rules: PlannerInput["feedsPerDayRules"],
): number {
  const rule = rules.find(
    r => ageMonths >= r.age_min_months && (r.age_max_months == null || ageMonths <= r.age_max_months),
  );
  return rule?.feeds_per_day ?? 2;
}

function gramsFromGuide(
  currentWeightKg: number,
  lifeStage: LifeStage,
  guide: PlannerFoodProduct["feeding_guide"],
): number | null {
  const match = guide.find(
    e =>
      e.life_stage === lifeStage &&
      currentWeightKg >= e.weight_min_kg &&
      currentWeightKg <= e.weight_max_kg,
  );
  if (!match) return null;
  return Math.round((match.grams_per_day_min + match.grams_per_day_max) / 2);
}

function pickBestVariant(
  targetGrams: number,
  variants: PlannerFoodProduct["variants"],
): { variant: PlannerFoodProduct["variants"][0]; quantity: number } | null {
  const eligible = variants.filter(
    v => (v.availability === "in_stock" || v.availability === "on_order") && v.net_qty_g && v.net_qty_g > 0,
  );
  if (eligible.length === 0) return null;

  // Pick the variant that minimises total cost (not just quantity)
  const sorted = [...eligible].sort((a, b) => (b.net_qty_g ?? 0) - (a.net_qty_g ?? 0));
  let best = sorted[0];
  let bestQty = Math.ceil(targetGrams / (best.net_qty_g ?? 1));
  let bestCost = best.price_pesewas * bestQty;

  for (const v of sorted) {
    const qty = Math.ceil(targetGrams / (v.net_qty_g ?? 1));
    const cost = v.price_pesewas * qty;
    if (cost < bestCost) {
      best = v;
      bestQty = qty;
      bestCost = cost;
    }
  }
  return { variant: best, quantity: bestQty };
}

export function runPlanner(input: PlannerInput): PlannerResult {
  const { breed, ageMonths, allergenSlugs, growthCurve, feedsPerDayRules, activityFactors, wetMixRatio, products } = input;
  const lifeStage = calcLifeStage(ageMonths);

  const { min: estWeightMin, max: estWeightMax } = estimateCurrentWeight(
    ageMonths, breed.adult_weight_min_kg, breed.adult_weight_max_kg, breed.size_class, growthCurve,
  );
  const currentWeightKg = Math.max(0.5, (estWeightMin + estWeightMax) / 2);

  const activityFactor = getActivityFactor(ageMonths, activityFactors);
  const rer = 70 * Math.pow(currentWeightKg, 0.75);
  const dailyKcal = rer * activityFactor;
  const feedsPerDay = getFeedsPerDay(ageMonths, feedsPerDayRules);

  function passesAllergenAndStage(p: PlannerFoodProduct) {
    if (allergenSlugs.some(a => p.allergen_tags.includes(a))) return false;
    if (p.life_stages.length > 0 && !p.life_stages.includes(lifeStage) && !p.life_stages.includes("all_life_stages")) return false;
    return true;
  }

  // Strict filter: allergens + life stage + size class
  let eligible = products.filter(p => {
    if (!passesAllergenAndStage(p)) return false;
    if (p.size_classes.length > 0 && !p.size_classes.includes(breed.size_class)) return false;
    return true;
  });

  // Fallback: if nothing matched on size class, ignore it (allergen + life stage still apply)
  if (eligible.length === 0) eligible = products.filter(passesAllergenAndStage);

  const dryProducts = eligible.filter(p => p.food_form === "dry");
  const wetProducts  = eligible.filter(p => p.food_form === "wet");
  const refProduct   = dryProducts[0] ?? wetProducts[0];

  let dailyGrams: number;
  if (refProduct?.feeding_guide?.length) {
    const fromGuide = gramsFromGuide(currentWeightKg, lifeStage, refProduct.feeding_guide);
    dailyGrams = fromGuide ?? Math.round(dailyKcal / (refProduct.kcal_per_kg / 1000));
  } else if (refProduct?.kcal_per_kg) {
    dailyGrams = Math.round(dailyKcal / (refProduct.kcal_per_kg / 1000));
  } else {
    // Typical dry food ≈ 3500 kcal/kg
    dailyGrams = Math.round(dailyKcal / 3.5);
  }
  dailyGrams = Math.max(50, Math.min(dailyGrams, 2500));

  const monthlyGrams  = dailyGrams * 30;
  const hasWet        = wetProducts.length > 0;
  const dryMonthly    = hasWet ? Math.round(monthlyGrams * (1 - wetMixRatio)) : monthlyGrams;
  const wetMonthly    = hasWet ? Math.round(monthlyGrams * wetMixRatio)       : 0;

  const recommendedItems: RecommendedBundleItem[] = [];

  if (dryProducts.length > 0) {
    const pick = pickBestVariant(dryMonthly, dryProducts[0].variants);
    if (pick) {
      recommendedItems.push({
        variant_id: pick.variant.id,
        product_id: dryProducts[0].id,
        product_name: dryProducts[0].name,
        variant_label: pick.variant.label,
        quantity: pick.quantity,
        unit_price_pesewas: pick.variant.price_pesewas,
      });
    }
  }

  if (wetMonthly > 0 && wetProducts.length > 0) {
    const pick = pickBestVariant(wetMonthly, wetProducts[0].variants);
    if (pick) {
      recommendedItems.push({
        variant_id: pick.variant.id,
        product_id: wetProducts[0].id,
        product_name: wetProducts[0].name,
        variant_label: pick.variant.label,
        quantity: pick.quantity,
        unit_price_pesewas: pick.variant.price_pesewas,
      });
    }
  }

  const bundlePricePesewas = recommendedItems.reduce(
    (sum, i) => sum + i.unit_price_pesewas * i.quantity,
    0,
  );

  return {
    lifeStage,
    estWeightMinKg: estWeightMin,
    estWeightMaxKg: estWeightMax,
    feedsPerDay,
    dailyGrams,
    monthlyGrams,
    recommendedItems,
    bundlePricePesewas,
  };
}
