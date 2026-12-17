import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import type { ShopBatchStatus } from "@/types/shop";

export const dynamic = "force-dynamic";

const VALID_STATUSES: ShopBatchStatus[] = [
  "open",
  "closed",
  "purchasing",
  "out_for_delivery",
  "done",
];

export async function GET(
  _req: NextRequest,
  { params }: { params: { batchId: string } },
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await db
    .from("shop_delivery_batches")
    .select("*")
    .eq("id", params.batchId)
    .single();
  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: orders } = await db
    .from("shop_orders")
    .select("id, order_ref, customer_name, neighbourhood, status, total_pesewas")
    .eq("delivery_batch_id", params.batchId)
    .order("created_at");

  return NextResponse.json({ ...data, orders: orders ?? [] });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { batchId: string } },
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { status } = (await req.json()) as { status: ShopBatchStatus };
  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const { data, error } = await db
    .from("shop_delivery_batches")
    .update({ status })
    .eq("id", params.batchId)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Not found" }, { status: 500 });
  }

  return NextResponse.json(data);
}
