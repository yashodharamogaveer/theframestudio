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
