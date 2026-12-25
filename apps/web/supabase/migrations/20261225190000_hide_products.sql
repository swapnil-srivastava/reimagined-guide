-- Migration: Hide products from the shop (shop audit S16)
-- Description: Adds products.hidden. A hidden product leaves /products, /links
-- and favourites and can't be bought, but stays in the database, so past
-- orders, refunds and download links that point to it keep working. A product
-- that was ever ordered can't be deleted for the same reason.
-- Admins switch it on /admin/products; the existing "Admins can edit
-- products" policy (is_admin()) covers the change, so no new policy is needed.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS hidden BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN public.products.hidden IS
  'Not shown in the shop and can''t be bought. Orders and download links keep working.';
