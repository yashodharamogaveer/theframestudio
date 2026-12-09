-- ============================================================================
-- FrameStudio Admin Management System
-- Migration 0002: Row-Level Security (RLS), RBAC & Audit Functions
-- ============================================================================

-- 1. Trusted Admin Membership Helper Functions (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins
    WHERE user_id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins
    WHERE user_id = auth.uid()
      AND is_active = true
      AND role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_admin_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT id
  FROM public.admins
  WHERE user_id = auth.uid()
    AND is_active = true
  LIMIT 1;
$$;

-- Record login timestamp & audit entry securely without exposing UPDATE on admins table
CREATE OR REPLACE FUNCTION public.record_admin_login()
RETURNS public.admins
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin public.admins;
BEGIN
  SELECT * INTO v_admin
  FROM public.admins
  WHERE user_id = auth.uid()
    AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unauthorized: user is not an active administrator';
  END IF;

  UPDATE public.admins
  SET last_login_at = timezone('utc', now())
  WHERE id = v_admin.id
  RETURNING * INTO v_admin;

  INSERT INTO public.admin_activity_logs (admin_id, actor_email, action, entity_type, entity_id, summary)
  VALUES (v_admin.id, v_admin.email, 'login', 'auth_session', v_admin.id::text, 'Administrator signed into console');

  RETURN v_admin;
END;
$$;

-- Server-verified activity logger (never trusts client-supplied actor_email)
CREATE OR REPLACE FUNCTION public.log_admin_activity(
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT,
  p_summary TEXT,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin public.admins;
  v_log_id UUID;
BEGIN
  SELECT * INTO v_admin
  FROM public.admins
  WHERE user_id = auth.uid()
    AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unauthorized activity log attempt';
  END IF;

  INSERT INTO public.admin_activity_logs (admin_id, actor_email, action, entity_type, entity_id, summary, metadata)
  VALUES (v_admin.id, v_admin.email, left(p_action, 80), left(p_entity_type, 80), p_entity_id, left(p_summary, 500), COALESCE(p_metadata, '{}'::jsonb))
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- Prevent removing or demoting the last active super_admin
CREATE OR REPLACE FUNCTION public.guard_last_super_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  remaining_count INTEGER;
BEGIN
  IF (TG_OP = 'DELETE' AND OLD.role = 'super_admin' AND OLD.is_active = true)
     OR (TG_OP = 'UPDATE' AND OLD.role = 'super_admin' AND OLD.is_active = true AND (NEW.role <> 'super_admin' OR NEW.is_active = false)) THEN
    SELECT count(*) INTO remaining_count
    FROM public.admins
    WHERE role = 'super_admin'
      AND is_active = true
      AND id <> OLD.id;

    IF remaining_count = 0 THEN
      RAISE EXCEPTION 'Cannot demote, deactivate, or delete the last active super_admin';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_last_super_admin ON public.admins;
CREATE TRIGGER trg_guard_last_super_admin
BEFORE UPDATE OR DELETE ON public.admins
FOR EACH ROW EXECUTE FUNCTION public.guard_last_super_admin();

-- 2. Enable RLS on ALL 13 application tables
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- 3. Strict RLS Policies (Zero Anonymous Access, Anti-Privilege Escalation)

-- ADMINS: Active admins can read; ONLY super_admin can insert/update/delete
DROP POLICY IF EXISTS "admins_select_active" ON public.admins;
CREATE POLICY "admins_select_active" ON public.admins
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "admins_manage_super" ON public.admins;
CREATE POLICY "admins_manage_super" ON public.admins
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- ADMIN PROFILES: Active admins can view profiles; can only modify their OWN profile unless super_admin
DROP POLICY IF EXISTS "admin_profiles_select" ON public.admin_profiles;
CREATE POLICY "admin_profiles_select" ON public.admin_profiles
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "admin_profiles_insert_own" ON public.admin_profiles;
CREATE POLICY "admin_profiles_insert_own" ON public.admin_profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_admin()
    AND (admin_id = public.current_admin_id() OR public.is_super_admin())
  );

DROP POLICY IF EXISTS "admin_profiles_update_own" ON public.admin_profiles;
CREATE POLICY "admin_profiles_update_own" ON public.admin_profiles
  FOR UPDATE TO authenticated
  USING (
    public.is_active_admin()
    AND (admin_id = public.current_admin_id() OR public.is_super_admin())
  )
  WITH CHECK (
    public.is_active_admin()
    AND (admin_id = public.current_admin_id() OR public.is_super_admin())
  );

-- Macro for standard active-admin-only operational tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'website_settings',
    'portfolio_categories',
    'portfolio_projects',
    'services',
    'packages',
    'enquiries',
    'testimonials',
    'faqs',
    'website_content',
    'media_assets'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "%s_admin_all" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "%s_admin_all" ON public.%I FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ADMIN ACTIVITY LOGS: Immutable (SELECT + INSERT for active admins, NO UPDATE/DELETE)
DROP POLICY IF EXISTS "activity_logs_select_admin" ON public.admin_activity_logs;
CREATE POLICY "activity_logs_select_admin" ON public.admin_activity_logs
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "activity_logs_insert_admin" ON public.admin_activity_logs;
CREATE POLICY "activity_logs_insert_admin" ON public.admin_activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_admin()
    AND admin_id = public.current_admin_id()
  );

-- Revoke direct anonymous access across public schema and grant RLS-gated DML to authenticated
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.admins,
  public.admin_profiles,
  public.website_settings,
  public.portfolio_categories,
  public.portfolio_projects,
  public.services,
  public.packages,
  public.enquiries,
  public.testimonials,
  public.faqs,
  public.website_content,
  public.media_assets
TO authenticated;
GRANT SELECT, INSERT ON public.admin_activity_logs TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_admin_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_admin_login() TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_admin_activity(TEXT, TEXT, TEXT, TEXT, JSONB) TO authenticated;
