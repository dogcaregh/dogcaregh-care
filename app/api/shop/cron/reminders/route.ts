import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { serviceDb } from "@/lib/require-admin";
import { renderShopReminderEmail } from "@/lib/shop/orderEmail";
import { sendSmsReminder } from "@/lib/shop/sms";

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

  const { count: totalCount } = await db
    .from("shop_reorder_reminders")
    .select("*", { count: "exact", head: true });

  const { count: scheduledCount } = await db
    .from("shop_reorder_reminders")
    .select("*", { count: "exact", head: true })
    .eq("status", "scheduled");

  const { count: dueCount } = await db
    .from("shop_reorder_reminders")
    .select("*", { count: "exact", head: true })
    .lte("due_date", today);

  const { data: reminders, error: remindersError } = await db
    .from("shop_reorder_reminders")
    .select("id, order_id, contact, channel")
    .eq("status", "scheduled")
    .lte("due_date", today)
    .limit(50);

  if (remindersError) {
    return NextResponse.json({ ok: false, error: remindersError.message, today, totalCount }, { status: 500 });
  }

  if (!reminders || reminders.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, skipped: 0, today, totalCount, scheduledCount, dueCount });
  }

  const orderIds = Array.from(new Set(reminders.map(r => r.order_id)));

  const [{ data: orders }, { data: allItems }] = await Promise.all([
    db
      .from("shop_orders")
      .select("id, order_ref, customer_name, email, total_pesewas")
      .in("id", orderIds),
    db
      .from("shop_order_items")
      .select("order_id, name_snapshot, label_snapshot, quantity, unit_price_pesewas, line_total_pesewas")
      .in("order_id", orderIds),
  ]);

  const orderMap = new Map((orders ?? []).map(o => [o.id, o]));
  const itemsMap = new Map<string, typeof allItems>([]);
  for (const item of allItems ?? []) {
    if (!itemsMap.has(item.order_id)) itemsMap.set(item.order_id, []);
    itemsMap.get(item.order_id)!.push(item);
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  let sent     = 0;
  let skipped  = 0;
  const errors: { id: string; error: string }[] = [];

  for (const reminder of reminders) {
    const order = orderMap.get(reminder.order_id);
    if (!order) {
      await db.from("shop_reorder_reminders").update({ status: "skipped" }).eq("id", reminder.id);
      skipped++;
      continue;
    }

    if (reminder.channel === "email") {
      try {
        const items = itemsMap.get(reminder.order_id) ?? [];
        const html  = renderShopReminderEmail({
          customerName: order.customer_name,
          orderRef:     order.order_ref,
          items,
          totalPesewas: order.total_pesewas,
          shopUrl:      `${SITE_URL}/shop`,
        });

        await resend.emails.send({
          from:    "DogCareGH <noreply@dogcaregh.com>",
          to:      order.email,
          subject: `Time to restock ${order.customer_name.split(" ")[0]}'s food 🐾`,
          html,
        });
      } catch (e) {
        errors.push({ id: reminder.id, error: String(e) });
        continue;
      }
    }
    if (reminder.channel === "whatsapp" || reminder.channel === "sms") {
      try {
        await sendSmsReminder({
          to:           reminder.contact,
          customerName: order.customer_name,
          orderRef:     order.order_ref,
          shopUrl:      `${SITE_URL}/shop`,
        });
      } catch (e) {
        errors.push({ id: reminder.id, error: String(e) });
        continue;
      }
    }

    await db
      .from("shop_reorder_reminders")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", reminder.id);
    sent++;
  }

  return NextResponse.json({ ok: true, sent, skipped, ...(errors.length ? { errors } : {}) });
}
