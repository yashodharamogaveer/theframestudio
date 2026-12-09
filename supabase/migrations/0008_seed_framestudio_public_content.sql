-- ============================================================================
-- FrameStudio Public Website & Admin Integration
-- Migration 0008: Seed Approved Public Website Content (Idempotent)
-- ============================================================================

-- 1. WEBSITE SETTINGS (Primary Singleton)
INSERT INTO public.website_settings (
  singleton_key,
  agency_name,
  tagline,
  description,
  whatsapp_number,
  call_number,
  call_display,
  address,
  instagram_url,
  whatsapp_prefill_message,
  copyright_note,
  hero_media_type,
  voiceover_addon_price,
  seo_meta_title,
  seo_meta_description
)
VALUES (
  'primary',
  'The Frame Studio',
  'Storytelling through frames',
  'Promotional films, creator reels, Instagram services and photography for brands and people in Udupi and coastal Karnataka.',
  '917349178769',
  '916360488679',
  '+91 63604 88679',
  'Udupi, Karnataka',
  'https://www.instagram.com/the_framestudio_/',
  'Hi The Frame Studio! I would like to book a shoot.',
  'Prices and details to be confirmed by the studio.',
  'image',
  500,
  'The Frame Studio | Video, Social & Photography in Udupi',
  'Promotional films, creator reels, Instagram services and photography for brands and people. Storytelling through frames.'
)
ON CONFLICT (singleton_key) DO UPDATE SET
  agency_name = EXCLUDED.agency_name,
  tagline = EXCLUDED.tagline,
  description = EXCLUDED.description,
  whatsapp_number = EXCLUDED.whatsapp_number,
  call_number = EXCLUDED.call_number,
  call_display = EXCLUDED.call_display,
  address = EXCLUDED.address,
  instagram_url = EXCLUDED.instagram_url,
  whatsapp_prefill_message = EXCLUDED.whatsapp_prefill_message,
  copyright_note = EXCLUDED.copyright_note,
  hero_media_type = EXCLUDED.hero_media_type,
  voiceover_addon_price = EXCLUDED.voiceover_addon_price,
  seo_meta_title = EXCLUDED.seo_meta_title,
  seo_meta_description = EXCLUDED.seo_meta_description;

-- 2. WEBSITE CONTENT BLOCKS
INSERT INTO public.website_content (section_key, section_title, heading, subheading, body, cta_label, metadata)
VALUES
  (
    'hero',
    'Hero Banner',
    'Storytelling through frames.',
    'Move across the frame to light the scene. Tap to snap a photo.',
    'Promotional films, creator reels, Instagram services and photography for brands and people in Udupi and coastal Karnataka.',
    'Book a Shoot',
    '{"secondary_cta": "See our work", "touch_hint": "Touch and drag across the frame to light the scene. Tap to snap a photo.", "whatsapp_prefill": "Hi The Frame Studio! I am interested in a shoot. Please share the available packages."}'::jsonb
  ),
  (
    'marquee',
    'Marquee Ticker Band',
    'Featured Disciplines',
    'Pipe-separated film-strip marquee items',
    'Promotional films|Creator reels|Instagram|Posters|Weddings|Portraits|Product & food',
    '',
    '{}'::jsonb
  ),
  (
    'services_intro',
    'Services Division Intro',
    E'Three divisions.\nOne studio.',
    '',
    'One-time productions, ongoing Instagram support and photography are kept separate, so you always know what you are booking.',
    '',
    '{}'::jsonb
  ),
  (
    'packages_intro',
    'Packages & Pricing Intro',
    'Clear starting prices.',
    'Starting rates only. Final price depends on scope, duration, location and revisions, and is confirmed before booking.',
    'Standard work has a starting rate. Weddings, large events and complex productions get a custom quote.',
    '',
    '{}'::jsonb
  ),
  (
    'portfolio_intro',
    'Our Work Intro',
    'Our work.',
    'More of our work is on Instagram.',
    'A few selected projects. Tap a frame to enquire about something similar.',
    'See more on Instagram',
    '{}'::jsonb
  ),
  (
    'quote_intro',
    'Quote Estimator Intro',
    'Estimate your shoot.',
    'Add voice-over',
    'Pick a service for a starting price, then send it to us on WhatsApp.',
    'Send enquiry',
    '{}'::jsonb
  ),
  (
    'process_intro',
    'Process Timeline Intro',
    'From first message to final file.',
    '',
    '',
    '',
    '{}'::jsonb
  ),
  (
    'faq_intro',
    'FAQ Intro',
    'Questions.',
    '',
    '',
    '',
    '{}'::jsonb
  ),
  (
    'contact',
    'Contact Section',
    'Tell us about your project.',
    '',
    'WhatsApp will open with your enquiry. Press Send to contact us. Nothing is booked until we confirm.',
    'Send enquiry',
    '{}'::jsonb
  ),
  (
    'footer',
    'Footer Content',
    'Contact us',
    'Frame Productions · Frame Social · Frame Photography',
    'Udupi, Karnataka',
    'Book a Shoot',
    '{}'::jsonb
  )
