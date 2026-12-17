import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { serviceDb } from "@/lib/require-admin";
import { renderDogCareEmail } from "@/lib/dogCareEmail";
import { formatPesewas } from "@/lib/shop/money";

export const dynamic = "force-dynamic";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

// Called by Vercel Cron daily at 08:00 UTC.
// vercel.json entry: { "path": "/api/shop/cron/reminders", "schedule": "0 8 * * *" }
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db    = serviceDb();
  const today = new Date().toISOString().slice(0, 10);

  const { data: reminders } = await db
    .from("shop_reorder_reminders")
    .select("id, order_id, contact, channel")
    .eq("status", "scheduled")
    .lte("due_date", today)
    .limit(50);

  if (!reminders || reminders.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, skipped: 0 });
  }

  const orderIds = Array.from(new Set(reminders.map(r => r.order_id)));
  const { data: orders } = await db
    .from("shop_orders")
    .select("id, order_ref, customer_name, email, total_pesewas")
    .in("id", orderIds);

  const orderMap = new Map((orders ?? []).map(o => [o.id, o]));
  const resend   = new Resend(process.env.RESEND_API_KEY);
  let sent       = 0;
  let skipped    = 0;

  for (const reminder of reminders) {
    const order = orderMap.get(reminder.order_id);
    if (!order) {
      await db.from("shop_reorder_reminders").update({ status: "skipped" }).eq("id", reminder.id);
      skipped++;
      continue;
    }

    if (reminder.channel === "email") {
      try {
        const firstName = order.customer_name.split(" ")[0];
        const html = renderDogCareEmail({
          preheader:  `Time to restock, ${firstName} &#8212; your dog&apos;s food is probably running low.`,
          heading:    "Time to reorder?",
          intro:      `Hi ${order.customer_name}, it&apos;s been a while since your last order (${order.order_ref}). Your dog&apos;s supply is probably running low &#8212; why not restock before they run out?`,
          rows: [
            { label: "Last order",  value: order.order_ref },
            { label: "Order total", value: formatPesewas(order.total_pesewas) },
          ],
          total:      formatPesewas(order.total_pesewas),
          buttonText: "Reorder now",
          buttonUrl:  `${SITE_URL}/shop`,
          footerNote: "You opted in to restock reminders when you placed your order. Reply to unsubscribe. The DogCareGH Shop team.",
        });

        await resend.emails.send({
          from:    "DogCareGH <noreply@dogcaregh.com>",
          to:      order.email,
          subject: `Time to restock your dog's food! 🐾`,
          html,
        });
      } catch {
        continue;
      }
    }
    // WhatsApp channel: external system handles the send; we just mark as sent here.

    await db
      .from("shop_reorder_reminders")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", reminder.id);
    sent++;
  }

  return NextResponse.json({ ok: true, sent, skipped });
}
