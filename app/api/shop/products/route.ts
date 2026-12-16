import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categorySlug = searchParams.get("category");
  const lifeStage = searchParams.get("life_stage");
  const sizeClass = searchParams.get("size_class");
  const allergenFree = searchParams.get("allergen_free"); // comma-separated slugs to exclude
  const featured = searchParams.get("featured");
  const q = searchParams.get("q");
  const limit = Math.min(Number(searchParams.get("limit") ?? "40"), 100);
  const offset = Number(searchParams.get("offset") ?? "0");

  const db = createServerSupabaseClient();

  let query = db
    .from("shop_products")
    .select(`
      id, slug, name, short_desc, is_featured, allergen_tags, life_stages, size_classes, product_type,
      shop_brands(id, name),
      shop_categories!inner(id, slug, name),
      shop_product_variants(id, label, price_pesewas, compare_at_pesewas, availability, is_default, sort_order),
      shop_product_images(id, storage_path, alt, sort_order, is_lifestyle, variant_id)
    `, { count: "exact" })
    .eq("status", "active")
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (categorySlug) {
    query = query.eq("shop_categories.slug", categorySlug);
  }
  if (lifeStage) {
    query = query.contains("life_stages", [lifeStage]);
  }
  if (sizeClass) {
    query = query.contains("size_classes", [sizeClass]);
  }
  if (featured === "true") {
    query = query.eq("is_featured", true);
  }
  if (q) {
    query = query.ilike("name", `%${q}%`);
  }

  const { data, error, count } = await query;

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Filter allergen-free client-side (array overlap in Supabase requires @> which excludes not contains)
  let products = data ?? [];
  if (allergenFree) {
    const excluded = allergenFree.split(",").map(s => s.trim()).filter(Boolean);
    products = products.filter((p: { allergen_tags: string[] }) =>
      !excluded.some(e => p.allergen_tags.includes(e))
    );
  }

  return NextResponse.json({ products, total: count ?? 0 });
}
