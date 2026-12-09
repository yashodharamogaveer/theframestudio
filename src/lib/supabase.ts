import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as tus from 'tus-js-client';
import type { StorageBucketName } from '../types/database';

const cleanEnv = (val: string | undefined): string =>
  (val ?? '').trim().replace(/^["']|["']$/g, '').trim();

const rawUrl = cleanEnv(import.meta.env.VITE_SUPABASE_URL as string | undefined).replace(/\/+$/, '');
const rawAnonKey = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

export const supabaseUrl = rawUrl;
export const isSupabaseConfigured =
  Boolean(rawUrl) &&
  Boolean(rawAnonKey) &&
  !rawUrl.includes('YOUR_PROJECT_REF') &&
  !rawAnonKey.includes('YOUR_SUPABASE_ANON_KEY') &&
  /^https:\/\/.+\.supabase\.co$/i.test(rawUrl);

const REMEMBER_PREF_KEY = 'framestudio_remember_session';

export function getRememberSessionPreference(): boolean {
  try {
    return window.localStorage.getItem(REMEMBER_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setRememberSessionPreference(remember: boolean): void {
  try {
    window.localStorage.setItem(REMEMBER_PREF_KEY, remember ? 'true' : 'false');
    if (!remember) {
      // Clear persisted Supabase auth keys from localStorage when switching to ephemeral session
      Object.keys(window.localStorage).forEach((key) => {
        if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
          window.localStorage.removeItem(key);
        }
      });
    }
  } catch {
    // Ignore storage unavailability
  }
}

const dynamicAuthStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      if (getRememberSessionPreference()) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore
    }
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: dynamicAuthStorage,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error('Supabase client is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

// In-memory signed URL cache (50-minute TTL for private RLS buckets)
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export async function getSignedStorageUrl(
  bucket: StorageBucketName,
  path: string | null | undefined,
  expiresInSeconds = 3600
): Promise<string | null> {
  if (!path || !supabase) return null;
  const cacheKey = `${bucket}:${path}`;
  const cached = signedUrlCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.url;
  }

  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) {
    return null;
  }

  signedUrlCache.set(cacheKey, {
    url: data.signedUrl,
    expiresAt: Date.now() + expiresInSeconds * 1000,
  });
  return data.signedUrl;
}

export function invalidateSignedUrl(bucket: StorageBucketName, path: string): void {
  signedUrlCache.delete(`${bucket}:${path}`);
}

export interface UploadController {
  cancel: () => void;
  promise: Promise<{ storagePath: string; signedUrl: string | null }>;
}

export function uploadStorageAsset(options: {
  bucket: StorageBucketName;
  file: File;
  folder?: string;
  registerInMediaLibrary?: boolean;
  altText?: string;
  onProgress?: (percent: number) => void;
}): UploadController {
  const client = requireSupabase();
  const folderClean = (options.folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
  const ext = options.file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const safeBase = options.file.name
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'asset';
  const storagePath = `${folderClean}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeBase}.${ext}`;

  let tusUpload: tus.Upload | null = null;
  let cancelled = false;

  const cancel = () => {
    cancelled = true;
    if (tusUpload) {
      void tusUpload.abort(true);
    }
  };

  const promise = (async () => {
    const { data: sessionData } = await client.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      throw new Error('Authentication session expired. Please sign in again.');
    }

    // Use TUS resumable upload for files > 5 MB (ideal for MP4 / MOV studio video)
    if (options.file.size > 5 * 1024 * 1024) {
      await new Promise<void>((resolve, reject) => {
        tusUpload = new tus.Upload(options.file, {
          endpoint: `${rawUrl}/storage/v1/upload/resumable`,
          retryDelays: [0, 2000, 5000, 10000],
          headers: {
            authorization: `Bearer ${accessToken}`,
            apikey: rawAnonKey,
            'x-upsert': 'false',
          },
          uploadDataDuringCreation: true,
          removeFingerprintOnSuccess: true,
          chunkSize: 6 * 1024 * 1024, // 6 MB chunk size required by Supabase TUS
          metadata: {
            bucketName: options.bucket,
            objectName: storagePath,
            contentType: options.file.type || 'application/octet-stream',
            cacheControl: '3600',
          },
          onError(error) {
            if (cancelled) {
              reject(new Error('Upload cancelled by administrator.'));
            } else {
              reject(new Error(error.message || 'Resumable upload failed.'));
            }
          },
          onProgress(bytesUploaded, bytesTotal) {
            if (bytesTotal > 0 && options.onProgress) {
              options.onProgress(Math.min(99, Math.round((bytesUploaded / bytesTotal) * 100)));
            }
          },
          onSuccess() {
            options.onProgress?.(100);
            resolve();
          },
        });

        void tusUpload.findPreviousUploads().then((previousUploads) => {
          if (cancelled) {
            reject(new Error('Upload cancelled by administrator.'));
            return;
          }
          if (previousUploads.length > 0) {
            tusUpload?.resumeFromPreviousUpload(previousUploads[0]);
          }
          tusUpload?.start();
        });
      });
    } else {
      options.onProgress?.(20);
      const { error } = await client.storage.from(options.bucket).upload(storagePath, options.file, {
        cacheControl: '3600',
        contentType: options.file.type || undefined,
        upsert: false,
      });
      if (cancelled) {
        await client.storage.from(options.bucket).remove([storagePath]);
        throw new Error('Upload cancelled by administrator.');
      }
      if (error) {
        throw new Error(error.message);
      }
      options.onProgress?.(100);
    }

    if (options.registerInMediaLibrary !== false) {
      const fileType = options.file.type.startsWith('video/') ? 'video' : 'image';
      await client.from('media_assets').insert({
        file_name: options.file.name.slice(0, 255),
        file_type: fileType,
        mime_type: options.file.type || (fileType === 'video' ? 'video/mp4' : 'image/jpeg'),
        file_size_bytes: options.file.size,
        bucket_name: options.bucket,
        storage_path: storagePath,
        folder: folderClean,
        alt_text: options.altText || '',
      });
    }

    const signedUrl = await getSignedStorageUrl(options.bucket, storagePath);
    return { storagePath, signedUrl };
  })();

  return { cancel, promise };
}

export async function removeStorageObject(bucket: StorageBucketName, path: string | null | undefined): Promise<void> {
  if (!path || !supabase) return;
  invalidateSignedUrl(bucket, path);
  await supabase.storage.from(bucket).remove([path]);
}

export async function logAdminActivity(
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.rpc('log_admin_activity', {
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId,
      p_summary: summary,
      p_metadata: metadata,
    });
  } catch {
    // Non-blocking audit call
  }
}
