import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { DEFAULT_CUTOFFS } from "@/lib/shop/delivery";
import type { DeliveryCutoffRule } from "@/types/shop";

export const dynamic = "force-dynamic";

export async function GET() {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: batches } = await db
    .from("shop_delivery_batches")
    .select("*")
    .order("delivery_date", { ascending: false })
    .limit(60);

  const batchIds = (batches ?? []).map((b: { id: string }) => b.id);
  const countMap = new Map<string, number>();

  if (batchIds.length > 0) {
    const { data: orderRows } = await db
      .from("shop_orders")
      .select("delivery_batch_id")
      .in("delivery_batch_id", batchIds);
    for (const o of orderRows ?? []) {
      if (o.delivery_batch_id) {
        countMap.set(o.delivery_batch_id, (countMap.get(o.delivery_batch_id) ?? 0) + 1);
      }
    }
  }

  return NextResponse.json({
    batches: (batches ?? []).map((b: { id: string }) => ({
      ...b,
      order_count: countMap.get(b.id) ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { delivery_date, slot } = (await req.json()) as {
    delivery_date: string;
    slot: string;
  };
  if (!delivery_date || !slot) {
    return NextResponse.json({ error: "delivery_date and slot required" }, { status: 400 });
  }

  const { data: settings } = await db
    .from("shop_delivery_settings")
    .select("cutoffs")
    .limit(1)
    .maybeSingle();
  const cutoffs: DeliveryCutoffRule[] = settings?.cutoffs ?? DEFAULT_CUTOFFS;

  const rule = cutoffs.find((r) => r.slot === slot);
  if (!rule) {
    return NextResponse.json({ error: "No cutoff rule for that slot" }, { status: 400 });
  }

  const deliveryDay = new Date(delivery_date + "T00:00:00Z");
  let daysBefore = rule.delivery_weekday - rule.cutoff_weekday;
  if (daysBefore <= 0) daysBefore += 7;
  const cutoffDay = new Date(deliveryDay.getTime() - daysBefore * 86_400_000);
  const [hh, mm] = rule.cutoff_time.split(":").map(Number);
  const cutoff_at = new Date(
    Date.UTC(cutoffDay.getUTCFullYear(), cutoffDay.getUTCMonth(), cutoffDay.getUTCDate(), hh, mm, 0),
  );

  const { data, error } = await db
    .from("shop_delivery_batches")
    .insert({
      delivery_date,
      slot,
      cutoff_at: cutoff_at.toISOString(),
      status:    cutoff_at > new Date() ? "open" : "closed",
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Batch already exists for that date and slot" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
