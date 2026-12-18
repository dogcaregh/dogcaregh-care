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
    .from("shop_product_images")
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
    .from("shop_product_images")
    .insert({ ...body, product_id: params.id })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  // Reorder: body = [{ id, sort_order }, ...]
  const updates: { id: string; sort_order: number }[] = await req.json();
  const results = await Promise.all(
    updates.map(({ id, sort_order }) =>
      db
        .from("shop_product_images")
        .update({ sort_order })
        .eq("id", id)
        .eq("product_id", params.id)
        .select("id, sort_order")
        .single()
    )
  );

  const errors = results.filter(r => r.error);
  if (errors.length) return NextResponse.json({ error: "Some updates failed" }, { status: 500 });
  return NextResponse.json(results.map(r => r.data));
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { ok, db } = await requireAdmin();
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const { imageId } = await req.json() as { imageId: string };
  if (!imageId) return NextResponse.json({ error: "imageId required" }, { status: 400 });

  const { error } = await db
    .from("shop_product_images")
    .delete()
    .eq("id", imageId)
    .eq("product_id", params.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
