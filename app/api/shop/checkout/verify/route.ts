import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { serviceDb } from "@/lib/require-admin";
import { paystackVerify } from "@/lib/shop/paystack";
import { renderShopOrderEmail, renderShopOrderAdminEmail } from "@/lib/shop/orderEmail";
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
    .select("id, order_ref, user_id, customer_name, email, phone, address, neighbourhood, subtotal_pesewas, delivery_fee_pesewas, total_pesewas, status, reminder_opt_in, reminder_channel, zone_id")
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

  // ── Confirmation email + admin notification ───────────────────
  try {
    const { data: items } = await db
      .from("shop_order_items")
      .select("name_snapshot, label_snapshot, quantity, unit_price_pesewas, line_total_pesewas")
      .eq("order_id", order.id);

    const orderItems = items ?? [];
    const isGuest = !order.user_id;

    // For logged-in users, link to the order detail page; guests get the lookup page
    const ctaUrl = !isGuest
      ? `${SITE_URL}/shop/orders/${order.id}`
      : `${SITE_URL}/shop/orders`;
    const ctaText = !isGuest ? "View your order" : "Look up your order";

    const customerHtml = renderShopOrderEmail({
      customerName:        order.customer_name,
      orderRef:            order.order_ref,
      deliveryDay,
      address:             order.address,
      neighbourhood:       order.neighbourhood,
      items:               orderItems,
      subtotalPesewas:     order.subtotal_pesewas,
      deliveryFeePesewas:  order.delivery_fee_pesewas,
      totalPesewas:        order.total_pesewas,
      ctaText,
      ctaUrl,
      isGuest,
    });

    const adminHtml = renderShopOrderAdminEmail({
      orderRef:      order.order_ref,
      customerName:  order.customer_name,
      phone:         order.phone,
      email:         order.email,
      address:       order.address,
      neighbourhood: order.neighbourhood,
      deliveryDay,
      items:         orderItems,
      totalPesewas:  order.total_pesewas,
    });

    const resend = new Resend(process.env.RESEND_API_KEY);
    const adminTo = process.env.SHOP_ORDERS_EMAIL ?? "hello@dogcaregh.com";

    await Promise.all([
      resend.emails.send({
        from:    FROM,
        to:      order.email,
        subject: `Your DogCareGH order ${order.order_ref} is confirmed`,
        html:    customerHtml,
      }),
      resend.emails.send({
        from:    FROM,
        to:      adminTo,
        subject: `New order: ${order.order_ref} — ${order.customer_name}`,
        html:    adminHtml,
      }),
    ]);
  } catch {}

  return NextResponse.redirect(
    `${SITE_URL}/shop/checkout/success?ref=${encodeURIComponent(order.order_ref)}&name=${encodeURIComponent(order.customer_name)}&total=${order.total_pesewas}`
  );
}
