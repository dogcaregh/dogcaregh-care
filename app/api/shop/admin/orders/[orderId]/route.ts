import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { sendStatusNotification } from "@/lib/shop/orderNotifications";

export const dynamic = "force-dynamic";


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
    sendStatusNotification(order, body.status).catch(() => {});
  }

  return NextResponse.json(updated);
}
