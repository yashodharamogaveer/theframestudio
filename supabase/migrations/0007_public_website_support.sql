-- ============================================================================
-- FrameStudio Public Website & Admin Integration
-- Migration 0007: Public Website Schema Extensions, Process Steps, Public RLS & Enquiry RPC
-- ============================================================================

-- 1. PROCESS STEPS TABLE
CREATE TABLE IF NOT EXISTS public.process_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_number INTEGER NOT NULL DEFAULT 1 CHECK (step_number >= 1),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_process_steps_order ON public.process_steps(display_order, step_number);

DROP TRIGGER IF EXISTS trg_process_steps_updated_at ON public.process_steps;
CREATE TRIGGER trg_process_steps_updated_at
BEFORE UPDATE ON public.process_steps
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.process_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "process_steps_admin_all" ON public.process_steps;
CREATE POLICY "process_steps_admin_all" ON public.process_steps
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- 2. EXTEND WEBSITE_SETTINGS FOR PUBLIC SITE CONTROLS
ALTER TABLE public.website_settings
  ADD COLUMN IF NOT EXISTS call_number TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS call_display TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS whatsapp_prefill_message TEXT DEFAULT 'Hi The Frame Studio! I would like to book a shoot.',
  ADD COLUMN IF NOT EXISTS copyright_note TEXT DEFAULT 'Prices and details to be confirmed by the studio.',
  ADD COLUMN IF NOT EXISTS hero_media_url TEXT,
  ADD COLUMN IF NOT EXISTS hero_media_path TEXT,
  ADD COLUMN IF NOT EXISTS hero_media_type TEXT NOT NULL DEFAULT 'image',
  ADD COLUMN IF NOT EXISTS voiceover_addon_price NUMERIC(12, 2) NOT NULL DEFAULT 500;

ALTER TABLE public.website_settings
  DROP CONSTRAINT IF EXISTS website_settings_hero_media_type_check;
ALTER TABLE public.website_settings
  ADD CONSTRAINT website_settings_hero_media_type_check CHECK (hero_media_type IN ('image', 'video'));

ALTER TABLE public.website_settings
  DROP CONSTRAINT IF EXISTS website_settings_voiceover_addon_price_check;
ALTER TABLE public.website_settings
  ADD CONSTRAINT website_settings_voiceover_addon_price_check CHECK (voiceover_addon_price >= 0);

-- 3. EXTEND SERVICES FOR DIVISION TABS & FEATURES LIST
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS exclusion_note TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS cta_label TEXT DEFAULT '';

ALTER TABLE public.services
  DROP CONSTRAINT IF EXISTS services_features_is_array;
ALTER TABLE public.services
  ADD CONSTRAINT services_features_is_array CHECK (jsonb_typeof(features) = 'array');

CREATE UNIQUE INDEX IF NOT EXISTS idx_services_slug_unique
  ON public.services(slug)
  WHERE slug IS NOT NULL AND slug <> '';

-- 4. EXTEND PACKAGES FOR ONE-TIME VS MONTHLY BILLING TABS
ALTER TABLE public.packages
  ADD COLUMN IF NOT EXISTS package_type TEXT NOT NULL DEFAULT 'one_time',
  ADD COLUMN IF NOT EXISTS cta_label TEXT DEFAULT '';

ALTER TABLE public.packages
  DROP CONSTRAINT IF EXISTS packages_package_type_check;
ALTER TABLE public.packages
  ADD CONSTRAINT packages_package_type_check CHECK (package_type IN ('one_time', 'monthly'));

-- 4b. EXTEND PORTFOLIO_PROJECTS FOR SHOWCASE / SAMPLE SLOTS
ALTER TABLE public.portfolio_projects
  ADD COLUMN IF NOT EXISTS accent_hue INTEGER NOT NULL DEFAULT 220;

ALTER TABLE public.portfolio_projects
  DROP CONSTRAINT IF EXISTS portfolio_projects_accent_hue_check;
ALTER TABLE public.portfolio_projects
  ADD CONSTRAINT portfolio_projects_accent_hue_check CHECK (accent_hue BETWEEN 0 AND 360);

ALTER TABLE public.portfolio_projects
  DROP CONSTRAINT IF EXISTS portfolio_projects_video_source_check;
