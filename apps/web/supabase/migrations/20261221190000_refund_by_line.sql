-- Refund by product (Swapnil, 2026-12-20): admin refunds one order line from
-- /admin/orders/[id]. The site refunds that line's share through Stripe or
-- PayPal, puts a shipped product back in stock and switches off a download.
--
-- * order_items gets refunded_at / refunded_amount / refund_ref / restocked_quantity.
-- * claim_line_refund marks a line before the provider is called, so two presses
--   can't refund it twice; release_line_refund undoes the mark if the provider
--   refuses; finish_line_refund restocks and switches off the download.
-- * mark_order_refunded (full refund) no longer restocks what a line refund
--   already put back.
--
-- Applied by Swapnil. Existing rows get NULL / 0 and behave as before.

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS refunded_amount NUMERIC,
  ADD COLUMN IF NOT EXISTS refund_ref TEXT,
  ADD COLUMN IF NOT EXISTS restocked_quantity INTEGER NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.order_items.refunded_at IS 'Set when the admin refunds this line on its own';
COMMENT ON COLUMN public.order_items.refunded_amount IS 'What that line refund gave back, in euros (tax and discount share included)';
COMMENT ON COLUMN public.order_items.refund_ref IS 'Stripe refund id (re_...) or PayPal refund id';
COMMENT ON COLUMN public.order_items.restocked_quantity IS 'Units already put back in stock by a line refund';

-- Marks a line as being refunded. Returns false if it was already marked, so a
-- second press or a second tab can't refund the same line twice.
CREATE OR REPLACE FUNCTION public.claim_line_refund(p_item_id UUID, p_amount NUMERIC)
RETURNS BOOLEAN
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid refund amount %', p_amount USING ERRCODE = '22023';
  END IF;
  UPDATE public.order_items
  SET refunded_at = now(), refunded_amount = p_amount
  WHERE id = p_item_id AND product_id IS NOT NULL AND refunded_at IS NULL;
  RETURN FOUND;
END;
$$;

-- The provider refused: the line is refundable again.
CREATE OR REPLACE FUNCTION public.release_line_refund(p_item_id UUID)
RETURNS VOID
LANGUAGE sql
SET search_path = ''
AS $$
  UPDATE public.order_items
  SET refunded_at = NULL, refunded_amount = NULL
  WHERE id = p_item_id AND refund_ref IS NULL;
$$;

-- The provider refunded: save its id, put a shipped product back in stock
-- (once) and switch off the line's download. Returns what changed.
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

  IF FOUND AND v_kind IS DISTINCT FROM 'digital' AND v_item.restocked_quantity = 0 THEN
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

REVOKE ALL ON FUNCTION public.claim_line_refund(UUID, NUMERIC) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_line_refund(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finish_line_refund(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_line_refund(UUID, NUMERIC) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_line_refund(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.finish_line_refund(UUID, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- mark_order_refunded: same as 20261015170000, but a full refund only puts
-- back what line refunds haven't already restocked
-- ---------------------------------------------------------------------------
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
      WHERE p.kind IS DISTINCT FROM 'digital'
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