ON CONFLICT (section_key) DO UPDATE SET
  section_title = EXCLUDED.section_title,
  heading = EXCLUDED.heading,
  subheading = EXCLUDED.subheading,
  body = EXCLUDED.body,
  cta_label = EXCLUDED.cta_label,
  metadata = EXCLUDED.metadata;

-- 3. PORTFOLIO CATEGORIES
INSERT INTO public.portfolio_categories (name, slug, description, display_order, is_active)
VALUES
  ('Promotional', 'promotional', 'Promotional films for shops, restaurants, launches and brands.', 1, true),
  ('Creator Content', 'creator-content', 'Talking-head reels and personal-brand creator videos.', 2, true),
  ('Wedding', 'wedding', 'Wedding highlights, pre-wedding films and celebration coverage.', 3, true),
  ('Photography', 'photography', 'Portraits, model portfolios, product and food photography.', 4, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

-- 4. PORTFOLIO PROJECTS (4 Approved Showcase Items)
INSERT INTO public.portfolio_projects (
  title,
  slug,
  description,
  category_id,
  video_source,
  accent_hue,
  is_featured,
  status,
  display_order
)
VALUES
  (
    'Restaurant launch film',
    'restaurant-launch-film',
    'Sample slot: a short promotional film.',
    (SELECT id FROM public.portfolio_categories WHERE slug = 'promotional' LIMIT 1),
    'showcase',
    210,
    true,
    'published',
    1
  ),
  (
    'Talking-head reel',
    'talking-head-reel',
    'Sample slot: personal-brand reel.',
    (SELECT id FROM public.portfolio_categories WHERE slug = 'creator-content' LIMIT 1),
    'showcase',
    280,
    true,
    'published',
    2
  ),
  (
    'Wedding highlights',
    'wedding-highlights',
    'Sample slot: highlight film and stills.',
    (SELECT id FROM public.portfolio_categories WHERE slug = 'wedding' LIMIT 1),
    'showcase',
    330,
    true,
    'published',
    3
  ),
  (
    'Portrait session',
    'portrait-session',
    'Sample slot: studio or outdoor portraits.',
    (SELECT id FROM public.portfolio_categories WHERE slug = 'photography' LIMIT 1),
    'showcase',
    170,
    true,
    'published',
    4
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  category_id = EXCLUDED.category_id,
  video_source = EXCLUDED.video_source,
  accent_hue = EXCLUDED.accent_hue,
  status = EXCLUDED.status,
  display_order = EXCLUDED.display_order;

-- 5. SERVICES (Three Divisions)
INSERT INTO public.services (
  slug,
  title,
  description,
  features,
  exclusion_note,
  cta_label,
  is_featured,
  is_active,
  display_order
)
VALUES
  (
    'frame-productions',
    'Frame Productions',
    'Promotional, commercial and creator shoots, plus event films and weddings.',
    '["Promotional shoots for shops, restaurants and launches", "Commercial shoots and advertisements", "Creator and influencer shoots, talking-head reels", "Product, food and brand story videos", "Event, wedding and pre-wedding films"]'::jsonb,
    '',
    'Enquire about Frame Productions',
    true,
    true,
    1
  ),
  (
    'frame-social',
    'Frame Social',
    'Three things, done well: Instagram handling, poster design and video shoots.',
    '["Instagram account handling", "Monthly poster design: offers, festivals, announcements", "Planned reel shoots and editing", "Social Combo: all three in one monthly plan"]'::jsonb,
    'Frame Social does not include paid ads, SEO, websites or email marketing.',
    'Enquire about Frame Social',
    true,
    true,
    2
  ),
  (
    'frame-photography',
    'Frame Photography',
    'Weddings, celebrations, portraits and product photography.',
    '["Wedding photography and cinematography", "Pre-wedding, engagement, reception, anniversary", "Birthday and family events", "Portraits, model portfolios, product and food photography"]'::jsonb,
    '',
    'Enquire about Frame Photography',
    true,
    true,
    3
  )
ON CONFLICT (slug) WHERE slug IS NOT NULL AND slug <> '' DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  features = EXCLUDED.features,
  exclusion_note = EXCLUDED.exclusion_note,
  cta_label = EXCLUDED.cta_label,
  is_featured = EXCLUDED.is_featured,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- 6. PACKAGES (One-Time & Monthly Frame Social)
INSERT INTO public.packages (name, package_type, price_display, price_amount, billing_cycle, description, features, cta_label, is_featured, is_active, display_order)
SELECT v.name, v.package_type, v.price_display, v.price_amount, v.billing_cycle, v.description, '[]'::jsonb, v.cta_label, false, true, v.display_order
FROM (
  VALUES
    ('Basic poster design', 'one_time', 'Starting at ₹250', 250::numeric, 'One-time', 'Size, supplied content and revision limit confirmed first.', 'Enquire', 1),
    ('Premium promotional poster', 'one_time', 'Starting at ₹350', 350::numeric, 'One-time', 'More detailed promotional layouts.', 'Enquire', 2),
    ('Festival / offer poster', 'one_time', 'Starting at ₹400', 400::numeric, 'One-time', 'Versions and complexity can change the price.', 'Enquire', 3),
    ('Mobile reel shoot + edit', 'one_time', 'Starting at ₹1,500', 1500::numeric, 'One-time', 'Duration, location and deliverables confirmed.', 'Enquire', 4),
    ('Camera reel shoot + edit', 'one_time', 'Starting at ₹3,000', 3000::numeric, 'One-time', 'Equipment, crew and editing scope confirmed.', 'Enquire', 5),
    ('Voice-over add-on', 'one_time', 'Starting at ₹500', 500::numeric, 'One-time', 'Language, script and usage scope apply.', 'Enquire', 6),
    ('Wedding / event coverage', 'one_time', 'Custom quote', 0::numeric, 'One-time', 'Photography, cinematography or both. Depends on hours, team, deliverables and travel.', 'Get a custom quote', 7),
    ('Instagram Handling', 'monthly', 'Monthly custom price', NULL::numeric, 'Monthly (Frame Social)', 'Agreed account upkeep, publishing and basic management.', 'Get a custom quote', 8),
    ('Poster Package', 'monthly', 'Monthly custom price', NULL::numeric, 'Monthly (Frame Social)', 'Monthly promotional posters, festival creatives and offers.', 'Get a custom quote', 9),
    ('Video Package', 'monthly', 'Monthly custom price', NULL::numeric, 'Monthly (Frame Social)', 'Planned shoots, reel creation and editing.', 'Get a custom quote', 10),
    ('Social Combo', 'monthly', 'Monthly custom price', NULL::numeric, 'Monthly (Frame Social)', 'Instagram handling, posters and video shoots together.', 'Get a custom quote', 11)
) AS v(name, package_type, price_display, price_amount, billing_cycle, description, cta_label, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.packages p
  WHERE lower(p.name) = lower(v.name) AND p.package_type = v.package_type
);

-- 7. PROCESS STEPS (5 Steps)
INSERT INTO public.process_steps (step_number, title, description, display_order, is_visible)
SELECT v.step_number, v.title, v.description, v.display_order, true
FROM (
  VALUES
    (1, 'Enquire', 'Choose a service and share the basics on WhatsApp.', 1),
    (2, 'Plan', 'We agree concept, budget, date, location and deliverables.', 2),
    (3, 'Shoot', 'We capture the agreed content or event.', 3),
    (4, 'Edit', 'Editing, colour grading, design and the revisions we agreed.', 4),
    (5, 'Deliver', 'Final files arrive by the agreed method.', 5)
) AS v(step_number, title, description, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.process_steps ps WHERE ps.step_number = v.step_number
);

-- 8. FAQS (6 Questions)
INSERT INTO public.faqs (question, answer, display_order, is_active)
SELECT v.question, v.answer, v.display_order, true
FROM (
  VALUES
    ('How do I book?', 'Send an enquiry on WhatsApp. We discuss concept, date, location and budget, then confirm the plan and price with you.', 1),
    ('Is the price final?', 'Starting rates apply to standard work. We confirm the final price and scope before you commit.', 2),
    ('Do you travel?', 'Yes, for on-location shoots. Travel charges depend on distance and are confirmed in advance.', 3),
    ('How many revisions are included?', 'Revision limits are agreed per project before the work starts.', 4),
    ('How are files delivered?', 'Final files are delivered using the method we agree with you. Raw footage and usage rights are set out in the terms.', 5),
    ('Can you promise followers or sales?', 'No. We create quality content and manage accounts, but we do not guarantee reach, growth or sales.', 6)
) AS v(question, answer, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.faqs f WHERE lower(f.question) = lower(v.question)
);
