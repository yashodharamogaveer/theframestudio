export function validateSafeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function validateOptionalUrl(raw: string): { valid: boolean; normalized: string | null; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, normalized: null };
  const safe = validateSafeHttpUrl(trimmed);
  if (!safe) {
    return { valid: false, normalized: null, error: 'URL must begin with https:// or http://' };
  }
  return { valid: true, normalized: safe };
}

export interface ParsedYouTubeResult {
  valid: boolean;
  videoId?: string;
  canonicalUrl?: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  isShort?: boolean;
  error?: string;
}

export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeResult {
  const safe = validateSafeHttpUrl(rawUrl);
  if (!safe) {
    return { valid: false, error: 'Enter a valid https:// YouTube URL.' };
  }

  try {
    const url = new URL(safe);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let videoId: string | null = null;
    let isShort = false;

    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0] ?? null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const segments = url.pathname.split('/').filter(Boolean);
      if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v');
      } else if (segments[0] === 'shorts' && segments[1]) {
        videoId = segments[1];
        isShort = true;
      } else if ((segments[0] === 'embed' || segments[0] === 'live' || segments[0] === 'v') && segments[1]) {
        videoId = segments[1];
      }
    } else {
      return { valid: false, error: 'URL must be from youtube.com or youtu.be.' };
    }

    if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return { valid: false, error: 'Could not extract a valid 11-character YouTube video ID.' };
    }

    return {
      valid: true,
      videoId,
      isShort,
      canonicalUrl: isShort
        ? `https://www.youtube.com/shorts/${videoId}`
        : `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return { valid: false, error: 'Malformed YouTube link.' };
  }
}

export interface ParsedInstagramResult {
  valid: boolean;
  shortcode?: string;
  mediaKind?: 'reel' | 'p' | 'tv';
  permalink?: string;
  embedUrl?: string;
  error?: string;
}

export function parseInstagramUrl(rawUrl: string): ParsedInstagramResult {
  const safe = validateSafeHttpUrl(rawUrl);
  if (!safe) {
    return { valid: false, error: 'Enter a valid https:// Instagram Reel or post URL.' };
  }

  try {
    const url = new URL(safe);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'instagram.com' && host !== 'instagr.am') {
      return { valid: false, error: 'URL must be from instagram.com.' };
    }

    const segments = url.pathname.split('/').filter(Boolean);
    // Supported formats: /reel/{code}/, /reels/{code}/, /p/{code}/, /tv/{code}/
    // Also handle /{username}/reel/{code}/
    let kindSegment = segments[0];
    let codeSegment = segments[1];

    if (segments.length >= 3 && (segments[1] === 'reel' || segments[1] === 'reels' || segments[1] === 'p' || segments[1] === 'tv')) {
      kindSegment = segments[1];
      codeSegment = segments[2];
    }

    if (!['reel', 'reels', 'p', 'tv'].includes(kindSegment) || !codeSegment) {
      return {
        valid: false,
        error: 'Supported formats: instagram.com/reel/..., /p/..., or /tv/...',
      };
    }

    if (!/^[A-Za-z0-9_-]{5,30}$/.test(codeSegment)) {
      return { valid: false, error: 'Invalid Instagram media shortcode.' };
    }

    const mediaKind: 'reel' | 'p' | 'tv' = kindSegment === 'reels' ? 'reel' : (kindSegment as 'reel' | 'p' | 'tv');
    const permalink = `https://www.instagram.com/${mediaKind}/${codeSegment}/`;
    const embedUrl = `https://www.instagram.com/${mediaKind}/${codeSegment}/embed/`;

    return {
      valid: true,
      shortcode: codeSegment,
      mediaKind,
      permalink,
      embedUrl,
    };
  } catch {
    return { valid: false, error: 'Malformed Instagram URL.' };
  }
}

export const MAX_VIDEO_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function validateVideoFile(file: File): Promise<{ valid: boolean; error?: string }> {
  const nameLower = file.name.toLowerCase();
  const hasValidExt = nameLower.endsWith('.mp4') || nameLower.endsWith('.mov');
  const allowedMimes = ['video/mp4', 'video/quicktime', ''];

  if (!hasValidExt || !allowedMimes.includes(file.type)) {
    return { valid: false, error: 'Only MP4 and MOV video files are supported.' };
  }

  if (file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }

  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return { valid: false, error: 'Video exceeds the 500 MB maximum file size.' };
  }

  // Verify ISO Base Media container header ("ftyp", "moov", "mdat", or "wide")
  try {
    const slice = await file.slice(0, 16).arrayBuffer();
    const bytes = new Uint8Array(slice);
    if (bytes.length >= 8) {
      const boxType = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
      if (!['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(boxType)) {
        return { valid: false, error: 'File signature does not match a valid MP4 or MOV container.' };
      }
    }
  } catch {
    // Allow if slice read fails on restricted mobile browser streams
  }

  return { valid: true };
}

export function validateImageFile(file: File, allowIconOrSvg = false): { valid: boolean; error?: string } {
  const allowed = allowIconOrSvg
    ? ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']
    : ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: allowIconOrSvg
        ? 'Supported formats: JPG, PNG, WebP, SVG, or ICO.'
        : 'Supported image formats: JPG, PNG, or WebP.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, error: 'Image file must be 10 MB or smaller.' };
  }

  return { valid: true };
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `item-${Date.now().toString(36)}`;
}

export function validateStrongPassword(password: string): { valid: boolean; error?: string } {
  if (password.length < 10) {
    return { valid: false, error: 'Password must be at least 10 characters.' };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      error: 'Include at least one uppercase letter, one lowercase letter, and one number.',
    };
  }
  return { valid: true };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

// RFC-4180 CSV escaping with spreadsheet formula-injection neutralization
export function escapeCsvCell(value: unknown): string {
  let str = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
