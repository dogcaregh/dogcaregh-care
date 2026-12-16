import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = createServerSupabaseClient();
  const { data } = await db
    .from("shop_delivery_zones")
    .select("id, name, neighbourhoods, fee_pesewas")
    .eq("is_active", true)
    .order("sort_order");
  return NextResponse.json(data ?? []);
}
