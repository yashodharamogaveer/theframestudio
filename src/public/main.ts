import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const DEFAULT_LOGO_MARK_URL = '/assets/logo-mark.png';
const DEFAULT_LOGO_FOOTER_URL = '/assets/logo-footer.png';
const DEFAULT_HERO_IMAGE = '/assets/hero-cinema.jpg';

const cleanEnv = (val: string | undefined): string =>
  (val ?? '').trim().replace(/^["']|["']$/g, '').trim();

const rawUrl = cleanEnv(import.meta.env.VITE_SUPABASE_URL as string | undefined).replace(/\/+$/, '');
const rawAnonKey = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

const isSupabaseConfigured =
  Boolean(rawUrl) &&
  Boolean(rawAnonKey) &&
  !rawUrl.includes('YOUR_PROJECT_REF') &&
  !rawAnonKey.includes('YOUR_SUPABASE_ANON_KEY') &&
  /^https:\/\/.+\.supabase\.co$/i.test(rawUrl);

const publicSupabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

interface PublicSettings {
  agency_name: string;
  tagline: string;
  description: string;
  whatsapp_number: string;
  call_number: string;
  call_display: string;
  address: string;
  instagram_url: string;
  whatsapp_prefill_message: string;
  copyright_note: string;
  hero_media_url: string | null;
  hero_media_path: string | null;
  hero_media_type: 'image' | 'video';
  voiceover_addon_price: number;
  logo_url: string | null;
  logo_path: string | null;
  favicon_url: string | null;
  favicon_path: string | null;
  seo_meta_title: string;
  seo_meta_description: string;
  maintenance_mode: boolean;
  maintenance_message: string;
}

interface ContentBlock {
  section_key: string;
  heading: string;
  subheading: string;
  body: string;
  cta_label: string;
  metadata?: Record<string, string>;
}

interface DivisionItem {
  n: string;
  d: string;
  l: string[];
  x?: string;
  cta?: string;
}

interface PackageOneItem {
  name: string;
  price: number;
  priceDisplay: string;
  desc: string;
  cta: string;
}

interface PackageMonItem {
  name: string;
  priceDisplay: string;
  desc: string;
  cta: string;
}

interface WorkItem {
  id: string;
  category: string;
  title: string;
  desc: string;
  hue: number;
  videoSource: 'device' | 'youtube' | 'instagram' | 'showcase';
  videoUrl: string | null;
  videoStoragePath: string | null;
  youtubeId: string | null;
  instagramShortcode: string | null;
  thumbnailUrl: string | null;
  clientName: string;
  duration: string;
}

interface StepItem {
  title: string;
  desc: string;
}

interface FaqEntry {
  q: string;
  a: string;
}

const DEFAULT_SETTINGS: PublicSettings = {
  agency_name: 'The Frame Studio',
  tagline: 'Storytelling through frames',
  description:
    'Promotional films, creator reels, Instagram services and photography for brands and people in Udupi and coastal Karnataka.',
  whatsapp_number: '917349178769',
  call_number: '916360488679',
  call_display: '+91 63604 88679',
  address: 'Udupi, Karnataka',
  instagram_url: 'https://www.instagram.com/the_framestudio_/',
  whatsapp_prefill_message: 'Hi The Frame Studio! I would like to book a shoot.',
  copyright_note: 'Prices and details to be confirmed by the studio.',
  hero_media_url: null,
  hero_media_path: null,
  hero_media_type: 'image',
  voiceover_addon_price: 500,
  logo_url: null,
  logo_path: null,
  favicon_url: null,
  favicon_path: null,
  seo_meta_title: 'The Frame Studio | Video, Social & Photography in Udupi',
  seo_meta_description:
    'Promotional films, creator reels, Instagram services and photography for brands and people. Storytelling through frames.',
  maintenance_mode: false,
  maintenance_message: '',
};

const DEFAULT_MARQUEE = [
  'Promotional films',
  'Creator reels',
  'Instagram',
  'Posters',
  'Weddings',
  'Portraits',
  'Product & food',
];

const DEFAULT_DIV: DivisionItem[] = [
  {
    n: 'Frame Productions',
    d: 'Promotional, commercial and creator shoots, plus event films and weddings.',
    l: [
      'Promotional shoots for shops, restaurants and launches',
      'Commercial shoots and advertisements',
      'Creator and influencer shoots, talking-head reels',
      'Product, food and brand story videos',
      'Event, wedding and pre-wedding films',
    ],
    cta: 'Enquire about Frame Productions',
  },
  {
    n: 'Frame Social',
    d: 'Three things, done well: Instagram handling, poster design and video shoots.',
    l: [
      'Instagram account handling',
      'Monthly poster design: offers, festivals, announcements',
      'Planned reel shoots and editing',
      'Social Combo: all three in one monthly plan',
    ],
    x: 'Frame Social does not include paid ads, SEO, websites or email marketing.',
    cta: 'Enquire about Frame Social',
  },
  {
    n: 'Frame Photography',
    d: 'Weddings, celebrations, portraits and product photography.',
    l: [
      'Wedding photography and cinematography',
      'Pre-wedding, engagement, reception, anniversary',
      'Birthday and family events',
      'Portraits, model portfolios, product and food photography',
    ],
    cta: 'Enquire about Frame Photography',
  },
];

const DEFAULT_ONE: PackageOneItem[] = [
  {
    name: 'Basic poster design',
    price: 250,
    priceDisplay: 'Starting at ₹250',
    desc: 'Size, supplied content and revision limit confirmed first.',
    cta: 'Enquire',
  },
  {
    name: 'Premium promotional poster',
    price: 350,
    priceDisplay: 'Starting at ₹350',
    desc: 'More detailed promotional layouts.',
    cta: 'Enquire',
  },
  {
    name: 'Festival / offer poster',
    price: 400,
    priceDisplay: 'Starting at ₹400',
    desc: 'Versions and complexity can change the price.',
    cta: 'Enquire',
  },
  {
    name: 'Mobile reel shoot + edit',
    price: 1500,
    priceDisplay: 'Starting at ₹1,500',
    desc: 'Duration, location and deliverables confirmed.',
    cta: 'Enquire',
  },
  {
    name: 'Camera reel shoot + edit',
    price: 3000,
    priceDisplay: 'Starting at ₹3,000',
    desc: 'Equipment, crew and editing scope confirmed.',
    cta: 'Enquire',
  },
  {
    name: 'Voice-over add-on',
    price: 500,
    priceDisplay: 'Starting at ₹500',
    desc: 'Language, script and usage scope apply.',
    cta: 'Enquire',
  },
  {
    name: 'Wedding / event coverage',
    price: 0,
    priceDisplay: 'Custom quote',
    desc: 'Photography, cinematography or both. Depends on hours, team, deliverables and travel.',
    cta: 'Get a custom quote',
  },
];

const DEFAULT_MON: PackageMonItem[] = [
  {
    name: 'Instagram Handling',
    priceDisplay: 'Monthly custom price',
    desc: 'Agreed account upkeep, publishing and basic management.',
    cta: 'Get a custom quote',
  },
  {
    name: 'Poster Package',
    priceDisplay: 'Monthly custom price',
    desc: 'Monthly promotional posters, festival creatives and offers.',
    cta: 'Get a custom quote',
  },
  {
    name: 'Video Package',
    priceDisplay: 'Monthly custom price',
    desc: 'Planned shoots, reel creation and editing.',
    cta: 'Get a custom quote',
  },
  {
    name: 'Social Combo',
    priceDisplay: 'Monthly custom price',
    desc: 'Instagram handling, posters and video shoots together.',
    cta: 'Get a custom quote',
  },
];

const DEFAULT_WORK: WorkItem[] = [
  {
    id: 'w1',
    category: 'Promotional',
    title: 'Restaurant launch film',
    desc: 'Sample slot: a short promotional film.',
    hue: 210,
    videoSource: 'showcase',
    videoUrl: null,
    videoStoragePath: null,
    youtubeId: null,
    instagramShortcode: null,
    thumbnailUrl: null,
    clientName: '',
    duration: '',
  },
  {
    id: 'w2',
    category: 'Creator Content',
    title: 'Talking-head reel',
    desc: 'Sample slot: personal-brand reel.',
    hue: 280,
    videoSource: 'showcase',
    videoUrl: null,
    videoStoragePath: null,
    youtubeId: null,
    instagramShortcode: null,
    thumbnailUrl: null,
    clientName: '',
    duration: '',
  },
  {
    id: 'w3',
    category: 'Wedding',
    title: 'Wedding highlights',
    desc: 'Sample slot: highlight film and stills.',
    hue: 330,
    videoSource: 'showcase',
    videoUrl: null,
    videoStoragePath: null,
    youtubeId: null,
    instagramShortcode: null,
    thumbnailUrl: null,
    clientName: '',
    duration: '',
  },
  {
    id: 'w4',
    category: 'Photography',
    title: 'Portrait session',
    desc: 'Sample slot: studio or outdoor portraits.',
    hue: 170,
    videoSource: 'showcase',
    videoUrl: null,
    videoStoragePath: null,
    youtubeId: null,
    instagramShortcode: null,
    thumbnailUrl: null,
    clientName: '',
    duration: '',
  },
];

const DEFAULT_STEPS: StepItem[] = [
  { title: 'Enquire', desc: 'Choose a service and share the basics on WhatsApp.' },
  { title: 'Plan', desc: 'We agree concept, budget, date, location and deliverables.' },
  { title: 'Shoot', desc: 'We capture the agreed content or event.' },
  { title: 'Edit', desc: 'Editing, colour grading, design and the revisions we agreed.' },
  { title: 'Deliver', desc: 'Final files arrive by the agreed method.' },
];

const DEFAULT_FAQ: FaqEntry[] = [
  {
    q: 'How do I book?',
    a: 'Send an enquiry on WhatsApp. We discuss concept, date, location and budget, then confirm the plan and price with you.',
  },
  {
    q: 'Is the price final?',
    a: 'Starting rates apply to standard work. We confirm the final price and scope before you commit.',
  },
  {
    q: 'Do you travel?',
    a: 'Yes, for on-location shoots. Travel charges depend on distance and are confirmed in advance.',
  },
  {
    q: 'How many revisions are included?',
    a: 'Revision limits are agreed per project before the work starts.',
  },
  {
    q: 'How are files delivered?',
    a: 'Final files are delivered using the method we agree with you. Raw footage and usage rights are set out in the terms.',
  },
  {
    q: 'Can you promise followers or sales?',
    a: 'No. We create quality content and manage accounts, but we do not guarantee reach, growth or sales.',
  },
];

// Active website state
let settings: PublicSettings = { ...DEFAULT_SETTINGS };
let divList: DivisionItem[] = [...DEFAULT_DIV];
let oneList: PackageOneItem[] = [...DEFAULT_ONE];
let monList: PackageMonItem[] = [...DEFAULT_MON];
let workList: WorkItem[] = [...DEFAULT_WORK];
let stepList: StepItem[] = [...DEFAULT_STEPS];
let faqList: FaqEntry[] = [...DEFAULT_FAQ];
let marqueeItems: string[] = [...DEFAULT_MARQUEE];
let gsapInitialized = false;

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T | null;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function resolvePublicStorageUrl(
  bucket: 'portfolio-videos' | 'portfolio-thumbnails' | 'website-media',
  storagePath: string | null | undefined,
  fallbackUrl: string | null | undefined
): string | null {
  if (storagePath && publicSupabase) {
    const { data } = publicSupabase.storage.from(bucket).getPublicUrl(storagePath);
    if (data?.publicUrl) return data.publicUrl;
  }
  return isSafeUrl(fallbackUrl);
}

function sanitizePhoneDigits(num: string): string {
  const digits = num.replace(/[^0-9]/g, '');
  return digits || DEFAULT_SETTINGS.whatsapp_number;
}

function formatWhatsAppDisplay(digits: string): string {
  const clean = sanitizePhoneDigits(digits);
  if (clean.length === 12 && clean.startsWith('91')) {
    return `+${clean.slice(0, 2)} ${clean.slice(2, 7)} ${clean.slice(7)}`;
  }
  return `+${clean}`;
}

function waLink(message: string): string {
  return `https://wa.me/${sanitizePhoneDigits(settings.whatsapp_number)}?text=${encodeURIComponent(message)}`;
}

function bindWA(): void {
  document.querySelectorAll<HTMLAnchorElement>('[data-wa]').forEach((a) => {
    const msg = a.dataset.wa || settings.whatsapp_prefill_message || DEFAULT_SETTINGS.whatsapp_prefill_message;
    a.href = waLink(msg);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
}

function openWA(url: string): void {
  const displayWa = formatWhatsAppDisplay(settings.whatsapp_number);
  const fail = () => {
    const tm = $('tm');
    const ts = $('ts');
    if (tm) tm.textContent = `WhatsApp is blocked in this view. Please message us on ${displayWa}.`;
    ts?.classList.add('on');
  };
  let win: Window | null = null;
  try {
    win = window.open(url, '_blank', 'noopener');
  } catch {
    win = null;
  }
  if (!win) {
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
      window.location.href = url;
    } else {
      fail();
    }
  }
}

function vib(): void {
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(12);
    }
  } catch {
    // ignore
  }
}

function animateReRender(selector: string): void {
  if (!gsapInitialized || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll(selector);
  if (!targets.length) return;
  gsap.from(targets, {
    y: 24,
    opacity: 0,
    duration: 0.55,
    stagger: 0.06,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });
}

function renderDivisions(activeIndex = 0): void {
  const tabsEl = $('tabs');
  const panelEl = $('panel');
  if (!tabsEl || !panelEl || !divList.length) return;

  tabsEl.innerHTML = '';
  divList.forEach((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab';
    b.role = 'tab';
    b.textContent = d.n;
    b.setAttribute('aria-selected', String(i === activeIndex));
    b.addEventListener('click', () => showDiv(i));
    tabsEl.appendChild(b);
  });
  showDiv(activeIndex, false);
}

function showDiv(i: number, animate = true): void {
  const tabsEl = $('tabs');
  const panelEl = $('panel');
  if (!tabsEl || !panelEl || !divList[i]) return;

  [...tabsEl.children].forEach((b, j) => {
    b.setAttribute('aria-selected', String(i === j));
  });

  const d = divList[i];
  panelEl.innerHTML = '';
  panelEl.style.animation = 'none';
  void panelEl.offsetHeight;
  panelEl.style.animation = '';

  const left = document.createElement('div');
  const h3 = document.createElement('h3');
  h3.textContent = d.n;
  const desc = document.createElement('p');
  desc.style.margin = '12px 0 20px';
  desc.textContent = d.d;

  const cta = document.createElement('a');
  cta.className = 'btn';
  cta.textContent = d.cta || `Enquire about ${d.n}`;
  cta.dataset.wa = `Hi ${settings.agency_name}! I am interested in ${d.n}. Please share details and pricing.`;
  left.append(h3, desc, cta);

  if (d.x) {
    const note = document.createElement('div');
    note.className = 'note';
    note.textContent = d.x;
    left.append(note);
  }

  const ul = document.createElement('ul');
  d.l.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    ul.append(li);
  });

  panelEl.append(left, ul);
  bindWA();
  if (animate) animateReRender('#panel>div,#panel li');
}

