import { NextRequest, NextResponse } from "next/server";
import { serviceDb } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const ref   = req.nextUrl.searchParams.get("ref")?.trim().toUpperCase();

  if (!email || !ref) {
    return NextResponse.json({ error: "Email and order reference are required" }, { status: 400 });
  }

  const db = serviceDb();
  const { data: order } = await db
    .from("shop_orders")
    .select(`
      id, order_ref, status, subtotal_pesewas, delivery_fee_pesewas, total_pesewas,
      created_at, paid_at, customer_name, neighbourhood,
      shop_order_items(name_snapshot, label_snapshot, quantity, unit_price_pesewas, line_total_pesewas)
    `)
    .eq("email", email)
    .eq("order_ref", ref)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "No order found with those details. Check your email and reference number." }, { status: 404 });
  }

  return NextResponse.json({ order });
}
