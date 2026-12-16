-- ============================================================
-- DogCareGH Shop — Seed Data
-- Run AFTER 20261216_shop_tables.sql
-- All inserts use ON CONFLICT DO NOTHING — safe to re-run.
-- ============================================================


-- ── Categories ───────────────────────────────────────────────

INSERT INTO public.shop_categories (slug, name, description, sort_order, is_active, attribute_schema)
VALUES
  (
    'dog-food',
    'Dog Food',
    'Premium dry and wet food for dogs of all breeds, sizes and life stages.',
    1, true,
    '[
      {"key":"food_form","label":"Food Form","type":"select","options":["dry","wet"]},
      {"key":"life_stages","label":"Life Stage","type":"multi-select","options":["puppy","adult","senior"]},
      {"key":"size_classes","label":"Breed Size","type":"multi-select","options":["toy","small","medium","large","giant"]},
      {"key":"allergen_free","label":"Allergen-Free","type":"multi-select","options":["chicken","beef","lamb","fish","egg","dairy","wheat","corn","soy","pork"]}
    ]'::jsonb
  )
ON CONFLICT (slug) DO NOTHING;


-- ── Allergens ────────────────────────────────────────────────

INSERT INTO public.shop_allergens (slug, label) VALUES
  ('chicken',       'Chicken'),
  ('beef',          'Beef'),
  ('lamb',          'Lamb'),
  ('fish',          'Fish'),
  ('egg',           'Egg'),
  ('dairy',         'Dairy'),
  ('wheat',         'Wheat / Gluten'),
  ('corn',          'Corn / Maize'),
  ('soy',           'Soy'),
  ('pork',          'Pork'),
  ('duck',          'Duck'),
  ('potato',        'Potato'),
  ('sweet-potato',  'Sweet Potato')
ON CONFLICT (slug) DO NOTHING;


-- ── Breeds ───────────────────────────────────────────────────
-- Covers the most common breeds in Ghana. is_mixed=true for the
-- "Mixed / Not sure" entry which prompts the size selector.

INSERT INTO public.shop_breeds (name, aliases, size_class, adult_weight_min_kg, adult_weight_max_kg, is_mixed)
VALUES
  ('Mixed / Not sure',      ARRAY['mixed breed','mongrel','local dog','unknown'], 'medium', 10, 30, true),
  ('Boerboel',              ARRAY['South African Mastiff'],                       'giant',  50, 90, false),
  ('German Shepherd',       ARRAY['GSD','Alsatian','German Shepherd Dog'],        'large',  22, 40, false),
  ('Labrador Retriever',    ARRAY['Labrador','Lab'],                              'large',  25, 36, false),
  ('Rottweiler',            ARRAY['Rottie'],                                      'large',  36, 60, false),
  ('Golden Retriever',      ARRAY['Golden'],                                      'large',  25, 34, false),
  ('Doberman Pinscher',     ARRAY['Doberman','Dobermann'],                        'large',  32, 45, false),
  ('American Pit Bull Terrier', ARRAY['Pitbull','Pit Bull','APBT'],              'medium', 14, 30, false),
  ('Siberian Husky',        ARRAY['Husky'],                                       'medium', 16, 27, false),
  ('Standard Poodle',       ARRAY['Poodle'],                                      'medium', 18, 32, false),
  ('Border Collie',         ARRAY[]::TEXT[],                                      'medium', 14, 20, false),
  ('English Bulldog',       ARRAY['Bulldog','British Bulldog'],                   'medium', 18, 25, false),
  ('Staffordshire Bull Terrier', ARRAY['Staffy','Staffie'],                      'medium', 11, 17, false),
  ('Beagle',                ARRAY[]::TEXT[],                                      'small',  9,  11, false),
  ('Dachshund',             ARRAY['Dachshund Standard','Sausage Dog'],            'small',  7,  15, false),
  ('French Bulldog',        ARRAY['Frenchie'],                                    'small',  8,  14, false),
  ('Shih Tzu',              ARRAY[]::TEXT[],                                      'small',  4,  8,  false),
  ('Miniature Poodle',      ARRAY['Mini Poodle'],                                 'small',  5,  9,  false),
  ('Cocker Spaniel',        ARRAY['American Cocker Spaniel'],                     'small',  10, 13, false),
  ('Maltese',               ARRAY['Maltese Terrier'],                             'toy',    2,  4,  false),
  ('Chihuahua',             ARRAY[]::TEXT[],                                      'toy',    1.5,3,  false),
  ('Yorkshire Terrier',     ARRAY['Yorkie'],                                      'toy',    2,  3.5,false),
  ('Great Dane',            ARRAY[]::TEXT[],                                      'giant',  45, 90, false),
  ('Cane Corso',            ARRAY['Italian Mastiff'],                             'giant',  40, 70, false)
ON CONFLICT (name) DO NOTHING;


-- ── Growth Curve ─────────────────────────────────────────────
-- pct_of_adult_weight at key age milestones by size class.
-- Based on standard veterinary growth benchmarks.