function showPk(mode: 'one' | 'mon', animate = true): void {
  const ptEl = $('pt');
  const cardsEl = $('cards');
  if (!ptEl || !cardsEl) return;

  [...ptEl.children].forEach((b) => {
    const btn = b as HTMLElement;
    btn.setAttribute('aria-pressed', String(btn.dataset.k === mode));
  });

  cardsEl.innerHTML = '';
  const items =
    mode === 'one'
      ? oneList.map((x) => ({
          name: x.name,
          price: x.priceDisplay || (x.price > 0 ? `Starting at ₹${x.price.toLocaleString('en-IN')}` : 'Custom quote'),
          desc: x.desc,
          cta: x.cta || (x.price > 0 ? 'Enquire' : 'Get a custom quote'),
        }))
      : monList.map((x) => ({
          name: x.name,
          price: x.priceDisplay || 'Monthly custom price',
          desc: x.desc,
          cta: x.cta || 'Get a custom quote',
        }));

  items.forEach((x) => {
    const card = document.createElement('div');
    card.className = 'pc';

    const h3 = document.createElement('h3');
    h3.textContent = x.name;
    const pr = document.createElement('div');
    pr.className = 'pr';
    pr.textContent = x.price;
    const p = document.createElement('p');
    p.textContent = x.desc;
    const a = document.createElement('a');
    a.className = 'btn ghost sm';
    a.textContent = x.cta;
    a.dataset.wa = `Hi ${settings.agency_name}! I am interested in: ${x.name}. Please share the details and pricing.`;

    card.append(h3, pr, p, a);
    cardsEl.appendChild(card);
  });

  bindWA();
  if (animate) animateReRender('#cards .pc');
}

