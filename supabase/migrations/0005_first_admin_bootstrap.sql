-- ============================================================================
-- FrameStudio Admin Management System
-- Migration 0005: Safe One-Time First Super-Admin Bootstrap RPC
-- ============================================================================
-- Allows the very first authenticated Supabase user to claim the initial
-- super_admin role ONLY when public.admins contains zero rows.
-- Permanently locks itself as soon as 1 admin exists.

CREATE OR REPLACE FUNCTION public.has_any_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins);
$$;

CREATE OR REPLACE FUNCTION public.claim_initial_super_admin(
  p_full_name TEXT DEFAULT 'Executive Producer'
)
RETURNS public.admins
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_admin public.admins;
  v_clean_name TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Prevent race conditions during initial bootstrap
  LOCK TABLE public.admins IN EXCLUSIVE MODE;

  IF EXISTS (SELECT 1 FROM public.admins) THEN
    RAISE EXCEPTION 'Initial super_admin has already been provisioned. Contact an existing super_admin.';
  END IF;

  SELECT email INTO v_email
  FROM auth.users
  WHERE id = v_uid;

  IF v_email IS NULL OR trim(v_email) = '' THEN
    RAISE EXCEPTION 'Authenticated user email could not be resolved';
  END IF;

  v_clean_name := COALESCE(NULLIF(trim(p_full_name), ''), split_part(v_email, '@', 1), 'Executive Producer');
  v_clean_name := left(v_clean_name, 120);

  INSERT INTO public.admins (user_id, email, role, is_active, last_login_at)
  VALUES (v_uid, lower(trim(v_email)), 'super_admin', true, timezone('utc', now()))
  RETURNING * INTO v_admin;

  INSERT INTO public.admin_profiles (admin_id, full_name, job_title)
  VALUES (v_admin.id, v_clean_name, 'Executive Producer')
  ON CONFLICT (admin_id) DO NOTHING;

  INSERT INTO public.admin_activity_logs (admin_id, actor_email, action, entity_type, entity_id, summary)
  VALUES (
    v_admin.id,
    v_admin.email,
    'initial_bootstrap',
    'admins',
    v_admin.id::text,
    'Claimed initial super_admin role'
  );

  RETURN v_admin;
END;
$$;

REVOKE ALL ON FUNCTION public.has_any_admin() FROM anon;
REVOKE ALL ON FUNCTION public.claim_initial_super_admin(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_any_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_initial_super_admin(TEXT) TO authenticated;
