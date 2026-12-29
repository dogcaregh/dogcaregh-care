import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { serviceDb } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const authDb = createServerSupabaseClient();
  const { data: { user } } = await authDb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = serviceDb();
  const { data: order } = await db
    .from("shop_orders")
    .select(`
      id, order_ref, status, created_at, paid_at,
      customer_name, phone, email, address, neighbourhood,
      subtotal_pesewas, delivery_fee_pesewas, total_pesewas,
      delivery_batch_id,
      shop_order_items(name_snapshot, label_snapshot, quantity, unit_price_pesewas, line_total_pesewas)
    `)
    .eq("id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  let deliveryDate: string | null = null;
  if (order.delivery_batch_id) {
    const { data: batch } = await db
      .from("shop_delivery_batches")
      .select("delivery_date")
      .eq("id", order.delivery_batch_id)
      .single();
    deliveryDate = batch?.delivery_date ?? null;
  }

  return NextResponse.json({ order: { ...order, delivery_date: deliveryDate } });
}
