import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { serviceDb } from "@/lib/require-admin";
import { paystackVerify } from "@/lib/shop/paystack";
import { renderDogCareEmail } from "@/lib/dogCareEmail";
import { formatPesewas } from "@/lib/shop/money";
import { getNextDeliverySlot, DEFAULT_CUTOFFS, formatDeliveryDate } from "@/lib/shop/delivery";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
const FROM = "DogCareGH <noreply@dogcaregh.com>";
const DEFAULT_REMINDER_DAYS = 25;

export async function GET(req: NextRequest) {
  const reference = req.nextUrl.searchParams.get("reference") ?? req.nextUrl.searchParams.get("trxref");
  if (!reference) {
    return NextResponse.redirect(`${SITE_URL}/shop/checkout?error=no_reference`);
  }

  let verified;
  try {
    verified = await paystackVerify(reference);
  } catch {
    return NextResponse.redirect(`${SITE_URL}/shop/checkout?error=verify_failed`);
  }

  if (verified.status !== "success") {
    return NextResponse.redirect(`${SITE_URL}/shop/checkout?error=payment_${verified.status}`);
  }

  const db = serviceDb();

  // Look up order by Paystack reference
  const { data: order } = await db
    .from("shop_orders")
    .select("id, order_ref, customer_name, email, phone, address, neighbourhood, subtotal_pesewas, delivery_fee_pesewas, total_pesewas, status, reminder_opt_in, reminder_channel, zone_id")
    .eq("paystack_reference", reference)
    .maybeSingle();

  if (!order) {
    return NextResponse.redirect(`${SITE_URL}/shop/checkout?error=order_not_found`);
  }

  // Idempotent — already paid
  if (order.status === "paid") {
    return NextResponse.redirect(
      `${SITE_URL}/shop/checkout/success?ref=${encodeURIComponent(order.order_ref)}&name=${encodeURIComponent(order.customer_name)}&total=${order.total_pesewas}`
    );
  }

  // Guard against amount tampering
  if (verified.amount !== order.total_pesewas) {
    return NextResponse.redirect(`${SITE_URL}/shop/checkout?error=amount_mismatch`);
  }

  const now = new Date();

  // Single fetch for all delivery settings needed below
  const { data: deliverySettings } = await db
    .from("shop_delivery_settings")
    .select("cutoffs, blackout_dates, reminder_days_after_delivery")
    .limit(1)
    .maybeSingle();

  const cutoffs    = deliverySettings?.cutoffs        ?? DEFAULT_CUTOFFS;
  const blackouts: string[] = deliverySettings?.blackout_dates ?? [];
  const reminderDays = deliverySettings?.reminder_days_after_delivery ?? DEFAULT_REMINDER_DAYS;

  // Compute next delivery slot (used for batch assignment + confirmation email)
  let deliveryDay  = "Next delivery day";
  let autoBatchId: string | null = null;
  try {
    const nextSlot = getNextDeliverySlot(now, cutoffs, blackouts);
    deliveryDay = formatDeliveryDate(nextSlot.date);
    const { data: openBatch } = await db
      .from("shop_delivery_batches")
      .select("id")
      .eq("delivery_date", nextSlot.date)
      .eq("slot", nextSlot.slot)
      .eq("status", "open")
      .maybeSingle();
    autoBatchId = openBatch?.id ?? null;
  } catch {}

  // Mark order as paid, auto-assign to delivery batch if one is open
  await db.from("shop_orders").update({
    status:   "paid",
    paid_at:  now.toISOString(),
    ...(autoBatchId ? { delivery_batch_id: autoBatchId } : {}),
  }).eq("id", order.id);

  // ── Reminder ─────────────────────────────────────────────────
  if (order.reminder_opt_in) {
    const dueDate = new Date(now.getTime() + reminderDays * 86_400_000);
    const contact = order.reminder_channel === "whatsapp" ? order.phone : order.email;
    await db.from("shop_reorder_reminders").insert({
      order_id:  order.id,
      contact,
      channel:   order.reminder_channel,
      due_date:  dueDate.toISOString().slice(0, 10),
      status:    "scheduled",
    });
  }

  // ── Confirmation email ────────────────────────────────────────
  try {
    const { data: items } = await db
      .from("shop_order_items")
      .select("name_snapshot, label_snapshot, quantity, unit_price_pesewas, line_total_pesewas")
      .eq("order_id", order.id);

    const rows = [
      { label: "Order ref",    value: order.order_ref },
      { label: "Delivery to",  value: `${order.address}, ${order.neighbourhood}` },
      { label: "Delivery day", value: deliveryDay },
      ...(items ?? []).map(i => ({
        label: `${i.name_snapshot} · ${i.label_snapshot} ×${i.quantity}`,
        value: formatPesewas(i.line_total_pesewas),
      })),
      { label: "Delivery fee", value: formatPesewas(order.delivery_fee_pesewas) },
    ];

    const html = renderDogCareEmail({
      preheader:  `Order ${order.order_ref} confirmed — we'll deliver on ${deliveryDay}.`,
      heading:    "Your order is confirmed 🐾",
      intro:      `Hi ${order.customer_name}, your payment has been received and your order is confirmed. We'll deliver to you on ${deliveryDay}.`,
      rows,
      total:      formatPesewas(order.total_pesewas),
      buttonText: "View order details",
      buttonUrl:  `${SITE_URL}/shop/checkout/success?ref=${encodeURIComponent(order.order_ref)}&name=${encodeURIComponent(order.customer_name)}&total=${order.total_pesewas}`,
      footerNote: "Questions? Reply to this email or message us on WhatsApp. The DogCareGH Shop team.",
    });

    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from:    FROM,
      to:      order.email,
      subject: `Your DogCareGH order ${order.order_ref} is confirmed`,
      html,
    });
  } catch {}

  return NextResponse.redirect(
    `${SITE_URL}/shop/checkout/success?ref=${encodeURIComponent(order.order_ref)}&name=${encodeURIComponent(order.customer_name)}&total=${order.total_pesewas}`
  );
}
