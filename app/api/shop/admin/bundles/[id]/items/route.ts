import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const { variant_id, quantity } = await req.json();
  const { data, error } = await db
    .from("shop_bundle_items")
    .insert({ bundle_id: params.id, variant_id, quantity: quantity ?? 1 })
    .select(`
      id, quantity,
      shop_product_variants(
        id, label, price_pesewas,
        shop_products(id, name, slug)
      )
    `)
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

  const { item_id } = await req.json();
  const { error } = await db
    .from("shop_bundle_items")
    .delete()
    .eq("id", item_id)
    .eq("bundle_id", params.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const updates: { id: string; quantity: number }[] = await req.json();
  const results = await Promise.all(
    updates.map(({ id, quantity }) =>
      db.from("shop_bundle_items")
        .update({ quantity })
        .eq("id", id)
        .eq("bundle_id", params.id)
    )
  );
  const errors = results.filter(r => r.error);
  if (errors.length) return NextResponse.json({ error: "Some updates failed" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
