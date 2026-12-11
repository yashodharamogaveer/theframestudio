import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { getSignedStorageUrl } from '../../lib/supabase';
import type { StorageBucketName } from '../../types/database';

interface StorageImageProps {
  bucket?: StorageBucketName;
  storagePath?: string | null;
  fallbackUrl?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function StorageImage({
  bucket,
  storagePath,
  fallbackUrl,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: StorageImageProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(fallbackUrl || null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    let active = true;
    setErrored(false);

    if (bucket && storagePath) {
      void getSignedStorageUrl(bucket, storagePath).then((url) => {
        if (active) {
          setResolvedUrl(url || fallbackUrl || null);
        }
      });
    } else {
      setResolvedUrl(fallbackUrl || null);
    }

    return () => {
      active = false;
    };
  }, [bucket, storagePath, fallbackUrl]);

  if (!resolvedUrl || errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1E3A2F] to-[#162C22] text-[#E4DED1] p-3 text-center ${className}`}
      >
        <Film className="w-5 h-5 text-[#C9A962] mb-1 shrink-0" />
        {fallbackLabel && (
          <span className="text-[11px] font-medium text-[#F7F4ED]/80 line-clamp-1">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

interface StorageVideoThumbProps {
  bucket?: StorageBucketName;
  storagePath?: string | null;
  fallbackUrl?: string | null;
  fallbackLabel?: string;
  className?: string;
}

export function StorageVideoThumb({
  bucket = 'portfolio-videos',
  storagePath,
  fallbackUrl,
  fallbackLabel,
  className = 'w-full h-full object-cover',
}: StorageVideoThumbProps) {
  const [videoSrc, setVideoSrc] = useState<string | null>(fallbackUrl || null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    let active = true;
    setErrored(false);
    if (bucket && storagePath) {
      void getSignedStorageUrl(bucket, storagePath, 3600).then((url) => {
        if (active) setVideoSrc(url || fallbackUrl || null);
      });
    } else {
      setVideoSrc(fallbackUrl || null);
    }
    return () => {
      active = false;
    };
  }, [bucket, storagePath, fallbackUrl]);

  if (!videoSrc || errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1E3A2F] to-[#162C22] text-[#E4DED1] p-3 text-center ${className}`}
      >
        <Film className="w-5 h-5 text-[#C9A962] mb-1 shrink-0" />
        {fallbackLabel && (
          <span className="text-[11px] font-medium text-[#F7F4ED]/80 line-clamp-1">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <video
      src={`${videoSrc.split('#')[0]}#t=0.1`}
      muted
      playsInline
      preload="metadata"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

interface ProjectThumbnailProps {
  project: {
    title: string;
    video_source: 'device' | 'youtube' | 'instagram' | 'showcase';
    video_url?: string | null;
    video_storage_path?: string | null;
    youtube_video_id?: string | null;
    thumbnail_path?: string | null;
    thumbnail_url?: string | null;
  };
  className?: string;
  fallbackLabel?: string;
}

export function ProjectThumbnail({
  project,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: ProjectThumbnailProps) {
  if (project.thumbnail_path || project.thumbnail_url) {
    return (
      <StorageImage
        bucket="portfolio-thumbnails"
        storagePath={project.thumbnail_path}
        fallbackUrl={project.thumbnail_url}
        alt={project.title}
        fallbackLabel={fallbackLabel ?? project.title}
        className={className}
      />
    );
  }

  if (project.video_source === 'youtube' && project.youtube_video_id) {
    return (
      <img
        src={`https://i.ytimg.com/vi/${encodeURIComponent(project.youtube_video_id)}/hqdefault.jpg`}
        alt={project.title}
        referrerPolicy="no-referrer"
        className={className}
      />
    );
  }

  if (project.video_source === 'device' && (project.video_storage_path || project.video_url)) {
    return (
      <StorageVideoThumb
        bucket="portfolio-videos"
        storagePath={project.video_storage_path}
        fallbackUrl={project.video_url}
        fallbackLabel={fallbackLabel ?? project.title}
        className={className}
      />
    );
  }

  return (
    <StorageImage
      bucket="portfolio-thumbnails"
      storagePath={project.thumbnail_path}
      fallbackUrl={project.thumbnail_url}
      alt={project.title}
      fallbackLabel={fallbackLabel ?? project.title}
      className={className}
    />
  );
}

