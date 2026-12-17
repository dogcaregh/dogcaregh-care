import { NextRequest, NextResponse } from "next/server";
import { serviceDb } from "@/lib/require-admin";
import { DEFAULT_CUTOFFS } from "@/lib/shop/delivery";
import type { DeliveryCutoffRule } from "@/types/shop";

export const dynamic = "force-dynamic";

// Called by Vercel Cron (configure in vercel.json: { "crons": [{ "path": "/api/shop/cron/cutoff", "schedule": "0 */6 * * *" }] })
// Vercel sets Authorization: Bearer <CRON_SECRET> automatically.
export async function GET(req: NextRequest) {
  const authHeader  = req.headers.get("authorization");
  const cronSecret  = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = serviceDb();

  const { data: settings } = await db
    .from("shop_delivery_settings")
    .select("cutoffs, blackout_dates")
    .limit(1)
    .maybeSingle();

  const cutoffs: DeliveryCutoffRule[] = settings?.cutoffs ?? DEFAULT_CUTOFFS;
  const blackout = new Set<string>(settings?.blackout_dates ?? []);

  const now     = new Date();
  let created   = 0;
  let closed    = 0;

  for (let d = 0; d < 14; d++) {
    const candidateDay = new Date(now.getTime() + d * 86_400_000);
    const dateStr      = candidateDay.toISOString().slice(0, 10);
    if (blackout.has(dateStr)) continue;

    for (const rule of cutoffs) {
      if (candidateDay.getUTCDay() !== rule.delivery_weekday) continue;

      let daysBefore = rule.delivery_weekday - rule.cutoff_weekday;
      if (daysBefore <= 0) daysBefore += 7;

      const cutoffDay = new Date(candidateDay.getTime() - daysBefore * 86_400_000);
      const [hh, mm]  = rule.cutoff_time.split(":").map(Number);
      const cutoff_at = new Date(
        Date.UTC(cutoffDay.getUTCFullYear(), cutoffDay.getUTCMonth(), cutoffDay.getUTCDate(), hh, mm, 0),
      );

      const slotOpen = cutoff_at > now;

      const { data: existing } = await db
        .from("shop_delivery_batches")
        .select("id, status")
        .eq("delivery_date", dateStr)
        .eq("slot", rule.slot)
        .maybeSingle();

      if (!existing) {
        const { error } = await db.from("shop_delivery_batches").insert({
          delivery_date: dateStr,
          slot:          rule.slot,
          cutoff_at:     cutoff_at.toISOString(),
          status:        slotOpen ? "open" : "closed",
        });
        if (!error) created++;
      } else if (existing.status === "open" && !slotOpen) {
        await db
          .from("shop_delivery_batches")
          .update({ status: "closed" })
          .eq("id", existing.id);
        closed++;
      }
    }
  }

  return NextResponse.json({ ok: true, created, closed });
}
