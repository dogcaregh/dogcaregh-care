import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = createServerSupabaseClient();
  const { data, error } = await db
    .from("shop_bundles")
    .select(`
      id, slug, name, kind, short_desc, hero_image,
      pricing_mode, discount_pct, fixed_price_pesewas,
      shop_bundle_items(
        id, quantity,
        shop_product_variants(
          id, label, price_pesewas,
          shop_products(id, name, slug,
            shop_product_images(storage_path, alt, sort_order, is_lifestyle)
          )
        )
      )
    `)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}
