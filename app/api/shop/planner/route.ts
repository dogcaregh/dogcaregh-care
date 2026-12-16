import { NextRequest, NextResponse } from "next/server";
import { serviceDb } from "@/lib/require-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { runPlanner } from "@/lib/shop/planner";
import type { PlannerFoodProduct } from "@/lib/shop/planner";
import type { ShopGrowthCurveEntry, ShopSizeClass } from "@/types/shop";

export const dynamic = "force-dynamic";

// GET — returns breeds + allergens for the form
export async function GET() {
  const db = createServerSupabaseClient();
  const [breedsRes, allergensRes] = await Promise.all([
    db.from("shop_breeds").select("id, name, size_class, adult_weight_min_kg, adult_weight_max_kg, is_mixed").order("name"),
    db.from("shop_allergens").select("id, slug, label").order("label"),
  ]);
  return NextResponse.json({
    breeds: breedsRes.data ?? [],
    allergens: allergensRes.data ?? [],
  });
}

// Weight range fallbacks for mixed breeds when user picks a size class
const MIXED_WEIGHTS: Record<string, { min: number; max: number }> = {
  toy:    { min: 1.5, max: 5  },
  small:  { min: 5,   max: 11 },
  medium: { min: 11,  max: 25 },
  large:  { min: 25,  max: 45 },
  giant:  { min: 45,  max: 90 },
};

// POST — run the calculation
export async function POST(req: NextRequest) {
  const body = await req.json() as {
    dogName: string;
    breedId: string;
    ageMonths: number;
    allergenSlugs?: string[];
    sizeClassOverride?: string;
  };
  const { dogName, breedId, ageMonths, allergenSlugs = [], sizeClassOverride } = body;

  if (!dogName?.trim() || !breedId || !Number.isFinite(ageMonths) || ageMonths < 0) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const svcDb = serviceDb();
  const anonDb = createServerSupabaseClient();

  const [breedRes, growthRes, rulesRes, settingsRes, productsRes, allergensRes] = await Promise.all([
    anonDb.from("shop_breeds")
      .select("id, name, size_class, adult_weight_min_kg, adult_weight_max_kg, is_mixed")
      .eq("id", breedId)
      .single(),
    anonDb.from("shop_growth_curve").select("id, size_class, age_months, pct_of_adult_weight"),
    anonDb.from("shop_feeds_per_day_rules").select("age_min_months, age_max_months, feeds_per_day"),
    svcDb.from("shop_delivery_settings").select("activity_factors, wet_mix_ratio").limit(1).maybeSingle(),
    anonDb.from("shop_products").select(`
      id, slug, name, allergen_tags, life_stages, size_classes,
      shop_food_profiles!inner(food_form, kcal_per_kg, feeding_guide),
      shop_product_variants(id, label, price_pesewas, availability, net_qty_g)
    `).eq("status", "active").eq("product_type", "food"),
    allergenSlugs.length > 0
      ? anonDb.from("shop_allergens").select("id, slug").in("slug", allergenSlugs)
      : Promise.resolve({ data: [] as Array<{ id: string; slug: string }> }),
  ]);

  if (!breedRes.data) {
    return NextResponse.json({ error: "Breed not found" }, { status: 404 });
  }

  const rawBreed = breedRes.data;
  const useSizeClass = (rawBreed.is_mixed && sizeClassOverride ? sizeClassOverride : rawBreed.size_class) as ShopSizeClass;
  const weightRange  = rawBreed.is_mixed && sizeClassOverride && MIXED_WEIGHTS[sizeClassOverride]
    ? MIXED_WEIGHTS[sizeClassOverride]
    : { min: rawBreed.adult_weight_min_kg, max: rawBreed.adult_weight_max_kg };

  const breed = {
    id:                  rawBreed.id,
    name:                rawBreed.name,
    size_class:          useSizeClass,
    adult_weight_min_kg: weightRange.min,
    adult_weight_max_kg: weightRange.max,
    is_mixed:            rawBreed.is_mixed,
  };

  const growthCurve      = (growthRes.data ?? []) as ShopGrowthCurveEntry[];
  const feedsPerDayRules = rulesRes.data ?? [];
  const settings         = settingsRes.data;
  const activityFactors  = (settings?.activity_factors as Record<string, number>) ?? {
    puppy_0_3: 3.0, puppy_3_6: 2.5, puppy_6_12: 2.0, adult: 1.6, senior: 1.4,
  };
  const wetMixRatio = settings?.wet_mix_ratio ?? 0.3;

  const products: PlannerFoodProduct[] = (productsRes.data ?? []).map((p: Record<string, unknown>) => {
    const profileArr = p.shop_food_profiles as Array<Record<string, unknown>> | null;
    const profile    = Array.isArray(profileArr) ? profileArr[0] : profileArr;
    return {
      id:           p.id as string,
      slug:         p.slug as string,
      name:         p.name as string,
      allergen_tags: (p.allergen_tags as string[]) ?? [],
      life_stages:   (p.life_stages  as string[]) ?? [],
      size_classes:  (p.size_classes as string[]) ?? [],
      food_form:    (profile?.food_form as string) ?? "dry",
      kcal_per_kg:  (profile?.kcal_per_kg as number) ?? 3500,
      feeding_guide: (profile?.feeding_guide as PlannerFoodProduct["feeding_guide"]) ?? [],
      variants:     ((p.shop_product_variants as Array<Record<string, unknown>>) ?? [])
        .filter(v => v.net_qty_g && (v.net_qty_g as number) > 0)
        .map(v => ({
          id:            v.id as string,
          label:         v.label as string,
          price_pesewas: v.price_pesewas as number,
          availability:  v.availability as string,
          net_qty_g:     v.net_qty_g as number | null,
        })),
    };
  });

  const result = runPlanner({
    breed, ageMonths, allergenSlugs, growthCurve, feedsPerDayRules,
    activityFactors, wetMixRatio, products,
  });

  // Convert allergen slugs to IDs for saving
  const allergenIdMap = new Map(
    ((allergensRes as { data: Array<{ id: string; slug: string }> }).data ?? []).map(a => [a.slug, a.id])
  );
  const allergenIds = allergenSlugs.map(s => allergenIdMap.get(s)).filter(Boolean) as string[];

  const { data: plan } = await anonDb.from("shop_diet_plans").insert({
    dog_name:              dogName.trim(),
    breed_id:              breedId,
    age_months:            Math.round(ageMonths),
    allergen_ids:          allergenIds,
    est_weight_min_kg:     result.estWeightMinKg,
    est_weight_max_kg:     result.estWeightMaxKg,
    feeds_per_day:         result.feedsPerDay,
    daily_grams:           result.dailyGrams,
    monthly_grams:         result.monthlyGrams,
    recommended_items:     result.recommendedItems,
    bundle_price_pesewas:  result.bundlePricePesewas,
  }).select("id").single();

  return NextResponse.json({
    planId:    plan?.id,
    dogName:   dogName.trim(),
    breedName: breed.name,
    sizeClass: breed.size_class,
    ...result,
  });
}