function closeProjectDialog(): void {
  const dg = $<HTMLDialogElement>('dg');
  const dm = $('dm');
  if (dm) {
    dm.querySelectorAll('video').forEach((v) => v.pause());
    dm.innerHTML = '';
    dm.className = 'dm';
  }
  dg?.close();
}

function openProjectDialog(w: WorkItem): void {
  const dg = $<HTMLDialogElement>('dg');
  const dt = $('dt');
  const dm = $('dm');
  const dp = $('dp');
  const db = $<HTMLAnchorElement>('db');
  if (!dg || !dt || !dm || !dp || !db) return;

  dt.textContent = w.title;
  dm.innerHTML = '';
  dm.className = 'dm';

  if (w.videoSource === 'device' && (w.videoStoragePath || w.videoUrl)) {
    const src = isSafeUrl(resolvePublicStorageUrl('portfolio-videos', w.videoStoragePath, w.videoUrl));
    if (src) {
      dm.classList.add('on');
      const vid = document.createElement('video');
      vid.src = w.thumbnailUrl ? src : `${src.split('#')[0]}#t=0.1`;
      vid.controls = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      if (w.thumbnailUrl) vid.poster = w.thumbnailUrl;
      dm.appendChild(vid);
    }
  } else if (w.videoSource === 'youtube' && w.youtubeId) {
    dm.classList.add('on');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(w.youtubeId)}?rel=0&modestbranding=1`;
    iframe.title = w.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    dm.appendChild(iframe);
  } else if (w.videoSource === 'instagram' && w.instagramShortcode) {
    dm.classList.add('on', 'ig');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.instagram.com/reel/${encodeURIComponent(w.instagramShortcode)}/embed/`;
    iframe.title = w.title;
    iframe.setAttribute('allowtransparency', 'true');
    dm.appendChild(iframe);

    const safeIgUrl = isSafeUrl(w.videoUrl || `https://www.instagram.com/reel/${w.instagramShortcode}/`);
    if (safeIgUrl) {
      const bar = document.createElement('div');
      bar.className = 'dm-meta';
      bar.innerHTML = `<span>Instagram Reel</span>`;
      const linkEl = document.createElement('a');
      linkEl.href = safeIgUrl;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.textContent = 'Open on Instagram';
      bar.appendChild(linkEl);
      dm.appendChild(bar);
    }
  } else if (w.thumbnailUrl) {
    dm.classList.add('on');
    const img = document.createElement('img');
    img.src = w.thumbnailUrl;
    img.alt = w.title;
    dm.appendChild(img);
  }

  const metaParts = [w.category, w.clientName, w.duration].filter(Boolean);
  const descText = w.desc || 'Studio production showcase.';
  dp.textContent = `${metaParts.length ? `${metaParts.join(' · ')} — ` : ''}${descText} Enquire about a similar project.`;

  db.dataset.wa = `Hi ${settings.agency_name}! I like your ${w.category} work (${w.title}). I would like something similar.`;
  bindWA();
  dg.showModal();
}

function renderPortfolio(activeCategory = 'All', animate = false): void {
  const chipsEl = $('chips');
  const gridEl = $('grid');
  if (!chipsEl || !gridEl) return;

  const cats = ['All', ...Array.from(new Set(workList.map((w) => w.category).filter(Boolean)))];
  chipsEl.innerHTML = '';
  if (cats.length <= 2) {
    chipsEl.style.display = 'none';
  } else {
    chipsEl.style.display = '';
    cats.forEach((cat) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = cat;
      b.setAttribute('aria-pressed', String(cat === activeCategory));
      b.addEventListener('click', () => renderPortfolio(cat, true));
      chipsEl.appendChild(b);
    });
  }

  gridEl.innerHTML = '';
  const filtered = workList.filter((w) => activeCategory === 'All' || w.category === activeCategory);
  filtered.forEach((w) => {
    const t = document.createElement('button');
    t.type = 'button';
    const ytFallbackThumb =
      !w.thumbnailUrl && w.videoSource === 'youtube' && w.youtubeId
        ? `https://i.ytimg.com/vi/${encodeURIComponent(w.youtubeId)}/hqdefault.jpg`
        : null;
    const resolvedThumb = w.thumbnailUrl || ytFallbackThumb;
    const deviceVideoSrc =
      !resolvedThumb && w.videoSource === 'device' && (w.videoStoragePath || w.videoUrl)
        ? isSafeUrl(resolvePublicStorageUrl('portfolio-videos', w.videoStoragePath, w.videoUrl))
        : null;

    t.className = resolvedThumb || deviceVideoSrc ? 'tile has-img' : 'tile';
    t.style.setProperty('--h', String(w.hue ?? 220));

    if (resolvedThumb) {
      const img = document.createElement('img');
      img.className = 'tile-bg';
      img.src = resolvedThumb;
      img.alt = w.title;
      img.loading = 'lazy';
      t.appendChild(img);
    } else if (deviceVideoSrc) {
      const vid = document.createElement('video');
      vid.className = 'tile-bg';
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      vid.crossOrigin = 'anonymous';
      vid.src = `${deviceVideoSrc.split('#')[0]}#t=0.1`;
      vid.setAttribute('aria-hidden', 'true');
      vid.addEventListener(
        'loadedmetadata',
        () => {
          try {
            if (vid.currentTime < 0.05 && Number.isFinite(vid.duration) && vid.duration > 0) {
              vid.currentTime = Math.min(0.1, vid.duration * 0.05);
            }
          } catch {
            // Ignore seek failure if browser restricts before playback
          }
        },
        { once: true }
      );
      t.appendChild(vid);
    }

    const play = document.createElement('div');
    play.className = 'pl';
    play.textContent = '▶';
    const small = document.createElement('small');
    small.textContent = w.category;
    const strong = document.createElement('strong');
    strong.textContent = w.title;
    const span = document.createElement('span');
    span.textContent = w.desc;

    t.append(play, small, strong, span);
    t.addEventListener('click', () => openProjectDialog(w));
    gridEl.appendChild(t);
  });

  if (animate) animateReRender('#grid .tile');
}

