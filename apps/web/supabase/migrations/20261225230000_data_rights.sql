-- Migration: Data rights and online withdrawal
-- Description:
--   1. legal_requests: withdrawals from a contract and privacy requests sent
--      through the site, with the time they arrived. Only admins can read them.
--   2. export_user_data(): everything stored about one account, as JSON.
--   3. delete_user_account(): deletes one account in a single transaction.
--      Orders stay for the accounting records, without the link to the account.
--   4. Daily clean-up of the request counters (hashed IP addresses).
-- The two functions can only be called by the server (service role), which
-- passes the id of the signed-in caller.

-- =====================================================
-- STEP 1: Requests
-- =====================================================
CREATE TABLE IF NOT EXISTS public.legal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('withdrawal', 'access', 'correction', 'deletion', 'objection')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  -- What the customer typed to identify the contract; not checked against orders
  order_ref TEXT,
  message TEXT,
  locale TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Set by hand once the request is dealt with
  handled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS legal_requests_received_at_idx ON public.legal_requests (received_at DESC);

COMMENT ON TABLE public.legal_requests IS
  'Withdrawals from a contract (section 356a BGB) and privacy requests sent through the site.';

ALTER TABLE public.legal_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read legal requests" ON public.legal_requests;
CREATE POLICY "Admins can read legal requests"
  ON public.legal_requests FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Admins can update legal requests" ON public.legal_requests;
CREATE POLICY "Admins can update legal requests"
  ON public.legal_requests FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON public.legal_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.legal_requests TO authenticated;
GRANT ALL ON public.legal_requests TO service_role;

