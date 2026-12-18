// ── Enums / union types ──────────────────────────────────────

export type ShopProductType = "food" | "gear" | "bundle_only";
export type ShopProductStatus = "draft" | "active" | "archived";
export type ShopVariantAvailability = "in_stock" | "on_order" | "unavailable";
export type ShopBundleKind = "curated" | "planner" | "starter_kit";
export type ShopPricingMode = "sum_minus_pct" | "fixed";
export type ShopOrderStatus =
  | "pending_payment"
  | "paid"
  | "packed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "refunded";
export type ShopBatchStatus = "open" | "closed" | "purchasing" | "out_for_delivery" | "done";
export type ShopReminderStatus = "scheduled" | "sent" | "skipped" | "stopped";
export type ShopReminderChannel = "email" | "whatsapp" | "sms";
export type ShopSizeClass = "toy" | "small" | "medium" | "large" | "giant";
export type ShopFoodForm = "dry" | "wet" | "raw" | "freeze_dried" | "dehydrated" | "topping";
export type ShopDeliverySlotName = "wednesday" | "sunday";

// ── Attribute schema (category field definitions) ────────────

export interface AttributeSchemaField {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "multi-select" | "boolean";
  options?: string[];
  required?: boolean;
}

// ── Feeding guide entry ──────────────────────────────────────

export interface FeedingGuideEntry {
  weight_min_kg: number;
  weight_max_kg: number;
  life_stage: "puppy" | "adult" | "senior";
  grams_per_day_min: number;
  grams_per_day_max: number;
}

// ── Table row types ──────────────────────────────────────────

export interface ShopCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  hero_image: string | null;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
  attribute_schema: AttributeSchemaField[];
  created_at: string;
}

export interface ShopBrand {
  id: string;
  slug: string;
  name: string;
  logo: string | null;
  created_at: string;
}