function populateSelects(): void {
  const qs = $<HTMLSelectElement>('qs');
  const s = $<HTMLSelectElement>('s');
  if (!qs || !s) return;

  const prevQs = qs.value;
  const prevS = s.value;
  const opts = [
    ...oneList.map((x) => x.name),
    ...monList.map((x) => x.name),
    'Photography (other)',
  ];

  qs.innerHTML = '';
  s.innerHTML = '';
  opts.forEach((o) => {
    qs.appendChild(new Option(o, o));
    s.appendChild(new Option(o, o));
  });

  if (prevQs && opts.includes(prevQs)) qs.value = prevQs;
  if (prevS && opts.includes(prevS)) s.value = prevS;
}

function est(animatePrice = false): void {
  const qs = $<HTMLSelectElement>('qs');
  const qv = $<HTMLInputElement>('qv');
  const estEl = $('est');
  const qnEl = $('qn');
  const qbEl = $<HTMLAnchorElement>('qb');
  if (!qs || !qv || !estEl || !qnEl || !qbEl) return;

  const selected = qs.value;
  const found = oneList.find((x) => x.name === selected);
  const basePrice = found ? found.price : 0;

  if (selected.toLowerCase().includes('voice-over')) {
    qv.checked = false;
  }

  const addon = Number(settings.voiceover_addon_price) || 500;
  const v = qv.checked && found && basePrice > 0 ? addon : 0;
  const total = basePrice > 0 ? basePrice + v : 0;

  estEl.textContent = total > 0 ? `₹${total.toLocaleString('en-IN')} +` : 'Custom quote';
  qnEl.textContent =
    total > 0
      ? 'Starting estimate. Final price depends on scope.'
      : 'Priced after we learn about your project.';

  qbEl.dataset.wa = `Hi ${settings.agency_name}! I am interested in: ${selected}${v ? ' with voice-over' : ''}. ${total > 0 ? `Starting estimate on website: ₹${total}. ` : ''}Please share the details.`;
  bindWA();

  if (animatePrice && gsapInitialized && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.fromTo(
      '#est',
      { scale: 0.88, opacity: 0.4, transformOrigin: 'left center' },
      { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' }
    );
  }
}

function renderSteps(activeIndex = 0): void {
  const stepsEl = $('steps');
  const sdEl = $('sd');
  if (!stepsEl || !sdEl || !stepList.length) return;

  stepsEl.innerHTML = '';
  stepList.forEach((stItem, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'step';
    b.innerHTML = `<b>${escapeHtml(stItem.title)}</b><span class="sdx">${escapeHtml(stItem.desc)}</span>`;
    b.addEventListener('click', () => showStep(i));
    stepsEl.appendChild(b);
  });
  showStep(activeIndex);
}

function showStep(i: number): void {
  const stepsEl = $('steps');
  const sdEl = $('sd');
  if (!stepsEl || !sdEl || !stepList[i]) return;
  [...stepsEl.children].forEach((b, j) => {
    b.setAttribute('aria-current', String(j === i));
  });
  sdEl.textContent = stepList[i].desc;
}

function renderFaqs(): void {
  const fqEl = $('fq');
  if (!fqEl) return;
  fqEl.innerHTML = '';
  faqList.forEach((item) => {
    const d = document.createElement('details');
    const sum = document.createElement('summary');
    sum.textContent = item.q;
    const p = document.createElement('p');
    p.textContent = item.a;
    d.append(sum, p);
    fqEl.appendChild(d);
  });
}

function renderMarquee(): void {
  const mt = $('mq-track');
  if (!mt) return;
  const items = marqueeItems.length ? marqueeItems : DEFAULT_MARQUEE;
  mt.innerHTML = items
    .map((phrase) => `<span>${escapeHtml(phrase)}</span><i>✦</i>`)
    .join('');
}

function applySettingsAndContent(contentMap: Map<string, ContentBlock>): void {
  // Maintenance mode
  const banner = $('mt-banner');
  if (settings.maintenance_mode && banner) {
    banner.textContent =
      settings.maintenance_message ||
      'Scheduled studio maintenance in progress. WhatsApp enquiries remain active.';
    document.documentElement.classList.add('maint');
  } else {
    document.documentElement.classList.remove('maint');
  }

  // Head title & meta
  if (settings.seo_meta_title) {
    document.title = settings.seo_meta_title;
  }
  const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (metaDesc && settings.seo_meta_description) {
    metaDesc.content = settings.seo_meta_description;
  }

  // Logo & favicon (ignore legacy ChatGPT May-16 upload so the initial FrameStudio logo renders)
  const isLegacyRemovedLogo = (val: string | null | undefined): boolean =>
    Boolean(val && /chatgpt-image-may-16/i.test(val));
  const activeLogoPath = isLegacyRemovedLogo(settings.logo_path) ? null : settings.logo_path;
  const activeLogoUrl = isLegacyRemovedLogo(settings.logo_url) ? null : settings.logo_url;
  const activeFavPath = isLegacyRemovedLogo(settings.favicon_path) ? null : settings.favicon_path;
  const activeFavUrl = isLegacyRemovedLogo(settings.favicon_url) ? null : settings.favicon_url;

  const resolvedLogo = resolvePublicStorageUrl('website-media', activeLogoPath, activeLogoUrl);
  const hdrLogo = $<HTMLImageElement>('hdr-logo');
  const hdrName = $('hdr-name');
  const ftrLogo = $<HTMLImageElement>('ftr-logo');
  const ftrTagline = $('ftr-tagline');

  if (hdrName) {
    hdrName.textContent = (settings.agency_name || DEFAULT_SETTINGS.agency_name).toUpperCase();
  }
  if (ftrTagline) {
    ftrTagline.textContent = (settings.tagline || DEFAULT_SETTINGS.tagline).toLowerCase();
  }

  if (resolvedLogo && hdrLogo && ftrLogo) {
    hdrLogo.src = resolvedLogo;
    hdrLogo.className = 'custom-logo';
    hdrLogo.alt = settings.agency_name || DEFAULT_SETTINGS.agency_name;
    if (hdrName) hdrName.style.display = 'none';
    ftrLogo.src = resolvedLogo;
    ftrLogo.className = 'flogo custom-logo';
    if (ftrTagline) ftrTagline.style.display = 'none';
  } else if (hdrLogo && ftrLogo) {
    hdrLogo.src = DEFAULT_LOGO_MARK_URL;
    hdrLogo.className = '';
    hdrLogo.alt = '';
    if (hdrName) hdrName.style.display = '';
    ftrLogo.src = DEFAULT_LOGO_FOOTER_URL;
    ftrLogo.className = 'flogo';
    if (ftrTagline) ftrTagline.style.display = '';
  }

  const resolvedFavicon = resolvePublicStorageUrl('website-media', activeFavPath, activeFavUrl);
  const favEl = $<HTMLLinkElement>('site-favicon');
  if (favEl) {
    favEl.href = resolvedFavicon || DEFAULT_LOGO_MARK_URL;
  }

  // Hero media
  const rawHeroMedia = resolvePublicStorageUrl(
    'website-media',
    settings.hero_media_path,
    settings.hero_media_url
  );
  const heroMedia = isSafeUrl(rawHeroMedia) || DEFAULT_HERO_IMAGE;
  const phDim = $('ph-dim');
  const phLit = $('lit');
  if (phDim && phLit) {
    if (settings.hero_media_type === 'video' && heroMedia !== DEFAULT_HERO_IMAGE) {
      [phDim, phLit].forEach((el) => {
        el.style.backgroundImage = 'none';
        el.textContent = '';
        const vid = document.createElement('video');
        vid.className = 'hero-vid';
        vid.src = heroMedia;
        vid.autoplay = true;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        el.appendChild(vid);
      });
    } else {
      const safeCssUrl = heroMedia.replace(/["'()\\\r\n]/g, '');
      [phDim, phLit].forEach((el) => {
        el.textContent = '';
        el.style.background = `url("${safeCssUrl}") center/cover`;
      });
    }
  }

  // Hero text
  const heroBlock = contentMap.get('hero');
  const heroHeadingRaw = (heroBlock?.heading || `${settings.tagline}.`).trim();
  const h1 = $('hero-h1');
  if (h1) {
    const words = heroHeadingRaw.replace(/\.$/, '').split(/\s+/).filter(Boolean);
    const last = words.pop() || 'frames';
    h1.innerHTML = `${escapeHtml(words.join(' '))} <span class="gd">${escapeHtml(last)}.</span>`;
  }
  const heroP = $('hero-p');
  if (heroP) {
    heroP.textContent = heroBlock?.body || settings.description;
  }
  const heroCta = $('hero-cta');
  if (heroCta) {
    heroCta.textContent = heroBlock?.cta_label || 'Book a Shoot';
    if (heroBlock?.metadata?.whatsapp_prefill) {
      heroCta.dataset.wa = heroBlock.metadata.whatsapp_prefill;
    }
  }
  const heroCta2 = $('hero-cta2');
  if (heroCta2 && heroBlock?.metadata?.secondary_cta) {
    heroCta2.textContent = heroBlock.metadata.secondary_cta;
  }
  const hint = $('hint');
  if (hint) {
    const isTouch = matchMedia('(hover:none)').matches;
    hint.textContent = isTouch
      ? heroBlock?.metadata?.touch_hint ||
        'Touch and drag across the frame to light the scene. Tap to snap a photo.'
      : heroBlock?.subheading ||
        'Move across the frame to light the scene. Tap to snap a photo.';
  }

  // Marquee
  const mqBlock = contentMap.get('marquee');
  if (mqBlock?.body) {
    const parts = mqBlock.body
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) marqueeItems = parts;
  }
  renderMarquee();

  // Section headings & copy
  const svcBlock = contentMap.get('services_intro');
  if (svcBlock) {
    const h2 = $('svc-h2');
    if (h2 && svcBlock.heading) {
      h2.innerHTML = escapeHtml(svcBlock.heading).replace(/\n/g, '<br>');
    }
    const p = $('svc-p');
    if (p && svcBlock.body) p.textContent = svcBlock.body;
  }

  const pkgBlock = contentMap.get('packages_intro');
  if (pkgBlock) {
    const h2 = $('pkg-h2');
    if (h2 && pkgBlock.heading) h2.textContent = pkgBlock.heading;
    const p = $('pkg-p');
    if (p && pkgBlock.body) p.textContent = pkgBlock.body;
    const note = $('pkg-note');
    if (note && pkgBlock.subheading) note.textContent = pkgBlock.subheading;
  }

  const wrkBlock = contentMap.get('portfolio_intro');
  if (wrkBlock) {
    const h2 = $('wrk-h2');
    if (h2 && wrkBlock.heading) h2.textContent = wrkBlock.heading;
    const p = $('wrk-p');
    if (p && wrkBlock.body) p.textContent = wrkBlock.body;
    const mp = $('wrk-more-p');
    if (mp && wrkBlock.subheading) mp.textContent = wrkBlock.subheading;
    const mc = $('wrk-more-cta');
    if (mc && wrkBlock.cta_label) mc.textContent = wrkBlock.cta_label;
  }

  const qtBlock = contentMap.get('quote_intro');
  if (qtBlock) {
    const h2 = $('qt-h2');
    if (h2 && qtBlock.heading) h2.textContent = qtBlock.heading;
    const p = $('qt-p');
    if (p && qtBlock.body) p.textContent = qtBlock.body;
    const cta = $('qt-cta');
    if (cta && qtBlock.cta_label) cta.textContent = qtBlock.cta_label;
  }

  const qvLbl = $('qv-lbl');
  if (qvLbl) {
    const voPrice = Number(settings.voiceover_addon_price) || 500;
    const baseTxt = qtBlock?.subheading || 'Add voice-over';
    qvLbl.textContent = `${baseTxt} (+₹${voPrice.toLocaleString('en-IN')})`;
  }

  const prcBlock = contentMap.get('process_intro');
  if (prcBlock?.heading && $('prc-h2')) {
    $('prc-h2')!.textContent = prcBlock.heading;
  }

  const faqBlock = contentMap.get('faq_intro');
  if (faqBlock?.heading && $('faq-h2')) {
    $('faq-h2')!.textContent = faqBlock.heading;
  }

  const ctBlock = contentMap.get('contact');
  if (ctBlock) {
    if ($('ct-h2') && ctBlock.heading) $('ct-h2')!.textContent = ctBlock.heading;
    if ($('ct-p') && ctBlock.body) $('ct-p')!.textContent = ctBlock.body;
    if ($('ct-cta') && ctBlock.cta_label) $('ct-cta')!.textContent = ctBlock.cta_label;
  }

  const ftrBlock = contentMap.get('footer');
  if (ftrBlock) {
    if ($('ftr-h3') && ftrBlock.heading) $('ftr-h3')!.textContent = ftrBlock.heading;
    if ($('ftr-sub') && ftrBlock.subheading) $('ftr-sub')!.textContent = ftrBlock.subheading;
    if ($('ftr-loc') && ftrBlock.body) $('ftr-loc')!.textContent = ftrBlock.body;
  } else if ($('ftr-loc') && settings.address) {
    $('ftr-loc')!.textContent = settings.address;
  }

  if ($('ftr-cp') && settings.copyright_note) {
    $('ftr-cp')!.textContent = settings.copyright_note;
  }

  // Social & contact links
  const igUrl = isSafeUrl(settings.instagram_url) || DEFAULT_SETTINGS.instagram_url;
  ['igm', 'ig', 'ig2'].forEach((id) => {
    const el = $<HTMLAnchorElement>(id);
    if (el) el.href = igUrl;
  });

  const callClean = sanitizePhoneDigits(settings.call_number || DEFAULT_SETTINGS.call_number);
  const telHref = `tel:+${callClean}`;
  ['cl', 'cl2', 'cn'].forEach((id) => {
    const el = $<HTMLAnchorElement>(id);
    if (el) el.href = telHref;
  });
  if ($('cn')) $('cn')!.textContent = settings.call_display || DEFAULT_SETTINGS.call_display;
  if ($('wn')) $('wn')!.textContent = formatWhatsAppDisplay(settings.whatsapp_number);

  // Header & Dock WhatsApp CTA labels
  const waPrefill = settings.whatsapp_prefill_message || DEFAULT_SETTINGS.whatsapp_prefill_message;
  ['hdr-wa', 'hdr-wa-mb', 'dk-wa'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.dataset.wa = waPrefill;
  });

  // Update JSON-LD
  const ldEl = document.getElementById('ld-studio');
  if (ldEl) {
    ldEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: settings.agency_name,
      slogan: settings.tagline,
      description: settings.description,
      telephone: `+${callClean}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: settings.address || 'Udupi, Karnataka',
        addressCountry: 'IN',
      },
    });
  }

  bindWA();
}

async function fetchPublicData(): Promise<Map<string, ContentBlock>> {
  const contentMap = new Map<string, ContentBlock>();
  if (!publicSupabase) return contentMap;

  try {
    const [
      settingsRes,
      contentRes,
      servicesRes,
      packagesRes,
      projectsRes,
      stepsRes,
      faqsRes,
    ] = await Promise.all([
      publicSupabase.from('website_settings').select('*').eq('singleton_key', 'primary').maybeSingle(),
      publicSupabase.from('website_content').select('*'),
      publicSupabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      publicSupabase
        .from('packages')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      publicSupabase
        .from('portfolio_projects')
        .select('*, category:portfolio_categories(name)')
        .eq('status', 'published')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false }),
      publicSupabase
        .from('process_steps')
        .select('*')
        .eq('is_visible', true)
        .order('display_order', { ascending: true }),
      publicSupabase
        .from('faqs')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
    ]);

    if (settingsRes.data) {
      const s = settingsRes.data as Record<string, unknown>;
      settings = {
        ...DEFAULT_SETTINGS,
        agency_name: String(s.agency_name || DEFAULT_SETTINGS.agency_name),
        tagline: String(s.tagline || DEFAULT_SETTINGS.tagline),
        description: String(s.description || DEFAULT_SETTINGS.description),
        whatsapp_number: String(s.whatsapp_number || DEFAULT_SETTINGS.whatsapp_number),
        call_number: String(s.call_number || s.contact_phone || DEFAULT_SETTINGS.call_number),
        call_display: String(s.call_display || s.contact_phone || DEFAULT_SETTINGS.call_display),
        address: String(s.address || DEFAULT_SETTINGS.address),
        instagram_url: String(s.instagram_url || DEFAULT_SETTINGS.instagram_url),
        whatsapp_prefill_message: String(
          s.whatsapp_prefill_message || DEFAULT_SETTINGS.whatsapp_prefill_message
        ),
        copyright_note: String(s.copyright_note || DEFAULT_SETTINGS.copyright_note),
        hero_media_url: (s.hero_media_url as string | null) ?? null,
        hero_media_path: (s.hero_media_path as string | null) ?? null,
        hero_media_type: s.hero_media_type === 'video' ? 'video' : 'image',
        voiceover_addon_price: Number(s.voiceover_addon_price ?? DEFAULT_SETTINGS.voiceover_addon_price),
        logo_url: (s.logo_url as string | null) ?? null,
        logo_path: (s.logo_path as string | null) ?? null,
        favicon_url: (s.favicon_url as string | null) ?? null,
        favicon_path: (s.favicon_path as string | null) ?? null,
        seo_meta_title: String(s.seo_meta_title || DEFAULT_SETTINGS.seo_meta_title),
        seo_meta_description: String(s.seo_meta_description || DEFAULT_SETTINGS.seo_meta_description),
        maintenance_mode: Boolean(s.maintenance_mode),
        maintenance_message: String(s.maintenance_message || ''),
      };
    }

    if (contentRes.data) {
      (contentRes.data as ContentBlock[]).forEach((block) => {
        if (block.section_key) contentMap.set(block.section_key, block);
      });
    }

    if (servicesRes.data && servicesRes.data.length > 0) {
      divList = (servicesRes.data as Array<Record<string, unknown>>).map((row) => {
        const feats = Array.isArray(row.features)
          ? row.features.map((f) => String(f)).filter(Boolean)
          : [];
        return {
          n: String(row.title || ''),
          d: String(row.description || ''),
          l: feats.length > 0 ? feats : [String(row.pricing_info || row.description || '')].filter(Boolean),
          x: row.exclusion_note ? String(row.exclusion_note) : undefined,
          cta: row.cta_label ? String(row.cta_label) : undefined,
        };
      });
    }

    if (packagesRes.data && packagesRes.data.length > 0) {
      const rows = packagesRes.data as Array<Record<string, unknown>>;
      const oneRows = rows.filter((r) => (r.package_type || 'one_time') === 'one_time');
      const monRows = rows.filter((r) => r.package_type === 'monthly');

      if (oneRows.length > 0) {
        oneList = oneRows.map((r) => {
          const numPrice = r.price_amount != null ? Number(r.price_amount) : 0;
          return {
            name: String(r.name || ''),
            price: Number.isNaN(numPrice) ? 0 : numPrice,
            priceDisplay: String(
              r.price_display ||
                (numPrice > 0 ? `Starting at ₹${numPrice.toLocaleString('en-IN')}` : 'Custom quote')
            ),
            desc: String(r.description || ''),
            cta: String(r.cta_label || (numPrice > 0 ? 'Enquire' : 'Get a custom quote')),
          };
        });
      }

      if (monRows.length > 0) {
        monList = monRows.map((r) => ({
          name: String(r.name || ''),
          priceDisplay: String(r.price_display || 'Monthly custom price'),
          desc: String(r.description || ''),
          cta: String(r.cta_label || 'Get a custom quote'),
        }));
      }
    }

    if (projectsRes.data && projectsRes.data.length > 0) {
      workList = (projectsRes.data as Array<Record<string, unknown>>).map((p) => {
        const catObj = p.category as { name?: string } | null;
        return {
          id: String(p.id),
          category: catObj?.name || 'Studio Work',
          title: String(p.title || ''),
          desc: String(p.description || ''),
          hue: p.accent_hue != null ? Number(p.accent_hue) : 220,
          videoSource: (p.video_source as WorkItem['videoSource']) || 'showcase',
          videoUrl: (p.video_url as string | null) ?? null,
          videoStoragePath: (p.video_storage_path as string | null) ?? null,
          youtubeId: (p.youtube_video_id as string | null) ?? null,
          instagramShortcode: (p.instagram_shortcode as string | null) ?? null,
          thumbnailUrl: resolvePublicStorageUrl(
            'portfolio-thumbnails',
            p.thumbnail_path as string | null,
            p.thumbnail_url as string | null
          ),
          clientName: String(p.client_name || ''),
          duration: String(p.duration || ''),
        };
      });
    }

    if (stepsRes.data && stepsRes.data.length > 0) {
      stepList = (stepsRes.data as Array<Record<string, unknown>>).map((st) => ({
        title: String(st.title || ''),
        desc: String(st.description || ''),
      }));
    }

    if (faqsRes.data && faqsRes.data.length > 0) {
      faqList = (faqsRes.data as Array<Record<string, unknown>>).map((f) => ({
        q: String(f.question || ''),
        a: String(f.answer || ''),
      }));
    }
  } catch {
    // Graceful fallback to approved defaults
  }

  return contentMap;
}

function initInteractions(): void {
  // Mobile menu
  const mn = $('menu');
  const bg = $('bg');
  const setMenuOpen = (open: boolean) => {
    if (!mn || !bg) return;
    mn.classList.toggle('open', open);
    bg.setAttribute('aria-expanded', String(open));
    bg.textContent = open ? '✕' : '☰';
    document.documentElement.classList.toggle('mo', open);
  };
  bg?.addEventListener('click', () => setMenuOpen(!mn?.classList.contains('open')));
  mn?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setMenuOpen(false);
  });

  // Hero viewfinder + spotlight
  const stage = $('stage');
  const lit = $('lit');
  const vf = $('vf');
  const heroEl = document.querySelector<HTMLElement>('.hero');
  if (stage && lit && vf && heroEl) {
    const t0 = Date.now();
    let active = false;
    let idleTimer: number | undefined;
    let heroVisible = true;

    new IntersectionObserver((entries) => {
      heroVisible = entries[0]?.isIntersecting ?? true;
    }).observe(heroEl);

    const aim = (x: number, y: number) => {
      const r = stage.getBoundingClientRect();
      const px = x - r.left;
      const py = y - r.top;
      const lr = lit.getBoundingClientRect();
      lit.style.setProperty('--x', `${px - lr.left + r.left}px`);
      lit.style.setProperty('--y', `${py}px`);
      vf.style.transform = `translate(${px - 75}px,${py - 50}px)`;
    };

    (['pointermove', 'pointerdown'] as const).forEach((ev) => {
      heroEl.addEventListener(ev, (e) => {
        active = true;
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          active = false;
        }, 2500);
        aim(e.clientX, e.clientY);
        const hint = $('hint');
        if (hint) hint.style.opacity = '0';
      });
    });

    const drift = () => {
      if (!heroVisible || document.hidden) {
        requestAnimationFrame(drift);
        return;
      }
      const r = stage.getBoundingClientRect();
      const s = (Date.now() - t0) / 1000;
      const tc = $('tc');
      if (tc) {
        tc.textContent = `REC 00:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
      }
      if (!active && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
        const w = r.width;
        const h = r.height;
        aim(r.left + w * (0.72 + 0.12 * Math.sin(s * 0.7)), r.top + h * (0.5 + 0.18 * Math.cos(s * 0.5)));
      }
      requestAnimationFrame(drift);
    };
    drift();

    // Tap shutter flash
    const shot = () => {
      const fl = $('fl');
      if (!fl) return;
      fl.classList.remove('on');
      void fl.offsetWidth;
      fl.classList.add('on');
      vib();
    };
    let dn: { x: number; y: number; t: number } | null = null;
    heroEl.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('a,button')) return;
      if (e.pointerType === 'mouse') shot();
      else dn = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    heroEl.addEventListener('pointerup', (e) => {
      if (dn && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) < 10 && Date.now() - dn.t < 350) {
        shot();
      }
      dn = null;
    });
    heroEl.addEventListener('pointercancel', () => {
      dn = null;
    });
  }

  // Mobile swipe on services panel
  let sx = 0;
  const pn = $('panel');
  pn?.addEventListener(
    'touchstart',
    (e) => {
      sx = e.touches[0]?.clientX ?? 0;
    },
    { passive: true }
  );
  pn?.addEventListener('touchend', (e) => {
    const tabsEl = $('tabs');
    if (!tabsEl) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - sx;
    if (Math.abs(dx) < 60) return;
    const current = [...tabsEl.children].findIndex((b) => b.getAttribute('aria-selected') === 'true');
    const next = current + (dx < 0 ? 1 : -1);
    if (next >= 0 && next < divList.length) {
      showDiv(next);
      vib();
    }
  });

  // Packages toggle
  $('pt')?.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).dataset.k;
    if (k === 'one' || k === 'mon') {
      showPk(k);
    }
  });

  // Quote estimator events
  $('qs')?.addEventListener('change', () => est(true));
  $('qv')?.addEventListener('change', () => est(true));

  // Contact form submit -> Save to Supabase Enquiries RPC + Open WhatsApp
  const cf = $<HTMLFormElement>('cf');
  const cs = $<HTMLButtonElement>('cs');
  const submitEnquiry = async (e: Event) => {
    e.preventDefault();
    if (!cf || !cf.reportValidity()) return;

    const name = ($<HTMLInputElement>('n')?.value || '').trim();
    const service = ($<HTMLSelectElement>('s')?.value || '').trim();
    const business = ($<HTMLInputElement>('b')?.value || '').trim();
    const location = ($<HTMLInputElement>('l')?.value || '').trim();
    const preferredDate = ($<HTMLInputElement>('d')?.value || '').trim();
    const message = ($<HTMLTextAreaElement>('m')?.value || '').trim();

    const matchedOne = oneList.find((x) => x.name === service);
    const estPrice = matchedOne && matchedOne.price > 0 ? matchedOne.price : null;

    if (cs) cs.disabled = true;
    try {
      if (publicSupabase) {
        await publicSupabase.rpc('submit_public_enquiry', {
          p_client_name: name,
          p_service_interested: service,
          p_business_name: business,
          p_location: location,
          p_preferred_date: preferredDate || null,
          p_message: message,
          p_email: '',
          p_phone: '',
          p_estimated_price: estPrice,
        });
      }
    } catch {
      // Never block WhatsApp handoff on transient network issue
    } finally {
      if (cs) cs.disabled = false;
    }

    const waText = `Hi ${settings.agency_name}!\nI am interested in: ${service}.\nName: ${name}\nBusiness/event: ${business || '-'}\nLocation: ${location || '-'}\nPreferred date: ${preferredDate || '-'}\nDetails: ${message || '-'}\nPlease share the available packages and pricing.`;
    openWA(waLink(waText));
  };
  cf?.addEventListener('submit', (e) => void submitEnquiry(e));

  // Dialog & toast controls (strict CSP: no inline onclick)
  $('dg-close')?.addEventListener('click', closeProjectDialog);
  $('dg')?.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeProjectDialog();
  });
  $('dg')?.addEventListener('click', (e) => {
    if (e.target === $('dg')) closeProjectDialog();
  });
  $('ts-close')?.addEventListener('click', () => $('ts')?.classList.remove('on'));
  $('tc2')?.addEventListener('click', () => {
    const clean = sanitizePhoneDigits(settings.whatsapp_number);
    try {
      void navigator.clipboard.writeText(`+${clean}`);
    } catch {
      // ignore clipboard restrictions
    }
    const tc2 = $('tc2');
    if (tc2) tc2.textContent = 'Copied';
  });

  // Global WhatsApp intercept + button haptics
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('button,.btn,.wa,summary')) vib();
    const waAnchor = target.closest<HTMLAnchorElement>('[data-wa]');
    if (waAnchor && waAnchor.href) {
      e.preventDefault();
      openWA(waAnchor.href);
    }
  });

  // Scroll progress, back to top, and smooth blue-to-black shade transition
  const tp = $('tp');
  const rootStyle = document.documentElement.style;
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
  const mixRgb = (c1: [number, number, number], c2: [number, number, number], t: number) =>
    `rgb(${lerp(c1[0], c2[0], t)}, ${lerp(c1[1], c2[1], t)}, ${lerp(c1[2], c2[2], t)})`;
  const mixRgba = (
    c1: [number, number, number, number],
    c2: [number, number, number, number],
    t: number
  ) =>
    `rgba(${lerp(c1[0], c2[0], t)}, ${lerp(c1[1], c2[1], t)}, ${lerp(c1[2], c2[2], t)}, ${(c1[3] + (c2[3] - c1[3]) * t).toFixed(2)})`;

  let lastThemeT = -1;
  const updateScrollTheme = () => {
    const heroEl = document.querySelector<HTMLElement>('.hero');
    const heroH = heroEl ? heroEl.offsetHeight : window.innerHeight;
    const startY = heroH * 0.2;
    const spanY = Math.max(520, heroH * 1.45);
    const rawT = Math.min(1, Math.max(0, (window.scrollY - startY) / spanY));
    const t = Math.round(rawT * 200) / 200;
    if (t === lastThemeT) return;
    lastThemeT = t;

    rootStyle.setProperty('--bg', mixRgb([3, 8, 28], [5, 5, 5], t));
    rootStyle.setProperty('--bg2', mixRgb([7, 17, 51], [13, 13, 16], t));
    rootStyle.setProperty('--card', mixRgb([11, 22, 61], [17, 17, 21], t));
    rootStyle.setProperty('--card2', mixRgb([6, 14, 43], [11, 11, 14], t));
    rootStyle.setProperty('--line', mixRgb([30, 50, 112], [38, 38, 44], t));
    rootStyle.setProperty('--mut', mixRgb([180, 194, 230], [165, 169, 181], t));
    rootStyle.setProperty('--hdr-bg', mixRgba([3, 8, 28, 0.86], [5, 5, 5, 0.9], t));
    rootStyle.setProperty('--quote-a', mixRgb([15, 30, 82], [20, 20, 24], t));
    rootStyle.setProperty('--quote-b', mixRgb([4, 10, 34], [7, 7, 9], t));
    rootStyle.setProperty('--more-a', mixRgb([13, 27, 77], [20, 20, 24], t));
    rootStyle.setProperty('--more-b', mixRgb([5, 11, 36], [7, 7, 9], t));
    rootStyle.setProperty('--input-bg', mixRgb([5, 11, 36], [10, 10, 13], t));
    rootStyle.setProperty('--dock-bg', mixRgba([7, 17, 51, 0.88], [14, 14, 18, 0.9], t));
    rootStyle.setProperty('--ftr-end', mixRgb([1, 4, 15], [2, 2, 3], t));

    if (themeMeta) {
      themeMeta.content = t > 0.5 ? '#050505' : '#03081C';
    }
  };

  let rafPending = false;
  const onScrollUpdate = () => {
    const m = document.documentElement.scrollHeight - window.innerHeight;
    const pg = $('pg');
    if (pg) pg.style.transform = `scaleX(${m > 0 ? window.scrollY / m : 0})`;
    tp?.classList.toggle('show', window.scrollY > 600);
    if (!rafPending) {
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        updateScrollTheme();
      });
    }
  };

  updateScrollTheme();
  window.addEventListener('scroll', onScrollUpdate, { passive: true });
  window.addEventListener('resize', updateScrollTheme, { passive: true });
  tp?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Keyboard shortcuts & mobile dock focus guard
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenuOpen(false);
  });
  document.addEventListener('focusin', (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) {
      document.documentElement.classList.add('kb');
    }
  });
  document.addEventListener('focusout', () => {
    document.documentElement.classList.remove('kb');
  });

  // Fallback CSS intersection reveal if GSAP not active
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  document.querySelectorAll('.rv').forEach((el) => io.observe(el));
}

