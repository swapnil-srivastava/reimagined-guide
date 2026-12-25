-- Migration: Saved carts (shop audit S6)
-- Description: Keeps a signed-in customer's cart in their account, so it
-- survives reloads and is the same on every device. One row per customer with
-- product ids and quantities only: no prices, names or addresses.
-- Guests (and anonymous users) are never stored here; their cart stays in the
-- browser tab until they sign in, and is then ADDED to the saved cart.
-- Privacy: only the customer can read their row, it goes away with the
-- account, and carts untouched for 90 days are deleted.

-- =====================================================
-- STEP 1: Table
-- =====================================================
CREATE TABLE IF NOT EXISTS public.saved_carts (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- [{"id": "<product id>", "quantity": 2}, ...] in the order they were added
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Guest carts already added in the last 2 days, so a second tab or a retry
  -- can't add the same items twice: {"<guest cart id>": {"at": ..., "items": [...]}}
  merged JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS saved_carts_updated_at_idx ON public.saved_carts (updated_at);

COMMENT ON TABLE public.saved_carts IS
  'Carts of signed-in customers (product ids and quantities). Deleted after 90 days untouched.';

-- =====================================================
-- STEP 2: Customers read their own row; writes go through the functions below
-- =====================================================
ALTER TABLE public.saved_carts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers can read their own cart" ON public.saved_carts;
CREATE POLICY "Customers can read their own cart"
  ON public.saved_carts FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.saved_carts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.saved_carts TO authenticated;
GRANT ALL ON public.saved_carts TO service_role;

-- =====================================================
-- STEP 3: Helpers
-- =====================================================
-- Keeps only {id, quantity}, adds up duplicates, at most 50 products of 999
CREATE OR REPLACE FUNCTION public.clean_cart_items(p_items JSONB)
RETURNS JSONB
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT coalesce(
    jsonb_agg(jsonb_build_object('id', s.id, 'quantity', s.quantity) ORDER BY s.pos),
    '[]'::jsonb
  )
  FROM (
    SELECT l.id, least(sum(l.quantity), 999)::int AS quantity, min(l.pos) AS pos
    FROM (
      SELECT
        lower(e.item->>'id') AS id,
        CASE WHEN jsonb_typeof(e.item->'quantity') = 'number'
          THEN floor((e.item->>'quantity')::numeric) ELSE 0 END AS quantity,
        e.pos
      FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(p_items) = 'array' THEN p_items ELSE '[]'::jsonb END
      ) WITH ORDINALITY AS e(item, pos)
    ) l
    WHERE l.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND l.quantity >= 1
    GROUP BY l.id
    ORDER BY min(l.pos)
    LIMIT 50
  ) s;
$$;

-- The signed-in customer, or an error for guests and anonymous users
CREATE OR REPLACE FUNCTION public.cart_customer_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL
    OR coalesce((auth.jwt()->>'is_anonymous')::boolean, false) THEN
    RAISE EXCEPTION 'Only signed-in customers have a saved cart' USING ERRCODE = '42501';
  END IF;
  RETURN auth.uid();
END;
$$;

-- =====================================================
-- STEP 4: Save the cart as it is now
-- =====================================================
CREATE OR REPLACE FUNCTION public.save_cart(p_items JSONB)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user UUID := public.cart_customer_id();
  v_at TIMESTAMPTZ;
BEGIN
  INSERT INTO public.saved_carts AS c (user_id, items, updated_at)
  VALUES (v_user, public.clean_cart_items(p_items), clock_timestamp())
  ON CONFLICT (user_id) DO UPDATE
    SET items = excluded.items, updated_at = excluded.updated_at
  RETURNING c.updated_at INTO v_at;
  RETURN v_at;
END;
$$;

-- =====================================================
-- STEP 5: Add a guest cart at sign-in
-- =====================================================
-- Quantities are added, nothing is overridden. Safe to call again with the
-- same guest cart: only what that cart gained since the last call is added.
CREATE OR REPLACE FUNCTION public.merge_guest_cart(p_cart_id UUID, p_items JSONB)
RETURNS TABLE (items JSONB, updated_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user UUID := public.cart_customer_id();
  v_guest JSONB := public.clean_cart_items(p_items);
  v_row public.saved_carts;
  v_before JSONB;
  v_new JSONB;
  v_seen JSONB;
  v_merged JSONB;
BEGIN
  IF p_cart_id IS NULL THEN
    RAISE EXCEPTION 'A guest cart needs an id' USING ERRCODE = '22004';
  END IF;

  INSERT INTO public.saved_carts (user_id) VALUES (v_user) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_row FROM public.saved_carts c WHERE c.user_id = v_user FOR UPDATE;

  v_before := coalesce(v_row.merged->(p_cart_id::text)->'items', '[]'::jsonb);

  -- What this guest cart holds beyond what was added before
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'quantity', d.quantity) ORDER BY d.pos), '[]'::jsonb)
  INTO v_new
  FROM (
    SELECT g.item->>'id' AS id, g.pos,
      (g.item->>'quantity')::int - coalesce(
        (SELECT (b->>'quantity')::int FROM jsonb_array_elements(v_before) b WHERE b->>'id' = g.item->>'id'), 0
      ) AS quantity
    FROM jsonb_array_elements(v_guest) WITH ORDINALITY AS g(item, pos)
  ) d
  WHERE d.quantity > 0;

  IF jsonb_array_length(v_new) > 0 THEN
    v_seen := public.clean_cart_items(v_before || v_new);

    -- Forget guest carts added more than 2 days ago
    SELECT coalesce(jsonb_object_agg(m.key, m.value), '{}'::jsonb) INTO v_merged
    FROM jsonb_each(v_row.merged) m
    WHERE (m.value->>'at')::timestamptz > now() - interval '2 days';

    UPDATE public.saved_carts c
    SET items = public.clean_cart_items(c.items || v_new),
        merged = v_merged || jsonb_build_object(p_cart_id::text, jsonb_build_object('at', now(), 'items', v_seen)),
        updated_at = clock_timestamp()
    WHERE c.user_id = v_user
    RETURNING * INTO v_row;
  END IF;

  RETURN QUERY SELECT v_row.items, v_row.updated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.clean_cart_items(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cart_customer_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_cart(JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.merge_guest_cart(UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_cart(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.merge_guest_cart(UUID, JSONB) TO authenticated;

-- =====================================================
-- STEP 6: Delete carts untouched for 90 days (once a night)
-- =====================================================
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

SELECT cron.unschedule('saved-carts-cleanup')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'saved-carts-cleanup');

SELECT cron.schedule(
  'saved-carts-cleanup',
  '17 3 * * *',
  $$DELETE FROM public.saved_carts WHERE updated_at < now() - interval '90 days'$$
);
