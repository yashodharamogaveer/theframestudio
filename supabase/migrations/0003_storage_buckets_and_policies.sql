-- ============================================================================
-- FrameStudio Admin Management System
-- Migration 0003: Supabase Storage Buckets & Strict Admin Storage Policies
-- ============================================================================

-- Create private, MIME-restricted Storage buckets (never store raw video binary in PostgreSQL)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'portfolio-videos',
    'portfolio-videos',
    false,
    524288000, -- 500 MB per video
    ARRAY['video/mp4', 'video/quicktime']
  ),
  (
    'portfolio-thumbnails',
    'portfolio-thumbnails',
    false,
    10485760, -- 10 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'website-media',
    'website-media',
    false,
    20971520, -- 20 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/x-icon', 'video/mp4', 'video/quicktime']
  ),
  (
    'admin-avatars',
    'admin-avatars',
    false,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Restrict Storage object access strictly to verified active administrators
DROP POLICY IF EXISTS "framestudio_storage_select_admin" ON storage.objects;
CREATE POLICY "framestudio_storage_select_admin" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media', 'admin-avatars')
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "framestudio_storage_insert_admin" ON storage.objects;
CREATE POLICY "framestudio_storage_insert_admin" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media', 'admin-avatars')
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "framestudio_storage_update_admin" ON storage.objects;
CREATE POLICY "framestudio_storage_update_admin" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media', 'admin-avatars')
    AND public.is_active_admin()
  )
  WITH CHECK (
    bucket_id IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media', 'admin-avatars')
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "framestudio_storage_delete_admin" ON storage.objects;
CREATE POLICY "framestudio_storage_delete_admin" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media', 'admin-avatars')
    AND public.is_active_admin()
  );
