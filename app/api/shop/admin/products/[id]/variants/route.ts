import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const { data, error } = await db
    .from("shop_product_variants")
    .select("*")
    .eq("product_id", params.id)
    .order("sort_order");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const body = await req.json();
  const { data, error } = await db
    .from("shop_product_variants")
    .insert({ ...body, product_id: params.id })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const { variantId } = await req.json();
  const { error } = await db
    .from("shop_product_variants")
    .delete()
    .eq("id", variantId)
    .eq("product_id", params.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  // Bulk update: body = [{ id, ...fields }, ...]
  const updates: { id: string; [key: string]: unknown }[] = await req.json();
  const results = await Promise.all(
    updates.map(({ id, ...fields }) =>
      db
        .from("shop_product_variants")
        .update(fields)
        .eq("id", id)
        .eq("product_id", params.id)
        .select()
        .single()
    )
  );

  const errors = results.filter(r => r.error);
  if (errors.length) return NextResponse.json({ error: "Some updates failed" }, { status: 500 });
  return NextResponse.json(results.map(r => r.data));
}
