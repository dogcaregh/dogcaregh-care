import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/require-admin";
import { renderDogCareEmail } from "@/lib/dogCareEmail";
import { formatPesewas } from "@/lib/shop/money";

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
    .select("id, order_ref, customer_name, email, total_pesewas, status")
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
    sendStatusEmail(
      order as { email: string; customer_name: string; order_ref: string; total_pesewas: number },
      body.status,
    ).catch(() => {});
  }

  return NextResponse.json(updated);
}

async function sendStatusEmail(
  order: { email: string; customer_name: string; order_ref: string; total_pesewas: number },
  newStatus: string,
) {
  const templates: Record<string, { subject: string; heading: string; intro: string }> = {
    packed: {
      subject: `Your DogCareGH order ${order.order_ref} is being packed`,
      heading: "Your order is being packed",
      intro:   `Hi ${order.customer_name}, great news &#8212; your order ${order.order_ref} is packed and will be out for delivery soon.`,
    },
    out_for_delivery: {
      subject: `Your DogCareGH order ${order.order_ref} is on its way`,
      heading: "Your order is on its way!",
      intro:   `Hi ${order.customer_name}, your order ${order.order_ref} is out for delivery. Someone will be with you shortly.`,
    },
    delivered: {
      subject: `Your DogCareGH order ${order.order_ref} has been delivered`,
      heading: "Order delivered!",
      intro:   `Hi ${order.customer_name}, your order ${order.order_ref} has been delivered. We hope your dog loves it!`,
    },
  };

  const tmpl = templates[newStatus];
  if (!tmpl) return;

  const html = renderDogCareEmail({
    preheader:  `${order.order_ref} &#8212; ${tmpl.heading}`,
    heading:    tmpl.heading,
    intro:      tmpl.intro,
    rows: [
      { label: "Order ref",  value: order.order_ref },
      { label: "Total paid", value: formatPesewas(order.total_pesewas) },
    ],
    total:      formatPesewas(order.total_pesewas),
    buttonText: "View your orders",
    buttonUrl:  `${SITE_URL}/shop/orders`,
    footerNote: "Questions? Reply to this email or message us on WhatsApp. The DogCareGH Shop team.",
  });

  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from:    "DogCareGH <noreply@dogcaregh.com>",
    to:      order.email,
    subject: tmpl.subject,
    html,
  });
}