export interface ShopProduct {
  id: string;
  slug: string;
  name: string;
  category_id: string;
  brand_id: string | null;
  product_type: ShopProductType;
  short_desc: string | null;
  long_desc: string | null;
  attributes: Record<string, unknown>;
  allergen_tags: string[];
  life_stages: string[];
  size_classes: string[];
  is_featured: boolean;
  status: ShopProductStatus;
  seo_title: string | null;
  seo_desc: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShopProductVariant {
  id: string;
  product_id: string;
  sku: string | null;
  label: string;
  price_pesewas: number;
  compare_at_pesewas: number | null;
  cost_pesewas: number | null;
  weight_kg: number | null;
  net_qty_g: number | null;
  availability: ShopVariantAvailability;
  stock_qty: number | null;
  sort_order: number;
  is_default: boolean;
  created_at: string;
}

export interface ShopProductImage {
  id: string;
  product_id: string;
  variant_id: string | null;
  storage_path: string;
  alt: string;
  sort_order: number;
  is_lifestyle: boolean;
  created_at: string;
}

export interface ShopFoodProfile {
  product_id: string;
  food_form: ShopFoodForm;
  kcal_per_kg: number;
  protein_pct: number | null;
  fat_pct: number | null;
  fibre_pct: number | null;
  moisture_pct: number | null;
  main_protein: string | null;
  feeding_guide: FeedingGuideEntry[];
  updated_at: string;
}

export interface ShopBreed {
  id: string;
  name: string;
  aliases: string[];
  size_class: ShopSizeClass;
  adult_weight_min_kg: number;
  adult_weight_max_kg: number;
  is_mixed: boolean;
  created_at: string;
}

export interface ShopAllergen {
  id: string;
  slug: string;
  label: string;
}

export interface ShopGrowthCurveEntry {
  id: string;
  size_class: ShopSizeClass;
  age_months: number;
  pct_of_adult_weight: number;
}

export interface ShopFeedsPerDayRule {
  id: string;
  age_min_months: number;
  age_max_months: number | null;
  feeds_per_day: number;
}

export interface ShopDietPlan {
  id: string;
  user_id: string | null;
  dog_name: string;
  breed_id: string | null;
  age_months: number;
  allergen_ids: string[];
  est_weight_min_kg: number | null;
  est_weight_max_kg: number | null;
  feeds_per_day: number;
  daily_grams: number;
  monthly_grams: number;
  recommended_items: RecommendedBundleItem[];
  bundle_price_pesewas: number | null;
  created_at: string;
}

export interface RecommendedBundleItem {
  variant_id: string;
  product_id: string;
  product_name: string;
  variant_label: string;
  quantity: number;
  unit_price_pesewas: number;
}

export interface ShopBundle {
  id: string;
  slug: string;
  name: string;
  kind: ShopBundleKind;
  description: string | null;
  hero_image: string | null;
  pricing_mode: ShopPricingMode;
  discount_pct: number;
  fixed_price_pesewas: number | null;
  is_active: boolean;
  created_at: string;
}

export interface ShopBundleItem {
  id: string;
  bundle_id: string;
  variant_id: string;
  quantity: number;
}

export interface ShopDeliveryZone {
  id: string;
  name: string;
  neighbourhoods: string[];
  fee_pesewas: number;
  free_over_pesewas: number | null;
  is_active: boolean;
  sort_order: number;
}

export interface DeliveryCutoffRule {
  slot: ShopDeliverySlotName;
  delivery_weekday: number;
  cutoff_weekday: number;
  cutoff_time: string;
}

export interface ShopDeliverySettings {
  id: string;
  cutoffs: DeliveryCutoffRule[];
  blackout_dates: string[];
  activity_factors: Record<string, number>;
  wet_mix_ratio: number;
  reminder_days_after_delivery: number;
}

export interface ShopDeliveryBatch {
  id: string;
  delivery_date: string;
  slot: ShopDeliverySlotName;
  cutoff_at: string;
  status: ShopBatchStatus;
  created_at: string;
}

export interface ShopOrder {
  id: string;
  order_ref: string;
  user_id: string | null;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  neighbourhood: string;
  zone_id: string | null;
  delivery_batch_id: string | null;
  subtotal_pesewas: number;
  delivery_fee_pesewas: number;
  total_pesewas: number;
  status: ShopOrderStatus;
  paystack_reference: string | null;
  paid_at: string | null;
  reminder_opt_in: boolean;
  reminder_channel: ShopReminderChannel;
  terms_version: string;
  notes: string | null;
  created_at: string;
}

export interface ShopOrderItem {
  id: string;
  order_id: string;
  variant_id: string | null;
  bundle_id: string | null;
  name_snapshot: string;
  label_snapshot: string;
  unit_price_pesewas: number;
  quantity: number;
  line_total_pesewas: number;
}

export interface ShopReorderReminder {
  id: string;
  order_id: string;
  contact: string;
  channel: ShopReminderChannel;
  due_date: string;
  status: ShopReminderStatus;
  sent_at: string | null;
  created_at: string;
}

// ── Cart (client-side) ───────────────────────────────────────

export interface CartLineItem {
  type: "variant" | "bundle";
  variantId?: string;
  bundleId?: string;
  productName: string;
  variantLabel: string;
  quantity: number;
  unitPricePesewas: number;
  imageUrl?: string;
  bundleItems?: CartBundleItem[];
}

export interface CartBundleItem {
  variantId: string;
  productName: string;
  variantLabel: string;
  quantity: number;
}

export interface Cart {
  items: CartLineItem[];
  deliverySlot: DeliverySlot | null;
}

// ── Delivery slot (returned by getNextDeliverySlot) ──────────

export interface DeliverySlot {
  date: string;
  slot: ShopDeliverySlotName;
  cutoff: Date;
}

// ── Product card (storefront view) ───────────────────────────

export interface ShopProductCard {
  id: string;
  slug: string;
  name: string;
  short_desc: string | null;
  is_featured: boolean;
  allergen_tags: string[];
  life_stages: string[];
  size_classes: string[];
  default_variant: Pick<ShopProductVariant, "id" | "label" | "price_pesewas" | "compare_at_pesewas" | "availability">;
  hero_image: string | null;
}
