export type AdminRole = 'super_admin' | 'admin' | 'editor';

export type VideoSourceType = 'device' | 'youtube' | 'instagram' | 'showcase';

export type ProjectStatus = 'published' | 'draft';

export type EnquiryStatus = 'new' | 'contacted' | 'pending' | 'completed' | 'rejected';

export type StorageBucketName =
  | 'portfolio-videos'
  | 'portfolio-thumbnails'
  | 'website-media'
  | 'admin-avatars';

export type AdminSection =
  | 'dashboard'
  | 'portfolio'
  | 'categories'
  | 'services'
  | 'packages'
  | 'enquiries'
  | 'testimonials'
  | 'faqs'
  | 'process'
  | 'media'
  | 'content'
  | 'settings';

export interface AdminRecord {
  id: string;
  user_id: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  id: string;
  admin_id: string;
  full_name: string;
  job_title: string;
  avatar_url: string | null;
  avatar_path: string | null;
  phone: string | null;
  notification_preferences: {
    new_enquiry_alerts: boolean;
    security_alerts: boolean;
    upload_alerts: boolean;
  };
  created_at: string;
  updated_at: string;
}

export interface WebsiteSettings {
  id: string;
  singleton_key: 'primary';
  agency_name: string;
  tagline: string;
  description: string;
  logo_url: string | null;
  logo_path: string | null;
  favicon_url: string | null;
  favicon_path: string | null;
  contact_phone: string;
  contact_email: string;
  whatsapp_number: string;
  call_number?: string;
  call_display?: string;
  whatsapp_prefill_message?: string;
  copyright_note?: string;
  hero_media_url?: string | null;
  hero_media_path?: string | null;
  hero_media_type?: 'image' | 'video';
  voiceover_addon_price?: number;
  address: string;
  google_maps_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  facebook_url: string | null;
  seo_meta_title: string;
  seo_meta_description: string;
  seo_og_image_url: string | null;
  seo_og_image_path: string | null;
  maintenance_mode: boolean;
  maintenance_message: string;
  appearance_config: {
    accent: 'forest' | 'olive' | 'gold';
    compact_tables: boolean;
  };
  notification_settings: {
    enquiry_email: string;
    notify_on_new_enquiry: boolean;
    notify_on_login: boolean;
  };
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PortfolioCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  image_path: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  slug: string;
  description: string;
  category_id: string | null;
  category?: { id: string; name: string } | null;
  video_source: VideoSourceType;
  video_url: string | null;
  video_storage_path: string | null;
  youtube_video_id: string | null;
  instagram_shortcode: string | null;
  thumbnail_url: string | null;
  thumbnail_path: string | null;
  accent_hue?: number;
  duration: string;
  client_name: string;
  shoot_year: number | null;
  is_featured: boolean;
  status: ProjectStatus;
  display_order: number;
  created_by: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceItem {
  id: string;
  slug?: string | null;
  title: string;
  description: string;
  image_url: string | null;
  image_path: string | null;
  pricing_info: string;
  base_price: number | null;
  features?: string[];
  exclusion_note?: string;
  cta_label?: string;
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface PackageItem {
  id: string;
  name: string;
  package_type?: 'one_time' | 'monthly';
  price_display: string;
  price_amount: number | null;
  billing_cycle: string;
  description: string;
  features: string[];
  cta_label?: string;
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface EnquiryItem {
  id: string;
  client_name: string;
  email: string;
  phone: string;
  service_interested: string;
  business_name?: string;
  location?: string;
  preferred_date?: string | null;
  estimated_price?: number | null;
  budget: string;
  message: string;
  submitted_at: string;
  status: EnquiryStatus;
  admin_notes: string;
  source: 'manual' | 'webhook' | 'import' | 'website';
  is_read: boolean;
  assigned_admin_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProcessStep {
  id: string;
  step_number: number;
  title: string;
  description: string;
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface TestimonialItem {
  id: string;
  client_name: string;
  client_role: string;
  client_photo_url: string | null;
  client_photo_path: string | null;
  review: string;
  rating: number;
  project_name: string;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WebsiteContentBlock {
  id: string;
  section_key: string;
  section_title: string;
  heading: string;
  subheading: string;
  body: string;
  cta_label: string;
  metadata: Record<string, string>;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  file_name: string;
  file_type: 'image' | 'video';
  mime_type: string;
  file_size_bytes: number;
  bucket_name: StorageBucketName;
  storage_path: string;
  public_url: string | null;
  folder: string;
  alt_text: string;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminActivityLog {
  id: string;
  admin_id: string | null;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
