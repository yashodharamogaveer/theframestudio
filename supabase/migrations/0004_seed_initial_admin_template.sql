-- ============================================================================
-- FrameStudio Admin Management System
-- Migration 0004: Trusted First-Admin Provisioning Template
-- ============================================================================
-- IMPORTANT SECURITY NOTICE:
-- Public admin self-registration is disabled. Never insert plaintext passwords
-- into migrations. Create the initial administrator in Supabase Dashboard ->
-- Authentication -> Users (or via Supabase Auth Admin API), then run the
-- parameterized block below substituting the created user's UUID and email.

/*
DO $$
DECLARE
  v_user_id UUID := '00000000-0000-0000-0000-000000000000'; -- Replace with auth.users.id
  v_email TEXT := 'admin@framestudio.example';               -- Replace with admin email
  v_full_name TEXT := 'Executive Producer';                  -- Replace with full name
  v_admin_id UUID;
BEGIN
  INSERT INTO public.admins (user_id, email, role, is_active)
  VALUES (v_user_id, lower(trim(v_email)), 'super_admin', true)
  ON CONFLICT (user_id) DO UPDATE
    SET role = 'super_admin', is_active = true
  RETURNING id INTO v_admin_id;

  INSERT INTO public.admin_profiles (admin_id, full_name, job_title)
  VALUES (v_admin_id, v_full_name, 'Executive Producer')
  ON CONFLICT (admin_id) DO NOTHING;
END $$;
*/
