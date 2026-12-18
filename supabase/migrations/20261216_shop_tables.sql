-- ============================================================
-- DogCareGH Shop — All tables + RLS
-- Run in Supabase Dashboard → SQL Editor
-- All objects prefixed shop_. No existing tables touched.
-- Fully idempotent: safe to re-run against an existing DB.
-- ============================================================


-- ── Catalogue ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_categories (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             TEXT        NOT NULL UNIQUE,
  name             TEXT        NOT NULL,
  description      TEXT,
  hero_image       TEXT,
  parent_id        UUID        REFERENCES public.shop_categories(id),
  sort_order       SMALLINT    NOT NULL DEFAULT 0,
  is_active        BOOLEAN     NOT NULL DEFAULT true,
  attribute_schema JSONB       NOT NULL DEFAULT '[]',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_categories_slug    ON public.shop_categories (slug);
CREATE INDEX IF NOT EXISTS idx_shop_categories_active  ON public.shop_categories (is_active, sort_order);

ALTER TABLE public.shop_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_categories_public_read" ON public.shop_categories;
CREATE POLICY "shop_categories_public_read" ON public.shop_categories
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "shop_categories_admin_all" ON public.shop_categories;
CREATE POLICY "shop_categories_admin_all" ON public.shop_categories
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Brands ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_brands (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug       TEXT        NOT NULL UNIQUE,
  name       TEXT        NOT NULL,
  logo       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.shop_brands ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_brands_public_read" ON public.shop_brands;
CREATE POLICY "shop_brands_public_read" ON public.shop_brands
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_brands_admin_all" ON public.shop_brands;
CREATE POLICY "shop_brands_admin_all" ON public.shop_brands
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Products ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_products (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          TEXT        NOT NULL UNIQUE,
  name          TEXT        NOT NULL,
  category_id   UUID        NOT NULL REFERENCES public.shop_categories(id),
  brand_id      UUID        REFERENCES public.shop_brands(id),
  product_type  TEXT        NOT NULL DEFAULT 'food'
                              CHECK (product_type IN ('food', 'gear', 'bundle_only')),
  short_desc    TEXT,
  long_desc     TEXT,
  attributes    JSONB       NOT NULL DEFAULT '{}',
  allergen_tags TEXT[]      NOT NULL DEFAULT '{}',
  life_stages   TEXT[]      NOT NULL DEFAULT '{}',
  size_classes  TEXT[]      NOT NULL DEFAULT '{}',
  is_featured   BOOLEAN     NOT NULL DEFAULT false,
  status        TEXT        NOT NULL DEFAULT 'draft'
                              CHECK (status IN ('draft', 'active', 'archived')),
  seo_title     TEXT,
  seo_desc      TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_products_slug       ON public.shop_products (slug);
CREATE INDEX IF NOT EXISTS idx_shop_products_category   ON public.shop_products (category_id, status);
CREATE INDEX IF NOT EXISTS idx_shop_products_featured   ON public.shop_products (is_featured, status);

ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_products_public_read" ON public.shop_products;
CREATE POLICY "shop_products_public_read" ON public.shop_products
  FOR SELECT USING (status = 'active');

DROP POLICY IF EXISTS "shop_products_admin_all" ON public.shop_products;
CREATE POLICY "shop_products_admin_all" ON public.shop_products
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Product Variants ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_product_variants (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id       UUID        NOT NULL REFERENCES public.shop_products(id) ON DELETE CASCADE,
  sku              TEXT        UNIQUE,
  label            TEXT        NOT NULL,
  price_pesewas    INTEGER     NOT NULL CHECK (price_pesewas >= 0),
  compare_at_pesewas INTEGER,
  cost_pesewas     INTEGER,
  weight_kg        NUMERIC(8,3),
  net_qty_g        INTEGER,
  availability     TEXT        NOT NULL DEFAULT 'in_stock'
                                 CHECK (availability IN ('in_stock', 'on_order', 'unavailable')),
  stock_qty        INTEGER,
  sort_order       SMALLINT    NOT NULL DEFAULT 0,
  is_default       BOOLEAN     NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_variants_product ON public.shop_product_variants (product_id, sort_order);

ALTER TABLE public.shop_product_variants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_variants_public_read" ON public.shop_product_variants;
CREATE POLICY "shop_variants_public_read" ON public.shop_product_variants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.shop_products p
      WHERE p.id = product_id AND p.status = 'active'
    )
  );

DROP POLICY IF EXISTS "shop_variants_admin_all" ON public.shop_product_variants;
CREATE POLICY "shop_variants_admin_all" ON public.shop_product_variants
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Product Images ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_product_images (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id   UUID        NOT NULL REFERENCES public.shop_products(id) ON DELETE CASCADE,
  variant_id   UUID        REFERENCES public.shop_product_variants(id) ON DELETE SET NULL,
  storage_path TEXT        NOT NULL,
  alt          TEXT        NOT NULL DEFAULT '',
  sort_order   SMALLINT    NOT NULL DEFAULT 0,
  is_lifestyle BOOLEAN     NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_images_product ON public.shop_product_images (product_id, sort_order);

ALTER TABLE public.shop_product_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_images_public_read" ON public.shop_product_images;
CREATE POLICY "shop_images_public_read" ON public.shop_product_images
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_images_admin_all" ON public.shop_product_images;
CREATE POLICY "shop_images_admin_all" ON public.shop_product_images
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Food Profiles (food products only) ───────────────────────

CREATE TABLE IF NOT EXISTS public.shop_food_profiles (
  product_id    UUID        PRIMARY KEY REFERENCES public.shop_products(id) ON DELETE CASCADE,
  food_form     TEXT        NOT NULL CHECK (food_form IN ('dry', 'wet')),
  kcal_per_kg   INTEGER     NOT NULL CHECK (kcal_per_kg > 0),
  protein_pct   NUMERIC(5,2),
  fat_pct       NUMERIC(5,2),
  main_protein  TEXT,
  feeding_guide JSONB       NOT NULL DEFAULT '[]',
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.shop_food_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_food_profiles_public_read" ON public.shop_food_profiles;
CREATE POLICY "shop_food_profiles_public_read" ON public.shop_food_profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.shop_products p
      WHERE p.id = product_id AND p.status = 'active'
    )
  );

DROP POLICY IF EXISTS "shop_food_profiles_admin_all" ON public.shop_food_profiles;
CREATE POLICY "shop_food_profiles_admin_all" ON public.shop_food_profiles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Planner: Breeds ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_breeds (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 TEXT        NOT NULL UNIQUE,
  aliases              TEXT[]      NOT NULL DEFAULT '{}',
  size_class           TEXT        NOT NULL
                                     CHECK (size_class IN ('toy', 'small', 'medium', 'large', 'giant')),
  adult_weight_min_kg  NUMERIC(6,2) NOT NULL,
  adult_weight_max_kg  NUMERIC(6,2) NOT NULL,
  is_mixed             BOOLEAN     NOT NULL DEFAULT false,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_breeds_name ON public.shop_breeds (name);

ALTER TABLE public.shop_breeds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_breeds_public_read" ON public.shop_breeds;
CREATE POLICY "shop_breeds_public_read" ON public.shop_breeds
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_breeds_admin_all" ON public.shop_breeds;
CREATE POLICY "shop_breeds_admin_all" ON public.shop_breeds
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Planner: Allergens ───────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_allergens (
  id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug  TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL
);

ALTER TABLE public.shop_allergens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_allergens_public_read" ON public.shop_allergens;
CREATE POLICY "shop_allergens_public_read" ON public.shop_allergens
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_allergens_admin_all" ON public.shop_allergens;
CREATE POLICY "shop_allergens_admin_all" ON public.shop_allergens
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Planner: Growth Curve ────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_growth_curve (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  size_class          TEXT        NOT NULL
                                    CHECK (size_class IN ('toy', 'small', 'medium', 'large', 'giant')),
  age_months          SMALLINT    NOT NULL CHECK (age_months >= 0),
  pct_of_adult_weight NUMERIC(5,2) NOT NULL CHECK (pct_of_adult_weight BETWEEN 1 AND 100),
  UNIQUE (size_class, age_months)
);

ALTER TABLE public.shop_growth_curve ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_growth_curve_public_read" ON public.shop_growth_curve;
CREATE POLICY "shop_growth_curve_public_read" ON public.shop_growth_curve
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_growth_curve_admin_all" ON public.shop_growth_curve;
CREATE POLICY "shop_growth_curve_admin_all" ON public.shop_growth_curve
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Planner: Feeds Per Day Rules ─────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_feeds_per_day_rules (
  id              UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
  age_min_months  SMALLINT NOT NULL CHECK (age_min_months >= 0),
  age_max_months  SMALLINT,
  feeds_per_day   SMALLINT NOT NULL CHECK (feeds_per_day > 0)
);

ALTER TABLE public.shop_feeds_per_day_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_feeds_rules_public_read" ON public.shop_feeds_per_day_rules;
CREATE POLICY "shop_feeds_rules_public_read" ON public.shop_feeds_per_day_rules
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_feeds_rules_admin_all" ON public.shop_feeds_per_day_rules;
CREATE POLICY "shop_feeds_rules_admin_all" ON public.shop_feeds_per_day_rules
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Planner: Diet Plans ──────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_diet_plans (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID        REFERENCES public.users(id) ON DELETE SET NULL,
  dog_name             TEXT        NOT NULL,
  breed_id             UUID        REFERENCES public.shop_breeds(id),
  age_months           SMALLINT    NOT NULL,
  allergen_ids         UUID[]      NOT NULL DEFAULT '{}',
  est_weight_min_kg    NUMERIC(6,2),
  est_weight_max_kg    NUMERIC(6,2),
  feeds_per_day        SMALLINT    NOT NULL,
  daily_grams          INTEGER     NOT NULL,
  monthly_grams        INTEGER     NOT NULL,
  recommended_items    JSONB       NOT NULL DEFAULT '[]',
  bundle_price_pesewas INTEGER,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_diet_plans_user ON public.shop_diet_plans (user_id, created_at DESC);

ALTER TABLE public.shop_diet_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_diet_plans_owner_read" ON public.shop_diet_plans;
CREATE POLICY "shop_diet_plans_owner_read" ON public.shop_diet_plans
  FOR SELECT USING (user_id IS NULL OR user_id = auth.uid());

DROP POLICY IF EXISTS "shop_diet_plans_insert" ON public.shop_diet_plans;
CREATE POLICY "shop_diet_plans_insert" ON public.shop_diet_plans
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "shop_diet_plans_admin_all" ON public.shop_diet_plans;
CREATE POLICY "shop_diet_plans_admin_all" ON public.shop_diet_plans
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Bundles ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_bundles (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                 TEXT        NOT NULL UNIQUE,
  name                 TEXT        NOT NULL,
  kind                 TEXT        NOT NULL DEFAULT 'curated'
                                     CHECK (kind IN ('curated', 'planner', 'starter_kit')),
  description          TEXT,
  hero_image           TEXT,
  pricing_mode         TEXT        NOT NULL DEFAULT 'sum_minus_pct'
                                     CHECK (pricing_mode IN ('sum_minus_pct', 'fixed')),
  discount_pct         NUMERIC(5,2) NOT NULL DEFAULT 0
                                     CHECK (discount_pct BETWEEN 0 AND 100),
  fixed_price_pesewas  INTEGER,
  is_active            BOOLEAN     NOT NULL DEFAULT true,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_bundles_slug   ON public.shop_bundles (slug);
CREATE INDEX IF NOT EXISTS idx_shop_bundles_active ON public.shop_bundles (is_active, kind);

ALTER TABLE public.shop_bundles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_bundles_public_read" ON public.shop_bundles;
CREATE POLICY "shop_bundles_public_read" ON public.shop_bundles
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "shop_bundles_admin_all" ON public.shop_bundles;
CREATE POLICY "shop_bundles_admin_all" ON public.shop_bundles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


CREATE TABLE IF NOT EXISTS public.shop_bundle_items (
  id         UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id  UUID     NOT NULL REFERENCES public.shop_bundles(id) ON DELETE CASCADE,
  variant_id UUID     NOT NULL REFERENCES public.shop_product_variants(id),
  quantity   SMALLINT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  UNIQUE (bundle_id, variant_id)
);

ALTER TABLE public.shop_bundle_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_bundle_items_public_read" ON public.shop_bundle_items;
CREATE POLICY "shop_bundle_items_public_read" ON public.shop_bundle_items
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_bundle_items_admin_all" ON public.shop_bundle_items;
CREATE POLICY "shop_bundle_items_admin_all" ON public.shop_bundle_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Delivery: Zones ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_delivery_zones (
  id                UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT     NOT NULL,
  neighbourhoods    TEXT[]   NOT NULL DEFAULT '{}',
  fee_pesewas       INTEGER  NOT NULL DEFAULT 0 CHECK (fee_pesewas >= 0),
  free_over_pesewas INTEGER,
  is_active         BOOLEAN  NOT NULL DEFAULT true,
  sort_order        SMALLINT NOT NULL DEFAULT 0
);

ALTER TABLE public.shop_delivery_zones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_zones_public_read" ON public.shop_delivery_zones;
CREATE POLICY "shop_zones_public_read" ON public.shop_delivery_zones
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "shop_zones_admin_all" ON public.shop_delivery_zones;
CREATE POLICY "shop_zones_admin_all" ON public.shop_delivery_zones
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Delivery: Settings (single row) ─────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_delivery_settings (
  id             UUID   PRIMARY KEY DEFAULT gen_random_uuid(),
  cutoffs        JSONB  NOT NULL DEFAULT '[]',
  blackout_dates DATE[] NOT NULL DEFAULT '{}',
  -- activity factors for kcal fallback (by life stage)
  activity_factors JSONB NOT NULL DEFAULT '{"puppy_0_3":3.0,"puppy_3_6":2.5,"puppy_6_12":2.0,"adult":1.6,"senior":1.4}',
  -- planner config
  wet_mix_ratio  NUMERIC(4,3) NOT NULL DEFAULT 0.3,
  reminder_days_after_delivery SMALLINT NOT NULL DEFAULT 25
);

ALTER TABLE public.shop_delivery_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_delivery_settings_public_read" ON public.shop_delivery_settings;
CREATE POLICY "shop_delivery_settings_public_read" ON public.shop_delivery_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "shop_delivery_settings_admin_all" ON public.shop_delivery_settings;
CREATE POLICY "shop_delivery_settings_admin_all" ON public.shop_delivery_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Delivery: Batches ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_delivery_batches (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_date DATE        NOT NULL,
  slot          TEXT        NOT NULL CHECK (slot IN ('wednesday', 'sunday')),
  cutoff_at     TIMESTAMPTZ NOT NULL,
  status        TEXT        NOT NULL DEFAULT 'open'
                              CHECK (status IN ('open', 'closed', 'purchasing', 'out_for_delivery', 'done')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (delivery_date)
);

CREATE INDEX IF NOT EXISTS idx_shop_batches_slot   ON public.shop_delivery_batches (slot, delivery_date);
CREATE INDEX IF NOT EXISTS idx_shop_batches_status ON public.shop_delivery_batches (status, delivery_date);

ALTER TABLE public.shop_delivery_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_batches_admin_all" ON public.shop_delivery_batches;
CREATE POLICY "shop_batches_admin_all" ON public.shop_delivery_batches
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Orders ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_orders (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_ref            TEXT        NOT NULL UNIQUE,
  user_id              UUID        REFERENCES public.users(id) ON DELETE SET NULL,
  customer_name        TEXT        NOT NULL,
  phone                TEXT        NOT NULL,
  email                TEXT        NOT NULL,
  address              TEXT        NOT NULL,
  neighbourhood        TEXT        NOT NULL,
  zone_id              UUID        REFERENCES public.shop_delivery_zones(id),
  delivery_batch_id    UUID        REFERENCES public.shop_delivery_batches(id),
  subtotal_pesewas     INTEGER     NOT NULL CHECK (subtotal_pesewas >= 0),
  delivery_fee_pesewas INTEGER     NOT NULL DEFAULT 0 CHECK (delivery_fee_pesewas >= 0),
  total_pesewas        INTEGER     NOT NULL CHECK (total_pesewas >= 0),
  status               TEXT        NOT NULL DEFAULT 'pending_payment'
                                     CHECK (status IN (
                                       'pending_payment','paid','packed',
                                       'out_for_delivery','delivered','cancelled','refunded'
                                     )),
  paystack_reference   TEXT,
  paid_at              TIMESTAMPTZ,
  reminder_opt_in      BOOLEAN     NOT NULL DEFAULT true,
  reminder_channel     TEXT        NOT NULL DEFAULT 'email'
                                     CHECK (reminder_channel IN ('email', 'whatsapp', 'sms')),
  terms_version        TEXT        NOT NULL DEFAULT 'v1',
  notes                TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_orders_ref     ON public.shop_orders (order_ref);
CREATE INDEX IF NOT EXISTS idx_shop_orders_user    ON public.shop_orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shop_orders_batch   ON public.shop_orders (delivery_batch_id, status);
CREATE INDEX IF NOT EXISTS idx_shop_orders_status  ON public.shop_orders (status, created_at DESC);

ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_orders_owner_read" ON public.shop_orders;
CREATE POLICY "shop_orders_owner_read" ON public.shop_orders
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "shop_orders_admin_all" ON public.shop_orders;
CREATE POLICY "shop_orders_admin_all" ON public.shop_orders
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Order Items ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_order_items (
  id                 UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id           UUID     NOT NULL REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  variant_id         UUID     REFERENCES public.shop_product_variants(id),
  bundle_id          UUID     REFERENCES public.shop_bundles(id),
  name_snapshot      TEXT     NOT NULL,
  label_snapshot     TEXT     NOT NULL,
  unit_price_pesewas INTEGER  NOT NULL CHECK (unit_price_pesewas >= 0),
  quantity           SMALLINT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  line_total_pesewas INTEGER  NOT NULL CHECK (line_total_pesewas >= 0)
);

CREATE INDEX IF NOT EXISTS idx_shop_order_items_order ON public.shop_order_items (order_id);

ALTER TABLE public.shop_order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_order_items_owner_read" ON public.shop_order_items;
CREATE POLICY "shop_order_items_owner_read" ON public.shop_order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.shop_orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "shop_order_items_admin_all" ON public.shop_order_items;
CREATE POLICY "shop_order_items_admin_all" ON public.shop_order_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Reorder Reminders ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_reorder_reminders (
  id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id  UUID        NOT NULL REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  contact   TEXT        NOT NULL,
  channel   TEXT        NOT NULL CHECK (channel IN ('email', 'whatsapp', 'sms')),
  due_date  DATE        NOT NULL,
  status    TEXT        NOT NULL DEFAULT 'scheduled'
                          CHECK (status IN ('scheduled', 'sent', 'skipped', 'stopped')),
  sent_at   TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_reminders_due    ON public.shop_reorder_reminders (due_date, status);
CREATE INDEX IF NOT EXISTS idx_shop_reminders_order  ON public.shop_reorder_reminders (order_id);

ALTER TABLE public.shop_reorder_reminders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_reminders_admin_all" ON public.shop_reorder_reminders;
CREATE POLICY "shop_reminders_admin_all" ON public.shop_reorder_reminders
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Reminder Opt-outs ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.shop_reminder_optouts (
  contact    TEXT        PRIMARY KEY,
  stopped_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.shop_reminder_optouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shop_optouts_insert" ON public.shop_reminder_optouts;
CREATE POLICY "shop_optouts_insert" ON public.shop_reminder_optouts
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "shop_optouts_admin_all" ON public.shop_reminder_optouts;
CREATE POLICY "shop_optouts_admin_all" ON public.shop_reminder_optouts
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── Order ref sequence ────────────────────────────────────────

CREATE SEQUENCE IF NOT EXISTS shop_order_ref_seq START 1;

CREATE OR REPLACE FUNCTION public.next_shop_order_ref()
RETURNS TEXT LANGUAGE plpgsql AS $$
BEGIN
  RETURN 'DCG-SHOP-' || LPAD(nextval('shop_order_ref_seq')::TEXT, 6, '0');
END;
$$;