INSERT INTO public.shop_growth_curve (size_class, age_months, pct_of_adult_weight)
VALUES
  -- Toy breeds reach adult weight ~9 months
  ('toy',    2,  20), ('toy',    3,  35), ('toy',    4,  50),
  ('toy',    5,  65), ('toy',    6,  75), ('toy',    8,  90),
  ('toy',   10, 100),
  -- Small breeds ~12 months
  ('small',  2,  20), ('small',  3,  30), ('small',  4,  40),
  ('small',  5,  50), ('small',  6,  60), ('small',  8,  75),
  ('small', 10,  88), ('small', 12, 100),
  -- Medium breeds ~15 months
  ('medium', 2,  15), ('medium', 3,  25), ('medium', 4,  35),
  ('medium', 6,  55), ('medium', 9,  75), ('medium',12,  90),
  ('medium',15, 100),
  -- Large breeds ~18-24 months
  ('large',  2,  12), ('large',  3,  20), ('large',  4,  28),
  ('large',  6,  45), ('large',  9,  65), ('large', 12,  80),
  ('large', 18,  95), ('large', 24, 100),
  -- Giant breeds ~24-36 months
  ('giant',  2,  10), ('giant',  3,  15), ('giant',  4,  22),
  ('giant',  6,  35), ('giant',  9,  55), ('giant', 12,  70),
  ('giant', 18,  85), ('giant', 24,  95), ('giant', 36, 100)
ON CONFLICT (size_class, age_months) DO NOTHING;


-- ── Feeds Per Day Rules ──────────────────────────────────────

INSERT INTO public.shop_feeds_per_day_rules (age_min_months, age_max_months, feeds_per_day)
VALUES
  (0,  2, 4),
  (3,  5, 3),
  (6,  NULL, 2)
ON CONFLICT DO NOTHING;


-- ── Delivery Settings ────────────────────────────────────────
-- One row only. Insert if empty.

INSERT INTO public.shop_delivery_settings (
  cutoffs,
  blackout_dates,
  activity_factors,
  wet_mix_ratio,
  reminder_days_after_delivery
)
SELECT
  '[
    {"slot":"wednesday","delivery_weekday":3,"cutoff_weekday":2,"cutoff_time":"12:00"},
    {"slot":"sunday","delivery_weekday":0,"cutoff_weekday":5,"cutoff_time":"17:00"}
  ]'::jsonb,
  ARRAY[]::DATE[],
  '{"puppy_0_3":3.0,"puppy_3_6":2.5,"puppy_6_12":2.0,"adult":1.6,"senior":1.4}'::jsonb,
  0.3,
  25
WHERE NOT EXISTS (SELECT 1 FROM public.shop_delivery_settings);


-- ── Delivery Zone ────────────────────────────────────────────
-- Seed one "Greater Accra" zone covering all known neighbourhoods.
-- Fee TBD — set via admin before launch (open decision from plan p.19).
-- free_over_pesewas = NULL means no free-delivery threshold yet.

INSERT INTO public.shop_delivery_zones (
  name,
  neighbourhoods,
  fee_pesewas,
  free_over_pesewas,
  is_active,
  sort_order
)
VALUES (
  'Greater Accra',
  ARRAY[
    'Abeka','Abelemkpe','Ablekuma','Abokobi','Accra New Town','Achimota',
    'Adabraka','Adenta','Adjiringanor','Afienya','Agbogba','Airport Residential',
    'Alajo','Amasaman','Amanfrom','Amrahia','Anyaa','Apenkwa','Ashaley Botwe',
    'Awoshie','Ashiyie','Ashongman','Asylum Down','Atomic Junction','Avenor',
    'Ayi Mensah','Baatsonaa','Bortianor','Bubuashie','Burma Camp','Cantonments',
    'Chorkor','Dansoman','Darkuman','Dome','Domeabra','Dzorwulu',
    'East Legon','East Legon Hills','Frafraha','Gbawe','Haatso','Jamestown',
    'Kanda','Kaneshie','Kasoa','Katamanso','Klagon','Kokrobite','Kokomlemle',
    'Korle Bu','Kotobabi','Kpone','Kpeshie','Kwabenya','Kwashieman','La',
    'Labone','Labadi','Lakeside','Lapaz','Lashibi','Laterbiokoshie','Legon',
    'Maamobi','Malejor','Madina','Mallam','Mamprobi','Mataheko','McCarthy Hill',
    'Michel Camp','Nanakrom','Nima','Nmai Dzorn','North Kaneshie','North Legon',
    'Nungua','Odorkor','Ofankor','Osu','Oyarifa','Oyibi','Pantang','Pokuase',
    'Prampram','Ridge','Ritz','Roman Ridge','Sakora Wonoo','Sakumono',
    'Shiashie','Sowutuom','Spintex','Taifa','Tantra Hill','Tema','Tesano',
    'Teshie','Teshie-Nungua','Tuba','Trasacco Valley','Weija','West Legon'
  ],
  2000,
  NULL,
  true,
  1
)
ON CONFLICT DO NOTHING;
