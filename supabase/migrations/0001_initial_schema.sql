-- ============================================================================
-- FrameStudio Admin Management System
-- Migration 0001: Core Database Schema (Tables, Constraints, Indexes, Triggers)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- 1. ADMINS (Authoritative RBAC membership table)
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE CHECK (char_length(trim(email)) BETWEEN 5 AND 254),
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'editor')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_admins_user_id ON public.admins(user_id);
CREATE INDEX IF NOT EXISTS idx_admins_active_role ON public.admins(is_active, role);

-- 2. ADMIN PROFILES
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL UNIQUE REFERENCES public.admins(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 1 AND 120),
  job_title TEXT NOT NULL DEFAULT 'Studio Producer' CHECK (char_length(job_title) <= 120),
  avatar_url TEXT,
  avatar_path TEXT,
  phone TEXT CHECK (phone IS NULL OR char_length(phone) <= 40),
  notification_preferences JSONB NOT NULL DEFAULT '{"new_enquiry_alerts": true, "security_alerts": true, "upload_alerts": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3. WEBSITE SETTINGS (Singleton administrative configuration record)
CREATE TABLE IF NOT EXISTS public.website_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL UNIQUE DEFAULT 'primary' CHECK (singleton_key = 'primary'),
  agency_name TEXT NOT NULL DEFAULT 'FrameStudio' CHECK (char_length(trim(agency_name)) BETWEEN 1 AND 120),
  tagline TEXT DEFAULT 'Cinematic Brand & Documentary Production',
  description TEXT DEFAULT '',
  logo_url TEXT,
  logo_path TEXT,
  favicon_url TEXT,
  favicon_path TEXT,
  contact_phone TEXT DEFAULT '',
  contact_email TEXT DEFAULT '',
  whatsapp_number TEXT DEFAULT '',
  address TEXT DEFAULT '',
  google_maps_url TEXT CHECK (google_maps_url IS NULL OR google_maps_url = '' OR google_maps_url ~* '^https?://'),
  instagram_url TEXT CHECK (instagram_url IS NULL OR instagram_url = '' OR instagram_url ~* '^https?://'),
  youtube_url TEXT CHECK (youtube_url IS NULL OR youtube_url = '' OR youtube_url ~* '^https?://'),
  facebook_url TEXT CHECK (facebook_url IS NULL OR facebook_url = '' OR facebook_url ~* '^https?://'),
  seo_meta_title TEXT DEFAULT 'FrameStudio — Video Production Agency',
  seo_meta_description TEXT DEFAULT '',
  seo_og_image_url TEXT,
  seo_og_image_path TEXT,
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  maintenance_message TEXT DEFAULT 'Our studio showcase is currently undergoing scheduled updates.',
  appearance_config JSONB NOT NULL DEFAULT '{"accent": "forest", "compact_tables": false}'::jsonb,
  notification_settings JSONB NOT NULL DEFAULT '{"enquiry_email": "", "notify_on_new_enquiry": true, "notify_on_login": true}'::jsonb,
  updated_by UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. PORTFOLIO CATEGORIES
CREATE TABLE IF NOT EXISTS public.portfolio_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT DEFAULT '',
  image_url TEXT,
  image_path TEXT,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_categories_order ON public.portfolio_categories(display_order, name);

-- 5. PORTFOLIO PROJECTS
CREATE TABLE IF NOT EXISTS public.portfolio_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT DEFAULT '',
  category_id UUID REFERENCES public.portfolio_categories(id) ON DELETE SET NULL,
  video_source TEXT NOT NULL CHECK (video_source IN ('device', 'youtube', 'instagram')),
  video_url TEXT CHECK (video_url IS NULL OR video_url = '' OR video_url ~* '^https?://'),
  video_storage_path TEXT,
  youtube_video_id TEXT CHECK (youtube_video_id IS NULL OR youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  instagram_shortcode TEXT CHECK (instagram_shortcode IS NULL OR instagram_shortcode ~ '^[A-Za-z0-9_-]{5,30}$'),
  thumbnail_url TEXT,
  thumbnail_path TEXT,
  duration TEXT DEFAULT '' CHECK (char_length(duration) <= 20),
  client_name TEXT DEFAULT '' CHECK (char_length(client_name) <= 120),
  shoot_year INTEGER CHECK (shoot_year IS NULL OR shoot_year BETWEEN 1990 AND 2100),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('published', 'draft')),
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_by UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_projects_status ON public.portfolio_projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_category ON public.portfolio_projects(category_id);
CREATE INDEX IF NOT EXISTS idx_projects_order ON public.portfolio_projects(display_order, created_at DESC);

-- Server-side project source validation trigger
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

DROP TRIGGER IF EXISTS trg_validate_portfolio_project ON public.portfolio_projects;
CREATE TRIGGER trg_validate_portfolio_project
BEFORE INSERT OR UPDATE ON public.portfolio_projects
FOR EACH ROW EXECUTE FUNCTION public.validate_portfolio_project();

-- 6. SERVICES
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  description TEXT DEFAULT '',
  image_url TEXT,
  image_path TEXT,
  pricing_info TEXT DEFAULT '' CHECK (char_length(pricing_info) <= 120),
  base_price NUMERIC(12, 2) CHECK (base_price IS NULL OR base_price >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_services_active_order ON public.services(is_active, display_order);

-- 7. PACKAGES
CREATE TABLE IF NOT EXISTS public.packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 140),
  price_display TEXT NOT NULL CHECK (char_length(trim(price_display)) BETWEEN 1 AND 80),
  price_amount NUMERIC(12, 2) CHECK (price_amount IS NULL OR price_amount >= 0),
  billing_cycle TEXT DEFAULT 'Per Production' CHECK (char_length(billing_cycle) <= 60),
  description TEXT DEFAULT '',
  features JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(features) = 'array'),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_packages_active_order ON public.packages(is_active, display_order);

