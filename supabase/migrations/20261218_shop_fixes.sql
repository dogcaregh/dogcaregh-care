-- ============================================================
-- DogCareGH Shop — Schema fixes & hardening
-- Run after: 20261216_shop_tables, 20261216_shop_seed,
--            20261217_shop_breeds_akc
-- All statements are idempotent (safe to re-run).
-- ============================================================


-- ── 1. updated_at auto-triggers ──────────────────────────────
-- shop_products.updated_at and shop_food_profiles.updated_at
-- exist as columns but had no trigger to populate them on UPDATE.

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER shop_products_updated_at
  BEFORE UPDATE ON public.shop_products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE TRIGGER shop_food_profiles_updated_at
  BEFORE UPDATE ON public.shop_food_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ── 2. Paystack reference index ───────────────────────────────
-- The checkout verify route queries shop_orders by paystack_reference.
-- Without an index this is a full table scan on every payment callback.

CREATE INDEX IF NOT EXISTS idx_shop_orders_paystack_ref
  ON public.shop_orders (paystack_reference);


-- ── 3. Idempotency: shop_feeds_per_day_rules ──────────────────
-- ON CONFLICT DO NOTHING in the seed file has no effect without a
-- unique constraint — repeated seed runs insert duplicate rows.
-- Deduplicate first (keeping earliest id per age_min_months), then
-- add a unique index so future re-runs are safe.

DELETE FROM public.shop_feeds_per_day_rules
WHERE id NOT IN (
  SELECT DISTINCT ON (age_min_months) id
  FROM public.shop_feeds_per_day_rules
  ORDER BY age_min_months, id
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_shop_feeds_rules_age_min
  ON public.shop_feeds_per_day_rules (age_min_months);


-- ── 4. Idempotency: shop_delivery_zones ───────────────────────
-- Same issue — no unique constraint on name meant repeated seed
-- runs could accumulate duplicate "Greater Accra" zones.

DELETE FROM public.shop_delivery_zones
WHERE id NOT IN (
  SELECT DISTINCT ON (name) id
  FROM public.shop_delivery_zones
  ORDER BY name, id
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_shop_delivery_zones_name
  ON public.shop_delivery_zones (name);


-- ── 5. Canonical breed names ──────────────────────────────────
-- The initial seed used 'German Shepherd' and 'English Bulldog'.
-- The AKC migration (20261217) uses 'German Shepherd Dog' and
-- 'Bulldog'. Without this fix both names coexist, giving customers
-- two picker entries for the same breed.
--
-- Strategy: if the AKC name already exists (migration ran first)
-- DELETE the seed row; otherwise RENAME the seed row so the AKC
-- migration finds a conflict and skips it cleanly.

-- German Shepherd ↔ German Shepherd Dog
DELETE FROM public.shop_breeds
WHERE name = 'German Shepherd'
  AND EXISTS (SELECT 1 FROM public.shop_breeds WHERE name = 'German Shepherd Dog');

UPDATE public.shop_breeds
SET name    = 'German Shepherd Dog',
    aliases = ARRAY['GSD', 'Alsatian', 'German Shepherd']
WHERE name = 'German Shepherd';

-- English Bulldog ↔ Bulldog
DELETE FROM public.shop_breeds
WHERE name = 'English Bulldog'
  AND EXISTS (SELECT 1 FROM public.shop_breeds WHERE name = 'Bulldog');

UPDATE public.shop_breeds
SET name    = 'Bulldog',
    aliases = ARRAY['English Bulldog', 'British Bulldog']
WHERE name = 'English Bulldog';
