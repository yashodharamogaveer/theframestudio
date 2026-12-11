-- ============================================================================
-- FrameStudio Public Website & Admin Integration
-- Migration 0009: Remove Legacy Uploaded May-16 Logo from Website Settings
-- ============================================================================

UPDATE public.website_settings
SET
  logo_url = NULL,
  logo_path = NULL
WHERE singleton_key = 'primary'
  AND (
    COALESCE(logo_path, '') ILIKE '%chatgpt-image-may-16%'
    OR COALESCE(logo_url, '') ILIKE '%chatgpt-image-may-16%'
  );

UPDATE public.website_settings
SET
  favicon_url = NULL,
  favicon_path = NULL
WHERE singleton_key = 'primary'
  AND (
    COALESCE(favicon_path, '') ILIKE '%chatgpt-image-may-16%'
    OR COALESCE(favicon_url, '') ILIKE '%chatgpt-image-may-16%'
  );
