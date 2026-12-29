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

  const { data: order } = await serviceDb()
    .from("shop_orders")
    .select(`
      id, order_ref, status, created_at, paid_at,
      customer_name, phone, email, address, neighbourhood,
      subtotal_pesewas, delivery_fee_pesewas, total_pesewas,
      shop_order_items(name_snapshot, label_snapshot, quantity, unit_price_pesewas, line_total_pesewas)
    `)
    .eq("id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  return NextResponse.json({ order });
}
