-- Downloads with a limited number of copies (Swapnil, 2026-12-21).
--
-- Until now a digital product's stock was ignored ("a file never runs out").
-- From now on stock counts for downloads exactly as for shipped products:
-- * save_order_items lowers stock for every product, digital included, and
--   sends the low-stock email the same way.
-- * A refund puts the copy back: finish_line_refund (one line) and
--   mark_order_refunded (full refund) restock downloads too. Download links
--   are still switched off on refund as before.
-- The checkout (lib/server/pricing.ts) and the shop pages check stock for
-- downloads in the same release.
--
-- Before applying: set the stock of each existing download in /admin/products,
-- otherwise a download with stock 0 shows as sold out.
-- Each function below is the latest version with only the digital skip removed.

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

CREATE OR REPLACE FUNCTION public.finish_line_refund(p_item_id UUID, p_refund_ref TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_item public.order_items;
  v_kind TEXT;
  v_stock INTEGER;
  v_name TEXT;
  v_restock INTEGER := 0;
  v_downloads INTEGER := 0;
BEGIN
  SELECT * INTO v_item FROM public.order_items WHERE id = p_item_id FOR UPDATE;
  IF NOT FOUND OR v_item.refunded_at IS NULL THEN
    RAISE EXCEPTION 'Line % is not being refunded', p_item_id;
  END IF;

  UPDATE public.order_items SET refund_ref = p_refund_ref WHERE id = p_item_id;

  SELECT kind, name INTO v_kind, v_name FROM public.products WHERE id = v_item.product_id FOR NO KEY UPDATE;

  IF FOUND AND v_item.restocked_quantity = 0 THEN
    v_restock := v_item.quantity;
    UPDATE public.products SET stock = stock + v_restock WHERE id = v_item.product_id
    RETURNING stock INTO v_stock;
    UPDATE public.order_items SET restocked_quantity = v_restock WHERE id = p_item_id;
  END IF;

  UPDATE public.download_grants
  SET revoked_at = now(), revoked_reason = 'refund'
  WHERE order_item_id = p_item_id AND revoked_at IS NULL;
  GET DIAGNOSTICS v_downloads = ROW_COUNT;

  RETURN jsonb_build_object(
    'name', COALESCE(v_item.name, v_name),
    'restocked', v_restock,
    'stock', v_stock,
    'downloads_off', v_downloads
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_order_refunded(
  p_order_id UUID,
  p_amount_refunded NUMERIC,
  p_full BOOLEAN,
  p_refund_ref TEXT DEFAULT NULL,
  p_cancel_bookings BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
  v_status TEXT;
  v_amount NUMERIC;
  v_item RECORD;
  v_restocked JSONB := '[]'::jsonb;
  v_cancelled JSONB := '[]'::jsonb;
  v_links INTEGER := 0;
  v_row JSONB;
  v_metadata JSONB;
BEGIN
  IF p_amount_refunded IS NULL OR p_amount_refunded < 0 THEN
    RAISE EXCEPTION 'Invalid refund amount %', p_amount_refunded USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  v_metadata := COALESCE(v_order.metadata, '{}'::jsonb);
  v_amount := GREATEST(p_amount_refunded, COALESCE((v_metadata->>'amount_refunded')::numeric, 0));
  v_status := CASE
    WHEN p_full OR v_order.status = 'refunded' THEN 'refunded'
    ELSE 'partially_refunded'
  END;

  IF p_full AND NOT (v_metadata ? 'restocked_at') THEN
    -- Same lock order as save_order_items(), so the two can't deadlock
    FOR v_item IN
      SELECT oi.product_id, oi.quantity - COALESCE(s.ordered - s.in_stock, 0) - oi.restocked AS quantity
      FROM (
        SELECT product_id, SUM(quantity)::integer AS quantity, SUM(restocked_quantity)::integer AS restocked
        FROM public.order_items
        WHERE order_id = p_order_id AND product_id IS NOT NULL
        GROUP BY product_id
      ) oi
      LEFT JOIN jsonb_to_recordset(COALESCE(v_order.metadata->'stock_shortfall', '[]'::jsonb))
        AS s(product_id UUID, ordered INTEGER, in_stock INTEGER)
        ON s.product_id = oi.product_id
      JOIN public.products p ON p.id = oi.product_id
      ORDER BY oi.product_id
    LOOP
      CONTINUE WHEN v_item.quantity <= 0;
      UPDATE public.products
      SET stock = stock + v_item.quantity
      WHERE id = v_item.product_id
      RETURNING jsonb_build_object(
        'product_id', id, 'name', name, 'quantity', v_item.quantity, 'stock', stock
      ) INTO v_row;
      IF FOUND THEN
        v_restocked := v_restocked || v_row;
      END IF;
    END LOOP;
    v_metadata := v_metadata || jsonb_build_object('restocked_at', now(), 'restocked', v_restocked);
  END IF;

  IF p_full AND p_cancel_bookings AND NOT (v_metadata ? 'bookings_cancelled_at') THEN
    UPDATE public.booking_entitlements
    SET revoked_at = now()
    WHERE order_id = p_order_id AND revoked_at IS NULL;
    GET DIAGNOSTICS v_links = ROW_COUNT;

    WITH cancelled AS (
      UPDATE public.bookings
      SET status = 'cancelled',
          cancelled_by = 'refund',
          cancel_reason = 'Order refunded',
          cancelled_at = now()
      WHERE order_id = p_order_id AND status = 'confirmed' AND starts_at > now()
      RETURNING *
    )
    SELECT COALESCE(jsonb_agg(to_jsonb(cancelled) ORDER BY starts_at), '[]'::jsonb)
    INTO v_cancelled
    FROM cancelled;

    IF v_links > 0 OR jsonb_array_length(v_cancelled) > 0 THEN
      v_metadata := v_metadata || jsonb_build_object('bookings_cancelled_at', now());
    END IF;
  END IF;

  v_metadata := v_metadata || jsonb_build_object(
    'amount_refunded', v_amount,
    'refunded_at', now()
  ) || CASE WHEN p_refund_ref IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('refund_ref', p_refund_ref) END;

  UPDATE public.orders
  SET status = v_status, metadata = v_metadata
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'found', true,
    'status', v_status,
    'amount_refunded', v_amount,
    'changed', v_status IS DISTINCT FROM v_order.status
      OR v_amount IS DISTINCT FROM COALESCE((v_order.metadata->>'amount_refunded')::numeric, 0)
      OR jsonb_array_length(v_restocked) > 0
      OR jsonb_array_length(v_cancelled) > 0
      OR v_links > 0,
    'restocked', v_restocked,
    'cancelled_bookings', v_cancelled,
    'links_revoked', v_links
  );
END;
$$;
REVOKE ALL ON FUNCTION public.mark_order_refunded(UUID, NUMERIC, BOOLEAN, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_order_refunded(UUID, NUMERIC, BOOLEAN, TEXT, BOOLEAN) TO service_role;

REVOKE ALL ON FUNCTION public.finish_line_refund(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_line_refund(UUID, TEXT) TO service_role;

COMMENT ON COLUMN public.products.kind IS
  'physical = shipped; digital = downloadable file, no delivery. Stock counts for both.';
