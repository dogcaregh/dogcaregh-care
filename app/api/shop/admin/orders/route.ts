import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";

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
