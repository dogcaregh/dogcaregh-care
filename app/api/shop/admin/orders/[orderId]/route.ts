import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/require-admin";
import { renderStatusUpdateEmail } from "@/lib/shop/orderEmail";
import { sendOrderStatusSms } from "@/lib/shop/sms";

export const dynamic = "force-dynamic";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export async function GET(
  _req: NextRequest,
  { params }: { params: { orderId: string } },
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: order, error } = await db
    .from("shop_orders")
    .select("*")
    .eq("id", params.orderId)
    .single();
  if (error || !order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: items } = await db
    .from("shop_order_items")
    .select("*")
    .eq("order_id", params.orderId)
    .order("id");

  let batch = null;
  if (order.delivery_batch_id) {
    const { data: b } = await db
      .from("shop_delivery_batches")
      .select("id, delivery_date, slot, status")
      .eq("id", order.delivery_batch_id)
      .single();
    batch = b;
  }

  return NextResponse.json({ ...order, items: items ?? [], batch });
}

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending_payment:  ["paid", "cancelled"],
  paid:             ["packed", "cancelled"],
  packed:           ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered:        [],
  cancelled:        [],
  refunded:         [],
};

export async function PATCH(
  req: NextRequest,
  { params }: { params: { orderId: string } },
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json()) as {
    status?: string;
    delivery_batch_id?: string | null;
  };

  const { data: order, error: fetchErr } = await db
    .from("shop_orders")
    .select("id, order_ref, customer_name, email, phone, user_id, reminder_channel, total_pesewas, status, delivery_batch_id")
    .eq("id", params.orderId)
    .single();
  if (fetchErr || !order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updates: Record<string, unknown> = {};

  if (body.status !== undefined) {
    const allowed = ALLOWED_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(body.status)) {
      return NextResponse.json(
        { error: `Cannot transition from ${order.status} to ${body.status}` },
        { status: 422 },
      );
    }
    updates.status = body.status;
  }

  if ("delivery_batch_id" in body) {
    updates.delivery_batch_id = body.delivery_batch_id;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No updates provided" }, { status: 400 });
  }

  const { data: updated, error: updateErr } = await db
    .from("shop_orders")
    .update(updates)
    .eq("id", params.orderId)
    .select()
    .single();

  if (updateErr || !updated) {
    return NextResponse.json({ error: updateErr?.message ?? "Update failed" }, { status: 500 });
  }

  if (body.status && body.status !== order.status) {
    sendStatusNotification(db, order, body.status).catch(() => {});
  }

  return NextResponse.json(updated);
}

const STATUS_SUBJECTS: Record<string, string> = {
  packed:           "Your DogCareGH order is being packed",
  out_for_delivery: "Your DogCareGH order is on its way!",
  delivered:        "Your DogCareGH order has been delivered",
};

async function sendStatusNotification(
  db: Awaited<ReturnType<typeof requireAdmin>>["db"],
  order: {
    id: string;
    order_ref: string;
    customer_name: string;
    email: string;
    phone: string;
    user_id: string | null;
    reminder_channel: string;
    total_pesewas: number;
    delivery_batch_id: string | null;
  },
  newStatus: string,
) {
  if (!STATUS_SUBJECTS[newStatus]) return;

  // Fetch delivery date if batch is assigned
  let deliveryDate: string | null = null;
  if (order.delivery_batch_id) {
    const { data: batch } = await db
      .from("shop_delivery_batches")
      .select("delivery_date")
      .eq("id", order.delivery_batch_id)
      .single();
    deliveryDate = batch?.delivery_date ?? null;
  }

  const html = renderStatusUpdateEmail({
    customerName: order.customer_name,
    orderRef:     order.order_ref,
    orderId:      order.id,
    newStatus:    newStatus as "packed" | "out_for_delivery" | "delivered",
    deliveryDate,
    totalPesewas: order.total_pesewas,
    userId:       order.user_id,
  });

  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from:    "DogCareGH <noreply@dogcaregh.com>",
    to:      order.email,
    subject: `${STATUS_SUBJECTS[newStatus]} · ${order.order_ref}`,
    html,
  });

  // SMS only for out_for_delivery — most time-sensitive, customer needs to be home
  if (newStatus === "out_for_delivery" && order.phone && order.reminder_channel === "sms") {
    const trackUrl = order.user_id
      ? `${SITE_URL}/shop/orders/${order.id}`
      : `${SITE_URL}/shop/orders`;
    await sendOrderStatusSms({
      to:           order.phone,
      customerName: order.customer_name,
      orderRef:     order.order_ref,
      deliveryDate,
      trackUrl,
    });
  }
}
