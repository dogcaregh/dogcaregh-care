import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const db = createServerSupabaseClient();
  const { data, error } = await db
    .from("shop_products")
    .select(`
      *,
      shop_brands(id, slug, name),
      shop_categories(id, slug, name, attribute_schema),
      shop_product_variants(*, sort_order),
      shop_product_images(*, sort_order),
      shop_food_profiles(*)
    `)
    .eq("slug", params.slug)
    .eq("status", "active")
    .single();

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Sort variants and images
  if (Array.isArray(data.shop_product_variants)) {
    data.shop_product_variants.sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order);
  }
  if (Array.isArray(data.shop_product_images)) {
    data.shop_product_images.sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order);
  }

  return NextResponse.json(data);
}