ALTER TABLE public.portfolio_projects
  ADD CONSTRAINT portfolio_projects_video_source_check
  CHECK (video_source IN ('device', 'youtube', 'instagram', 'showcase'));

CREATE OR REPLACE FUNCTION public.validate_portfolio_project()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.video_source = 'device' AND (NEW.video_storage_path IS NULL OR trim(NEW.video_storage_path) = '') THEN
    RAISE EXCEPTION 'Device upload projects require video_storage_path';
  END IF;

  IF NEW.video_source = 'youtube' AND (NEW.youtube_video_id IS NULL OR NEW.video_url IS NULL OR trim(NEW.video_url) = '') THEN
    RAISE EXCEPTION 'YouTube projects require valid video_url and youtube_video_id';
  END IF;

  IF NEW.video_source = 'instagram' AND (NEW.instagram_shortcode IS NULL OR NEW.video_url IS NULL OR trim(NEW.video_url) = '') THEN
    RAISE EXCEPTION 'Instagram projects require valid permalink video_url and instagram_shortcode';
  END IF;

  IF NEW.status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at = timezone('utc', now());
  ELSIF NEW.status = 'draft' THEN
    NEW.published_at = NULL;
  END IF;

  RETURN NEW;
END;
$$;

-- 5. EXTEND ENQUIRIES FOR PUBLIC QUOTE & WHATSAPP FORM SUBMISSIONS
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS business_name TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS location TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS preferred_date DATE,
  ADD COLUMN IF NOT EXISTS estimated_price NUMERIC(12, 2);

ALTER TABLE public.enquiries ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.enquiries ALTER COLUMN email SET DEFAULT '';

ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_email_check;
ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_email_check
  CHECK (email IS NULL OR email = '' OR char_length(trim(email)) BETWEEN 5 AND 254);

ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_message_check;
ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_message_check
  CHECK (message IS NULL OR char_length(message) <= 5000);

ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_source_check;
ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_source_check
  CHECK (source IN ('manual', 'webhook', 'import', 'website'));

ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_estimated_price_check;
ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_estimated_price_check
  CHECK (estimated_price IS NULL OR estimated_price >= 0);

-- 6. GRANTS & PUBLIC READ-ONLY RLS POLICIES (Published/Active Records Only)
GRANT USAGE ON SCHEMA public TO anon;

GRANT SELECT ON
  public.website_settings,
  public.website_content,
  public.portfolio_categories,
  public.portfolio_projects,
  public.services,
  public.packages,
  public.testimonials,
  public.faqs,
  public.process_steps
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.process_steps TO authenticated;

-- Note: admins, admin_profiles, admin_activity_logs, media_assets, and enquiries
-- remain strictly invisible to anon.

DROP POLICY IF EXISTS "website_settings_public_select" ON public.website_settings;
CREATE POLICY "website_settings_public_select" ON public.website_settings
  FOR SELECT TO anon
  USING (singleton_key = 'primary');

DROP POLICY IF EXISTS "website_content_public_select" ON public.website_content;
CREATE POLICY "website_content_public_select" ON public.website_content
  FOR SELECT TO anon
  USING (true);

DROP POLICY IF EXISTS "portfolio_categories_public_select" ON public.portfolio_categories;
CREATE POLICY "portfolio_categories_public_select" ON public.portfolio_categories
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "portfolio_projects_public_select" ON public.portfolio_projects;
CREATE POLICY "portfolio_projects_public_select" ON public.portfolio_projects
  FOR SELECT TO anon
  USING (status = 'published');

DROP POLICY IF EXISTS "services_public_select" ON public.services;
CREATE POLICY "services_public_select" ON public.services
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "packages_public_select" ON public.packages;
CREATE POLICY "packages_public_select" ON public.packages
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "testimonials_public_select" ON public.testimonials;
CREATE POLICY "testimonials_public_select" ON public.testimonials
  FOR SELECT TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "faqs_public_select" ON public.faqs;
CREATE POLICY "faqs_public_select" ON public.faqs
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "process_steps_public_select" ON public.process_steps;
CREATE POLICY "process_steps_public_select" ON public.process_steps
  FOR SELECT TO anon
  USING (is_visible = true);

