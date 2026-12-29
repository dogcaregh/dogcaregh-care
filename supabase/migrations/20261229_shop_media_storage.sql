-- ============================================================
-- Shop media storage bucket + RLS policies
-- The browser client uploads directly to Supabase Storage, so
-- storage.objects needs policies that mirror the table-level
-- admin checks on shop_product_images.
-- ============================================================

-- Create the bucket if it doesn't already exist.
INSERT INTO storage.buckets (id, name, public)
VALUES ('shop-media', 'shop-media', true)
ON CONFLICT (id) DO NOTHING;

-- ── Storage object policies ───────────────────────────────────

-- Anyone can read (images are served publicly on the storefront).
DROP POLICY IF EXISTS "shop_media_public_read" ON storage.objects;
CREATE POLICY "shop_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'shop-media');

-- Admins can upload new images.
DROP POLICY IF EXISTS "shop_media_admin_insert" ON storage.objects;
CREATE POLICY "shop_media_admin_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'shop-media'
    AND EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can overwrite / update existing objects.
DROP POLICY IF EXISTS "shop_media_admin_update" ON storage.objects;
CREATE POLICY "shop_media_admin_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'shop-media'
    AND EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can delete images.
DROP POLICY IF EXISTS "shop_media_admin_delete" ON storage.objects;
CREATE POLICY "shop_media_admin_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'shop-media'
    AND EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
