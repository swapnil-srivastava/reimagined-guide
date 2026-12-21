-- Digital products: downloadable files (Figma pages 6 and 7, decided by Swapnil 2026-12-20)
--
-- * products.kind says whether a product is shipped ('physical') or downloaded ('digital').
-- * product_files keeps each uploaded file; a download always serves the product's
--   newest file, so links already sent keep working after a file is updated.
-- * download_grants: one per paid order line of a digital product. The link in the
--   email carries a random token; only its SHA-256 hash is stored here. 5 downloads,
--   no expiry. Revoked on a full refund, a lost dispute, or by the admin per product
--   (a partial refund only says an amount, not which product).
-- * Private bucket product-files (50 MB per file). Only admins upload; buyers get a
--   short-lived signed URL from the server after a download is counted.
-- * save_order_items no longer lowers stock for digital products.
--
-- Applied by Swapnil. Nothing here changes existing orders or products: every
-- existing product stays 'physical'.

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'physical',
  ADD COLUMN IF NOT EXISTS file_format TEXT,
  ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT,
  ADD COLUMN IF NOT EXISTS licence_text TEXT;

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_kind_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_kind_check CHECK (kind IN ('physical', 'digital'));

COMMENT ON COLUMN public.products.kind IS
  'physical = shipped, stock counts; digital = downloadable file, no stock or delivery';
COMMENT ON COLUMN public.products.file_format IS 'Shown to buyers, e.g. PDF, ZIP, PNG (digital only)';
COMMENT ON COLUMN public.products.file_size_bytes IS 'Size of the newest file, shown to buyers (digital only)';
COMMENT ON COLUMN public.products.licence_text IS 'What the buyer may do with the file, shown on the product page';

-- ---------------------------------------------------------------------------
-- product_files
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  storage_path TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  content_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_files_product_newest
  ON public.product_files (product_id, created_at DESC);

ALTER TABLE public.product_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage product files" ON public.product_files;
CREATE POLICY "Admins manage product files"
  ON public.product_files FOR ALL
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

-- ---------------------------------------------------------------------------
-- download_grants
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.download_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  -- One grant per order line, so a retried webhook can't create a second one
  order_item_id UUID NOT NULL UNIQUE REFERENCES public.order_items(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  max_downloads INTEGER NOT NULL DEFAULT 5 CHECK (max_downloads >= 0),
  downloads_used INTEGER NOT NULL DEFAULT 0 CHECK (downloads_used >= 0),
  last_download_at TIMESTAMPTZ,
  email_sent_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT CHECK (revoked_reason IN ('refund', 'dispute', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS download_grants_order ON public.download_grants (order_id);
CREATE INDEX IF NOT EXISTS download_grants_user ON public.download_grants (user_id);
CREATE INDEX IF NOT EXISTS download_grants_email ON public.download_grants (lower(email));

ALTER TABLE public.download_grants ENABLE ROW LEVEL SECURITY;

-- Buyers never read this table directly: the site's API checks who they are
-- (account or verified email) with the service role. Admins can read it.
DROP POLICY IF EXISTS "Admins read download grants" ON public.download_grants;
CREATE POLICY "Admins read download grants"
  ON public.download_grants FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin()));

-- Counts one download if the grant is live and has downloads left, in one
-- statement so two presses at once can't both pass. Returns the grant, or no row.
CREATE OR REPLACE FUNCTION public.use_download(p_grant_id UUID)
RETURNS SETOF public.download_grants
LANGUAGE sql
SET search_path = ''
AS $$
  UPDATE public.download_grants
  SET downloads_used = downloads_used + 1,
      last_download_at = now()
  WHERE id = p_grant_id
    AND revoked_at IS NULL
    AND downloads_used < max_downloads
  RETURNING *;
$$;

REVOKE ALL ON FUNCTION public.use_download(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.use_download(UUID) TO service_role;

-- Full refund or lost dispute: switches off every live download of the order.
CREATE OR REPLACE FUNCTION public.revoke_order_downloads(p_order_id UUID, p_reason TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE public.download_grants
  SET revoked_at = now(), revoked_reason = p_reason
  WHERE order_id = p_order_id AND revoked_at IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_order_downloads(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_order_downloads(UUID, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- Private bucket for the files
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('product-files', 'product-files', false, 52428800)
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 52428800;

DROP POLICY IF EXISTS "Admins upload product files" ON storage.objects;
CREATE POLICY "Admins upload product files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-files' AND (SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins read product files" ON storage.objects;
CREATE POLICY "Admins read product files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'product-files' AND (SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins delete product files" ON storage.objects;
CREATE POLICY "Admins delete product files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-files' AND (SELECT public.is_admin()));

-- ---------------------------------------------------------------------------
-- save_order_items: same as 20261015170000, but digital products keep their stock
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.save_order_items(p_order_id UUID, p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_item RECORD;
  v_in_stock INTEGER;
  v_name TEXT;
  v_threshold INTEGER;
  v_kind TEXT;
  v_left INTEGER;
  v_shortfalls JSONB := '[]'::jsonb;
  v_low_stock JSONB := '[]'::jsonb;
BEGIN
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order % has no items', p_order_id;
  END IF;

  PERFORM 1 FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found', p_order_id;
  END IF;

  IF EXISTS (SELECT 1 FROM public.order_items WHERE order_id = p_order_id) THEN
    RAISE EXCEPTION 'Order % already has items', p_order_id;
  END IF;

  INSERT INTO public.order_items (order_id, product_id, quantity, price, name)
  SELECT p_order_id, item.product_id, item.quantity, item.price, NULLIF(item.name, '')
  FROM jsonb_to_recordset(p_items) AS item(product_id UUID, quantity INTEGER, price NUMERIC, name TEXT);

  FOR v_item IN
    SELECT product_id, SUM(quantity)::integer AS quantity
    FROM public.order_items
    WHERE order_id = p_order_id AND product_id IS NOT NULL
    GROUP BY product_id
    ORDER BY product_id
  LOOP
    SELECT stock, name, low_stock_threshold, kind INTO v_in_stock, v_name, v_threshold, v_kind
    FROM public.products
    WHERE id = v_item.product_id
    FOR NO KEY UPDATE;

    CONTINUE WHEN NOT FOUND;
    -- A file never runs out
    CONTINUE WHEN v_kind = 'digital';

    v_left := GREATEST(v_in_stock - v_item.quantity, 0);

    UPDATE public.products
    SET stock = v_left
    WHERE id = v_item.product_id;

    IF v_in_stock < v_item.quantity THEN
      v_shortfalls := v_shortfalls || jsonb_build_object(
        'product_id', v_item.product_id,
        'name', v_name,
        'ordered', v_item.quantity,
        'in_stock', v_in_stock
      );
    END IF;

    IF v_in_stock > v_threshold AND v_left <= v_threshold THEN
      v_low_stock := v_low_stock || jsonb_build_object(
        'product_id', v_item.product_id,
        'name', v_name,
        'stock', v_left,
        'threshold', v_threshold
      );
    END IF;
  END LOOP;

  IF jsonb_array_length(v_shortfalls) > 0 THEN
    UPDATE public.orders
    SET metadata = COALESCE(metadata, '{}'::jsonb)
      || jsonb_build_object('stock_shortfall', v_shortfalls)
    WHERE id = p_order_id;
  END IF;

  RETURN jsonb_build_object('shortfalls', v_shortfalls, 'low_stock', v_low_stock);
END;
$$;

REVOKE ALL ON FUNCTION public.save_order_items(UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_order_items(UUID, JSONB) TO service_role;
