import { NextResponse } from "next/server";
import { serviceDb } from "@/lib/require-admin";
import { getNextDeliverySlot, DEFAULT_CUTOFFS } from "@/lib/shop/delivery";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = serviceDb();
  const { data } = await db
    .from("shop_delivery_settings")
    .select("cutoffs, blackout_dates")
    .limit(1)
    .maybeSingle();

  const cutoffs = data?.cutoffs ?? DEFAULT_CUTOFFS;
  const blackouts: string[] = data?.blackout_dates ?? [];

  try {
    const slot = getNextDeliverySlot(new Date(), cutoffs, blackouts);
    return NextResponse.json({
      date: slot.date,
      slot: slot.slot,
      cutoff: slot.cutoff.toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "No delivery slot available" }, { status: 503 });
  }
}