-- =====================================================
-- STEP 2: Export
-- =====================================================
-- Rows found by email address (guest orders, newsletter, invite replies) are
-- only included when the account's address is confirmed, so nobody can read
-- someone else's data by signing up with their address.
CREATE OR REPLACE FUNCTION public.export_user_data(p_user UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT;
  v_orders UUID[];
BEGIN
  SELECT lower(u.email) INTO v_email
  FROM auth.users u
  WHERE u.id = p_user AND u.email <> '' AND u.email_confirmed_at IS NOT NULL;

  SELECT coalesce(array_agg(o.id), '{}') INTO v_orders
  FROM public.orders o
  WHERE o.user_id = p_user
     OR (o.user_id IS NULL AND lower(o.metadata->>'customer_email') = v_email);

  RETURN jsonb_build_object(
    'account', (SELECT jsonb_build_object('id', u.id, 'email', u.email, 'phone', u.phone, 'created_at', u.created_at,
                  'last_sign_in_at', u.last_sign_in_at, 'sign_in_details', u.raw_user_meta_data)
                FROM auth.users u WHERE u.id = p_user),
    'profile', (SELECT to_jsonb(p) FROM public.profiles p WHERE p.id = p_user),
    'addresses', (SELECT coalesce(jsonb_agg(to_jsonb(a)), '[]') FROM public.addresses a WHERE a.user_id = p_user),
    'orders', (SELECT coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('items',
                  (SELECT coalesce(jsonb_agg(to_jsonb(i)), '[]') FROM public.order_items i WHERE i.order_id = o.id))
                  ORDER BY o.created_at), '[]')
               FROM public.orders o WHERE o.id = ANY (v_orders)),
    'downloads', (SELECT coalesce(jsonb_agg(to_jsonb(d) - 'token_hash'), '[]')
                  FROM public.download_grants d WHERE d.user_id = p_user OR d.order_id = ANY (v_orders)),
    'paid_calls', (SELECT coalesce(jsonb_agg(to_jsonb(e) - 'token_hash' - 'nudge_token_hash'), '[]')
                   FROM public.booking_entitlements e WHERE e.order_id = ANY (v_orders)),
    'bookings', (SELECT coalesce(jsonb_agg(to_jsonb(b)), '[]')
                 FROM public.bookings b
                 WHERE b.order_id = ANY (v_orders)
                    OR b.entitlement_id IN (SELECT e.id FROM public.booking_entitlements e WHERE e.order_id = ANY (v_orders))),
    'saved_cart', (SELECT to_jsonb(c) FROM public.saved_carts c WHERE c.user_id = p_user),
    'favourites', (SELECT coalesce(jsonb_agg(to_jsonb(f)), '[]') FROM public.favorites f WHERE f.user_id = p_user),
    'posts', (SELECT coalesce(jsonb_agg(to_jsonb(p)), '[]') FROM public.posts p WHERE p.uid = p_user),
    'post_drafts', (SELECT coalesce(jsonb_agg(to_jsonb(d)), '[]') FROM public.post_drafts d WHERE d.uid = p_user),
    'post_reactions', (SELECT coalesce(jsonb_agg(to_jsonb(e)), '[]') FROM public.emotions e WHERE e.user_id = p_user),
    'experiences', (SELECT coalesce(jsonb_agg(to_jsonb(e)), '[]') FROM public.experiences e WHERE e.user_id = p_user),
    'technologies', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.technologies t WHERE t.uid = p_user),
    'leading_technologies', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.leadingtech t WHERE t.uid = p_user),
    'patient_records', (SELECT coalesce(jsonb_agg(to_jsonb(p)), '[]') FROM public.patients p WHERE p.user_id = p_user),
    'newsletter', (SELECT coalesce(jsonb_agg(to_jsonb(n) - 'token'), '[]')
                   FROM public.newsletter_subscribers n WHERE lower(n.email) = v_email),
    'invite_replies', (SELECT coalesce(jsonb_agg(to_jsonb(r)), '[]') FROM public.rsvps r WHERE lower(r.email) = v_email),
    'requests', (SELECT coalesce(jsonb_agg(to_jsonb(l)), '[]') FROM public.legal_requests l WHERE lower(l.email) = v_email)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.export_user_data(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.export_user_data(UUID) TO service_role;

-- =====================================================
-- STEP 3: Delete an account
-- =====================================================
-- Returns {"status": "deleted", "audio": [...]} with the audio files the server
-- then removes from storage, or "admin" / "patient" / "not_found" with nothing
-- changed. Admin accounts are refused so the site can't lose its owner, and
-- patient records are kept by law, so those requests are handled by hand.
CREATE OR REPLACE FUNCTION public.delete_user_account(p_user UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT;
  v_found BOOLEAN;
  v_audio JSONB;
BEGIN
  SELECT true, CASE WHEN u.email <> '' AND u.email_confirmed_at IS NOT NULL THEN lower(u.email) END
  INTO v_found, v_email
  FROM auth.users u WHERE u.id = p_user
  FOR UPDATE;

  IF v_found IS NULL THEN RETURN jsonb_build_object('status', 'not_found'); END IF;
  IF EXISTS (SELECT 1 FROM public.app_admins a WHERE a.user_id = p_user) THEN
    RETURN jsonb_build_object('status', 'admin');
  END IF;
  IF EXISTS (SELECT 1 FROM public.patients p WHERE p.user_id = p_user) THEN
    RETURN jsonb_build_object('status', 'patient');
  END IF;

  -- Only files in the user's own folder
  SELECT coalesce(jsonb_agg(DISTINCT f.audio), '[]') INTO v_audio
  FROM (
    SELECT p.audio FROM public.posts p WHERE p.uid = p_user
    UNION ALL
    SELECT d.audio FROM public.post_drafts d WHERE d.uid = p_user
  ) f
  WHERE f.audio LIKE p_user::text || '/%';

  -- Kept for the accounting records and the shop, without the account
  UPDATE public.orders SET user_id = NULL WHERE user_id = p_user;
  UPDATE public.products SET user_id = NULL WHERE user_id = p_user;
  UPDATE public.events SET organizer_id = NULL WHERE organizer_id = p_user;

  DELETE FROM public.addresses WHERE user_id = p_user;
  DELETE FROM public.emotions WHERE user_id = p_user;
  DELETE FROM public.experiences WHERE user_id = p_user;
  DELETE FROM public.technologies WHERE uid = p_user;
  DELETE FROM public.leadingtech WHERE uid = p_user;
  DELETE FROM public.posts WHERE uid = p_user;
  IF v_email IS NOT NULL THEN
    DELETE FROM public.newsletter_subscribers WHERE lower(email) = v_email;
    DELETE FROM public.rsvps WHERE lower(email) = v_email;
  END IF;
  DELETE FROM public.profiles WHERE id = p_user;
  -- Takes the saved cart, favourites, sessions and sign-in methods with it
  DELETE FROM auth.users WHERE id = p_user;

  RETURN jsonb_build_object('status', 'deleted', 'audio', v_audio);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_user_account(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_user_account(UUID) TO service_role;

-- =====================================================
-- STEP 4: Delete old request counters every night
-- =====================================================
-- The longest window counted is 10 minutes, so a day is plenty
SELECT cron.schedule(
  'rate-limit-cleanup',
  '27 3 * * *',
  $$DELETE FROM public.booking_rate_limits WHERE window_start < now() - interval '1 day'$$
);