function initGsapAnimations(): void {
  const H = document.documentElement;
  const $$ = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
  const done = () => H.classList.remove('pre');

  try {
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mob = matchMedia('(max-width:700px)').matches;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    H.classList.add('gs');
    gsapInitialized = true;

    const ALL = '.tab,.pc,.tile,.more,.quote>div,.step,details,#cf>:not(br),.toggle,#panel';
    if (RM) {
      done();
      gsap.from(['.hero h1', '.hero p', '.hero .row'], { opacity: 0, duration: 0.8, stagger: 0.1 });
      $$('main>section').forEach((s) =>
        gsap.from($$('h2,.wrap>p,' + ALL, s), {
          opacity: 0,
          duration: 0.6,
          stagger: 0.04,
          scrollTrigger: { trigger: s, start: 'top 85%', once: true },
        })
      );
      window.addEventListener('load', () => ScrollTrigger.refresh());
      return;
    }

    const D = mob ? { y: 22, s: 0.06, d: 0.7 } : { y: 34, s: 0.08, d: 0.8 };
    const split = (el: HTMLElement | null): HTMLElement[] => {
      if (!el) return [];
      const out: HTMLElement[] = [];
      (function walk(n: Node) {
        [...n.childNodes].forEach((c) => {
          if (c.nodeType === 3) {
            const frag = document.createDocumentFragment();
            (c.textContent || '').split(/(\s+)/).forEach((w) => {
              if (!w) return;
              if (/^\s+$/.test(w)) {
                frag.append(' ');
                return;
              }
              const outer = document.createElement('span');
              const inner = document.createElement('span');
              outer.className = 'w';
              inner.className = 'wi';
              inner.textContent = w;
              outer.append(inner);
              frag.append(outer);
              out.push(inner);
            });
            c.parentNode?.replaceChild(frag, c);
          } else if (c.nodeType === 1) {
            walk(c);
          }
        });
      })(el);
      return out;
    };

    const hw = split(document.querySelector('.hero h1'));
    done();

    gsap
      .timeline({ defaults: { ease: 'power4.out' } })
      .from('header', { yPercent: -100, duration: 0.9, clearProps: 'transform' }, 0)
      .from('.ph', { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0)
      .from(hw, { yPercent: 115, duration: 1.1, stagger: 0.1 }, 0.2)
      .from('.hero p', { y: 26, opacity: 0, duration: 0.9 }, 0.75)
      .from('.hero .row .btn', { y: 22, opacity: 0, duration: 0.8, stagger: 0.1, clearProps: 'transform,opacity' }, 0.9)
      .from('.vf', { opacity: 0, duration: 0.8 }, 1)
      .from('.dock', { yPercent: 150, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 1.1);

    gsap.to('.hero .wrap', {
      yPercent: mob ? -8 : -14,
      opacity: mob ? 0.3 : 0.15,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 20%', scrub: 0.6 },
    });

    // Film-strip band, speeds up with scroll
    const mt = document.querySelector<HTMLElement>('.mt');
    if (mt) {
      mt.innerHTML += mt.innerHTML;
      const mq = gsap.to(mt, { xPercent: -50, repeat: -1, duration: mob ? 22 : 32, ease: 'none' });
      ScrollTrigger.create({
        onUpdate: (s) => mq.timeScale(Math.min(7, 1 + Math.abs(s.getVelocity()) / 450)),
      });
      gsap.ticker.add(() => {
        mq.timeScale(mq.timeScale() + (1 - mq.timeScale()) * 0.06);
      });
    }

    // Section reveals
    $$('main>section').forEach((sec) => {
      const w = split(sec.querySelector('h2'));
      const ps = $$('.wrap>p', sec).slice(0, 1);
      const id = sec.id;
      const els = $$(
        id === 'services'
          ? '.tab,#panel'
          : id === 'packages'
            ? '.toggle,.pc'
            : id === 'work'
              ? '.tile,.more'
              : id === 'process'
                ? '.step'
                : id === 'faq'
                  ? 'details'
                  : id === 'contact'
                    ? '#cf>:not(br)'
                    : '.quote>div',
        sec
      );
      const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 82%', once: true } });
      if (w.length) tl.from(w, { yPercent: 115, duration: 0.9, stagger: 0.07, ease: 'power4.out' });
      if (ps.length) tl.from(ps, { y: 18, opacity: 0, duration: 0.7, ease: 'power3.out' }, '-=.5');
      if (els.length) {
        tl.from(els, { y: D.y, opacity: 0, duration: D.d, stagger: D.s, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=.45');
      }
    });

    // Mobile process progress line
    if (mob) {
      const st = document.querySelector<HTMLElement>('.steps');
      if (st) {
        ScrollTrigger.create({
          trigger: st,
          start: 'top 70%',
          end: 'bottom 70%',
          scrub: true,
          onUpdate: (s) => st.style.setProperty('--p', String(s.progress)),
        });
      }
      $$('.step').forEach((s) =>
        ScrollTrigger.create({
          trigger: s,
          start: 'top 70%',
          onEnter: () => s.classList.add('on'),
          onLeaveBack: () => s.classList.remove('on'),
        })
      );
    }

    // Footer reveal
    gsap.fromTo(
      ['.flk', '.fc h3', '.fc>p', '.so', '.nums li'],
      { y: 30, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.08,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: 'footer', start: 'top 90%', once: true },
      }
    );

    // Magnetic desktop buttons
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      $$('.hero .btn,header .btn,.soc .s').forEach((b) => {
        const x = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3' });
        const y = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3' });
        b.addEventListener('pointermove', (e) => {
          const r = b.getBoundingClientRect();
          x((e.clientX - r.left - r.width / 2) * 0.25);
          y((e.clientY - r.top - r.height / 2) * 0.3);
        });
        b.addEventListener('pointerleave', () => {
          x(0);
          y(0);
        });
      });
    }

    window.addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts) {
      void document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
  } catch {
    done();
  }
}

async function bootstrap(): Promise<void> {
  // Fetch Supabase data with a 2.5s timeout guard so initial reveal never stalls offline
  const contentMap = await Promise.race([
    fetchPublicData(),
    new Promise<Map<string, ContentBlock>>((resolve) =>
      window.setTimeout(() => resolve(new Map()), 2500)
    ),
  ]);

  applySettingsAndContent(contentMap);
  renderDivisions(0);
  showPk('one', false);
  renderPortfolio('All', false);
  populateSelects();
  est(false);
  renderSteps(0);
  renderFaqs();
  initInteractions();
  initGsapAnimations();
}

void bootstrap();
