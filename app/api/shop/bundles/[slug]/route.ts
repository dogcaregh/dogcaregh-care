import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const db = createServerSupabaseClient();
  const { data, error } = await db
    .from("shop_bundles")
    .select(`
      *,
      shop_bundle_items(
        id, quantity, sort_order,
        shop_product_variants(
          id, label, price_pesewas, compare_at_pesewas, availability, weight_kg,
          shop_products(
            id, name, slug, short_desc, allergen_tags, life_stages,
            shop_product_images(storage_path, alt, sort_order, is_lifestyle),
            shop_brands(name)
          )
        )
      )
    `)
    .eq("slug", params.slug)
    .eq("is_active", true)
    .single();

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}