-- 8. ENQUIRIES
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL CHECK (char_length(trim(client_name)) BETWEEN 1 AND 140),
  email TEXT NOT NULL CHECK (char_length(trim(email)) BETWEEN 5 AND 254),
  phone TEXT DEFAULT '' CHECK (char_length(phone) <= 40),
  service_interested TEXT DEFAULT '' CHECK (char_length(service_interested) <= 160),
  budget TEXT DEFAULT '' CHECK (char_length(budget) <= 80),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 5000),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'pending', 'completed', 'rejected')),
  admin_notes TEXT DEFAULT '',
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'webhook', 'import')),
  is_read BOOLEAN NOT NULL DEFAULT false,
  assigned_admin_id UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status ON public.enquiries(status);
CREATE INDEX IF NOT EXISTS idx_enquiries_submitted_at ON public.enquiries(submitted_at DESC);

-- 9. TESTIMONIALS
CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL CHECK (char_length(trim(client_name)) BETWEEN 1 AND 120),
  client_role TEXT DEFAULT '' CHECK (char_length(client_role) <= 120),
  client_photo_url TEXT,
  client_photo_path TEXT,
  review TEXT NOT NULL CHECK (char_length(trim(review)) BETWEEN 5 AND 2500),
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  project_name TEXT DEFAULT '' CHECK (char_length(project_name) <= 160),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_testimonials_published ON public.testimonials(is_published, is_featured);

-- 10. FAQS
CREATE TABLE IF NOT EXISTS public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL CHECK (char_length(trim(question)) BETWEEN 3 AND 400),
  answer TEXT NOT NULL CHECK (char_length(trim(answer)) BETWEEN 3 AND 4000),
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_faqs_order ON public.faqs(display_order, created_at);

-- 11. WEBSITE CONTENT (Admin CMS records for future public site consumption)
CREATE TABLE IF NOT EXISTS public.website_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE CHECK (section_key ~ '^[a-z0-9_]+$'),
  section_title TEXT NOT NULL CHECK (char_length(trim(section_title)) BETWEEN 1 AND 140),
  heading TEXT DEFAULT '',
  subheading TEXT DEFAULT '',
  body TEXT DEFAULT '',
  cta_label TEXT DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 12. MEDIA ASSETS
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL CHECK (char_length(trim(file_name)) BETWEEN 1 AND 255),
  file_type TEXT NOT NULL CHECK (file_type IN ('image', 'video')),
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes >= 0),
  bucket_name TEXT NOT NULL CHECK (bucket_name IN ('portfolio-videos', 'portfolio-thumbnails', 'website-media', 'admin-avatars')),
  storage_path TEXT NOT NULL,
  public_url TEXT,
  folder TEXT NOT NULL DEFAULT 'general' CHECK (char_length(folder) BETWEEN 1 AND 64),
  alt_text TEXT DEFAULT '',
  uploaded_by UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (bucket_name, storage_path)
);

CREATE INDEX IF NOT EXISTS idx_media_assets_type_folder ON public.media_assets(file_type, folder, created_at DESC);

-- 13. ADMIN ACTIVITY LOGS (Immutable audit trail)
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL CHECK (char_length(trim(action)) BETWEEN 1 AND 80),
  entity_type TEXT NOT NULL CHECK (char_length(trim(entity_type)) BETWEEN 1 AND 80),
  entity_id TEXT,
  summary TEXT NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 500),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.admin_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON public.admin_activity_logs(entity_type, entity_id);

-- Attach updated_at triggers to all mutable tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admins', 'admin_profiles', 'website_settings', 'portfolio_categories',
    'portfolio_projects', 'services', 'packages', 'enquiries',
    'testimonials', 'faqs', 'website_content', 'media_assets'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Seed singleton website_settings row & default website_content blocks (idempotent)
INSERT INTO public.website_settings (singleton_key, agency_name, tagline, description)
VALUES (
  'primary',
  'FrameStudio',
  'Cinematic Video Production & Brand Storytelling',
  'Full-service commercial film, documentary, and brand cinematography studio.'
)
ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.website_content (section_key, section_title, heading, subheading, body, cta_label)
VALUES
  ('hero', 'Hero Banner', 'Stories Framed with Purpose & Precision', 'Commercial Cinematography & Documentary Production', 'We craft tactile, atmospheric film campaigns for brands, cultural institutions, and documentary directors.', 'Start a Production'),
  ('agency_intro', 'Agency Introduction', 'A Director-Led Production House', 'From Treatment to Final Color Grade', 'FrameStudio pairs anamorphic cinema rigs with grounded documentary sensibility across commercial spots, brand films, and editorial reels.', 'Explore Capabilities'),
  ('about', 'About Studio', 'Craft Over Volume', 'Built for Directors & Producers', 'Founded by working cinematographers and editors, our studio manages pre-production, location scouting, studio lighting, sound design, and 4K HDR finishing under one roof.', 'Meet the Crew'),
  ('contact', 'Contact Section', 'Commission a Shoot', 'Los Angeles · London · Remote Worldwide', 'Share your treatment, target shoot window, and deliverables. Our executive producer responds within one business day.', 'Send Production Brief'),
  ('footer', 'Footer Content', 'FrameStudio Production Co.', 'All Rights Reserved', 'Independent commercial & documentary cinematography studio. Available for international production briefs.', 'Book Studio')
ON CONFLICT (section_key) DO NOTHING;
