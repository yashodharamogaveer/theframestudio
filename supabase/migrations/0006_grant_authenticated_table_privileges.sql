-- ============================================================================
-- FrameStudio Admin Management System
-- Migration 0006: Explicit Table Privileges for Authenticated Role (with RLS)
-- ============================================================================
-- PostgreSQL enforces BOTH table-level GRANTs and Row-Level Security (RLS).
-- Anonymous users remain completely blocked; authenticated users still require
-- is_active_admin() / is_super_admin() RLS checks on every row.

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

-- Activity logs are append-only
GRANT SELECT, INSERT ON public.admin_activity_logs TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Tighten anon privileges on bootstrap helper RPCs (only authenticated callers)
REVOKE ALL ON FUNCTION public.has_any_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_initial_super_admin(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_any_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_initial_super_admin(TEXT) TO authenticated;
