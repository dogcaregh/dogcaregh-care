import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { serviceDb } from "@/lib/require-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { paystackInit } from "@/lib/shop/paystack";

export const dynamic = "force-dynamic";

const DEFAULT_DELIVERY_FEE = 5000; // GHS 50 fallback
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

interface CartItemInput {
  type: "variant" | "bundle";
  variantId?: string;
  bundleId?: string;
  productName: string;
  variantLabel: string;
  quantity: number;
}

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    customerName: string;
    phone: string;
    email: string;
    address: string;
    neighbourhood: string;
    reminderOptIn: boolean;
    reminderChannel: string;
    cartItems: CartItemInput[];
  };

  const { customerName, phone, email, address, neighbourhood, reminderOptIn, reminderChannel, cartItems } = body;

  if (!customerName?.trim() || !phone?.trim() || !email?.trim() || !address?.trim() || !neighbourhood?.trim()) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const svcDb = serviceDb();
  const anonDb = createServerSupabaseClient();

  // ── Zone lookup ──────────────────────────────────────────────
  const { data: zone } = await anonDb
    .from("shop_delivery_zones")
    .select("id, fee_pesewas")
    .eq("is_active", true)
    .contains("neighbourhoods", [neighbourhood])
    .maybeSingle();
  const deliveryFee = zone?.fee_pesewas ?? DEFAULT_DELIVERY_FEE;

  // ── Server-side price verification ───────────────────────────
  const variantIds  = cartItems.filter(i => i.type === "variant" && i.variantId).map(i => i.variantId!);
  const bundleIds   = cartItems.filter(i => i.type === "bundle"  && i.bundleId).map(i => i.bundleId!);

  const [variantsRes, bundlesRes] = await Promise.all([
    variantIds.length > 0
      ? svcDb.from("shop_product_variants").select("id, price_pesewas, availability, product_id").in("id", variantIds)
      : Promise.resolve({ data: [] }),
    bundleIds.length > 0
      ? svcDb.from("shop_bundles").select(`
          id, pricing_mode, discount_pct, fixed_price_pesewas, is_active,
          shop_bundle_items(quantity, shop_product_variants(id, price_pesewas))
        `).in("id", bundleIds).eq("is_active", true)
      : Promise.resolve({ data: [] }),
  ]);

  const variantMap = new Map(
    ((variantsRes.data ?? []) as Array<{ id: string; price_pesewas: number; availability: string }>)
      .map(v => [v.id, v])
  );

  function bundlePrice(b: {
    pricing_mode: string;
    discount_pct: number | null;
    fixed_price_pesewas: number | null;
    shop_bundle_items: Array<{ quantity: number; shop_product_variants: { price_pesewas: number } | null }>;
  }): number {
    if (b.pricing_mode === "fixed" && b.fixed_price_pesewas != null) return b.fixed_price_pesewas;
    const sum = b.shop_bundle_items.reduce(
      (acc, i) => acc + (i.shop_product_variants?.price_pesewas ?? 0) * i.quantity,
      0,
    );
    return Math.round(sum * (1 - (b.discount_pct ?? 0) / 100));
  }

  type BundleRow = {
    id: string;
    pricing_mode: string;
    discount_pct: number | null;
    fixed_price_pesewas: number | null;
    is_active: boolean;
    shop_bundle_items: Array<{ quantity: number; shop_product_variants: { price_pesewas: number } | null }>;
  };
  const bundleMap = new Map(
    (bundlesRes.data as unknown as BundleRow[] ?? []).map(b => [b.id, b])
  );

  // Build verified order items
  const orderItems: Array<{
    variant_id?: string;
    bundle_id?: string;
    name_snapshot: string;
    label_snapshot: string;
    unit_price_pesewas: number;
    quantity: number;
    line_total_pesewas: number;
  }> = [];

  for (const item of cartItems) {
    if (item.type === "variant") {
      const v = variantMap.get(item.variantId ?? "");
      if (!v || v.availability === "unavailable") {
        return NextResponse.json({ error: `${item.productName} is not available` }, { status: 422 });
      }
      const qty = Math.max(1, Math.floor(item.quantity));
      orderItems.push({
        variant_id:         item.variantId,
        name_snapshot:      item.productName,
        label_snapshot:     item.variantLabel,
        unit_price_pesewas: v.price_pesewas,
        quantity:           qty,
        line_total_pesewas: v.price_pesewas * qty,
      });
    } else if (item.type === "bundle") {
      const b = bundleMap.get(item.bundleId ?? "");
      if (!b) {
        return NextResponse.json({ error: `${item.productName} is not available` }, { status: 422 });
      }
      const price = bundlePrice(b);
      const qty = Math.max(1, Math.floor(item.quantity));
      orderItems.push({
        bundle_id:          item.bundleId,
        name_snapshot:      item.productName,
        label_snapshot:     item.variantLabel,
        unit_price_pesewas: price,
        quantity:           qty,
        line_total_pesewas: price * qty,
      });
    }
  }

  const subtotal   = orderItems.reduce((s, i) => s + i.line_total_pesewas, 0);
  const totalPesewas = subtotal + deliveryFee;

  // ── Create order ──────────────────────────────────────────────
  const orderId    = crypto.randomUUID();
  const { data: refData } = await svcDb.rpc("next_shop_order_ref");
  const orderRef   = (refData as string | null) ?? `DCG-SHOP-${Date.now()}`;
  const paystackRef = `dcgshop_${orderId}_${Date.now()}`;

  // Check if logged-in user
  const { data: { user } } = await createServerSupabaseClient().auth.getUser();

  const { error: orderErr } = await svcDb.from("shop_orders").insert({
    id:                   orderId,
    order_ref:            orderRef,
    user_id:              user?.id ?? null,
    customer_name:        customerName.trim(),
    phone:                phone.trim(),
    email:                email.trim().toLowerCase(),
    address:              address.trim(),
    neighbourhood:        neighbourhood.trim(),
    zone_id:              zone?.id ?? null,
    subtotal_pesewas:     subtotal,
    delivery_fee_pesewas: deliveryFee,
    total_pesewas:        totalPesewas,
    status:               "pending_payment",
    paystack_reference:   paystackRef,
    reminder_opt_in:      reminderOptIn ?? false,
    reminder_channel:     (reminderChannel === "whatsapp" ? "whatsapp" : "email") as string,
    terms_version:        "v1",
  });

  if (orderErr) {
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }

  await svcDb.from("shop_order_items").insert(
    orderItems.map(i => ({ ...i, order_id: orderId }))
  );

  // ── Init Paystack ─────────────────────────────────────────────
  try {
    const paystack = await paystackInit({
      email:        email.trim().toLowerCase(),
      amountPesewas: totalPesewas,
      reference:    paystackRef,
      callbackUrl:  `${SITE_URL}/api/shop/checkout/verify`,
      metadata:     { order_id: orderId, source: "shop" },
    });

    return NextResponse.json({
      orderId,
      orderRef,
      paystackUrl: paystack.authorizationUrl,
    });
  } catch (err) {
    // Clean up order if Paystack init fails
    await svcDb.from("shop_orders").delete().eq("id", orderId);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
