import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { sendStatusNotification } from "@/lib/shop/orderNotifications";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const p      = req.nextUrl.searchParams;
  const status = p.get("status") ?? "";
  const q      = p.get("q") ?? "";
  const limit  = Math.min(50, Number(p.get("limit") ?? "30"));
  const offset = Number(p.get("offset") ?? "0");

  let query = db
    .from("shop_orders")
    .select(
      "id, order_ref, customer_name, email, phone, neighbourhood, status, subtotal_pesewas, delivery_fee_pesewas, total_pesewas, created_at, paid_at, delivery_batch_id",
      { count: "exact" },
    );

  if (status) query = query.eq("status", status);
  if (q)      query = query.or(`order_ref.ilike.%${q}%,customer_name.ilike.%${q}%,email.ilike.%${q}%`);

  query = query
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, count, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ orders: data ?? [], total: count ?? 0 });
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

export async function PATCH(req: NextRequest) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json() as { ids: string[]; status: string };
  const { ids, status: newStatus } = body;

  if (!Array.isArray(ids) || ids.length === 0 || !newStatus) {
    return NextResponse.json({ error: "ids and status required" }, { status: 400 });
  }

  const { data: orders } = await db
    .from("shop_orders")
    .select("id, order_ref, customer_name, email, phone, user_id, reminder_channel, total_pesewas, status, delivery_batch_id")
    .in("id", ids);

  if (!orders?.length) return NextResponse.json({ updated: 0, skipped: ids.length });

  const eligible = orders.filter(o => (ALLOWED_TRANSITIONS[o.status] ?? []).includes(newStatus));
  const skipped  = orders.length - eligible.length;

  if (eligible.length > 0) {
    await db
      .from("shop_orders")
      .update({ status: newStatus })
      .in("id", eligible.map(o => o.id));

    // Fire notifications in parallel, ignore individual failures
    await Promise.allSettled(eligible.map(o => sendStatusNotification(o, newStatus)));
  }

  return NextResponse.json({ updated: eligible.length, skipped });
}
