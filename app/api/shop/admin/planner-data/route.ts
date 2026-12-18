import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [breedsRes, growthRes, rulesRes, settingsRes] = await Promise.all([
    db.from("shop_breeds")
      .select("id, name, aliases, size_class, adult_weight_min_kg, adult_weight_max_kg, is_mixed, created_at")
      .order("size_class").order("name"),
    db.from("shop_growth_curve")
      .select("id, size_class, age_months, pct_of_adult_weight")
      .order("size_class").order("age_months"),
    db.from("shop_feeds_per_day_rules")
      .select("id, age_min_months, age_max_months, feeds_per_day")
      .order("age_min_months"),
    db.from("shop_delivery_settings")
      .select("id, activity_factors, wet_mix_ratio")
      .limit(1)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    breeds:        breedsRes.data   ?? [],
    growthCurve:   growthRes.data   ?? [],
    feedsPerDay:   rulesRes.data    ?? [],
    settings:      settingsRes.data ?? null,
  });
}

export async function PATCH(req: NextRequest) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json() as {
    id: string;
    activity_factors?: Record<string, number>;
    wet_mix_ratio?: number;
  };
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const updates: Record<string, unknown> = {};
  if (body.activity_factors !== undefined) updates.activity_factors = body.activity_factors;
  if (body.wet_mix_ratio    !== undefined) updates.wet_mix_ratio    = body.wet_mix_ratio;
  if (Object.keys(updates).length === 0)  return NextResponse.json({ ok: true });

  const { error } = await db.from("shop_delivery_settings").update(updates).eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