-- 7. PUBLIC ENQUIRY SUBMISSION RPC (Rate-Limited & Validated; Never Exposes SELECT to anon)
CREATE OR REPLACE FUNCTION public.submit_public_enquiry(
  p_client_name TEXT,
  p_service_interested TEXT,
  p_business_name TEXT DEFAULT '',
  p_location TEXT DEFAULT '',
  p_preferred_date DATE DEFAULT NULL,
  p_message TEXT DEFAULT '',
  p_email TEXT DEFAULT '',
  p_phone TEXT DEFAULT '',
  p_estimated_price NUMERIC DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT := left(trim(coalesce(p_client_name, '')), 140);
  v_service TEXT := left(trim(coalesce(p_service_interested, '')), 160);
  v_business TEXT := left(trim(coalesce(p_business_name, '')), 160);
  v_location TEXT := left(trim(coalesce(p_location, '')), 160);
  v_message TEXT := left(trim(coalesce(p_message, '')), 5000);
  v_email TEXT := left(lower(trim(coalesce(p_email, ''))), 254);
  v_phone TEXT := left(trim(coalesce(p_phone, '')), 40);
  v_price NUMERIC(12, 2) := CASE WHEN p_estimated_price IS NOT NULL AND p_estimated_price >= 0 THEN p_estimated_price ELSE NULL END;
  v_recent_count INTEGER;
  v_duplicate_id UUID;
  v_new_id UUID;
  v_submitted_at TIMESTAMPTZ;
BEGIN
  IF char_length(v_name) < 1 THEN
    RAISE EXCEPTION 'Name is required.';
  END IF;

  IF char_length(v_service) < 1 THEN
    RAISE EXCEPTION 'Please select a service.';
  END IF;

  IF v_email <> '' AND v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Please provide a valid email address.';
  END IF;

  -- Duplicate guard within 30 seconds
  SELECT id INTO v_duplicate_id
  FROM public.enquiries
  WHERE source = 'website'
    AND submitted_at > timezone('utc', now()) - interval '30 seconds'
    AND lower(client_name) = lower(v_name)
    AND lower(service_interested) = lower(v_service)
    AND coalesce(business_name, '') = v_business
  LIMIT 1;

  IF v_duplicate_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'id', v_duplicate_id,
      'deduplicated', true,
      'submitted_at', timezone('utc', now())
    );
  END IF;

  -- Global burst guard (max 20 website submissions per minute)
  SELECT count(*) INTO v_recent_count
  FROM public.enquiries
  WHERE source = 'website'
    AND submitted_at > timezone('utc', now()) - interval '1 minute';

  IF v_recent_count >= 20 THEN
    RAISE EXCEPTION 'Too many enquiries right now. Please try again in a moment or message us directly on WhatsApp.';
  END IF;

  IF v_message = '' THEN
    v_message := format(
      'Website enquiry for %s%s%s',
      v_service,
      CASE WHEN v_business <> '' THEN ' · ' || v_business ELSE '' END,
      CASE WHEN v_location <> '' THEN ' (' || v_location || ')' ELSE '' END
    );
  END IF;

  INSERT INTO public.enquiries (
    client_name,
    email,
    phone,
    service_interested,
    business_name,
    location,
    preferred_date,
    estimated_price,
    budget,
    message,
    status,
    source,
    is_read
  )
  VALUES (
    v_name,
    v_email,
    v_phone,
    v_service,
    v_business,
    v_location,
    p_preferred_date,
    v_price,
    CASE WHEN v_price IS NOT NULL THEN 'Est. ₹' || to_char(v_price, 'FM999,999,990') ELSE '' END,
    v_message,
    'new',
    'website',
    false
  )
  RETURNING id, submitted_at INTO v_new_id, v_submitted_at;

  RETURN jsonb_build_object(
    'id', v_new_id,
    'deduplicated', false,
    'submitted_at', v_submitted_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_public_enquiry(TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, NUMERIC) TO anon, authenticated;

-- 8. STORAGE BUCKET PUBLIC READ FOR PORTFOLIO & WEBSITE ASSETS (Keep admin-avatars private)
UPDATE storage.buckets
SET public = true
WHERE id IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media');

DROP POLICY IF EXISTS "framestudio_storage_public_read" ON storage.objects;
CREATE POLICY "framestudio_storage_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media'));
