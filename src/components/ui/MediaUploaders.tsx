import { useRef, useState, type DragEvent } from 'react';
import { UploadCloud, X, Film, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { uploadStorageAsset, type UploadController } from '../../lib/supabase';
import { formatBytes, validateImageFile, validateVideoFile } from '../../lib/validators';
import type { StorageBucketName } from '../../types/database';
import { Button } from './Button';
import { StorageImage } from './StorageImage';

interface ImageUploadFieldProps {
  label: string;
  bucket: StorageBucketName;
  folder: string;
  currentPath?: string | null;
  currentUrl?: string | null;
  allowIconOrSvg?: boolean;
  onUploaded: (result: { storagePath: string; signedUrl: string | null }) => void;
  onClear?: () => void;
  hint?: string;
}

export function ImageUploadField({
  label,
  bucket,
  folder,
  currentPath,
  currentUrl,
  allowIconOrSvg = false,
  onUploaded,
  onClear,
  hint,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const check = validateImageFile(file, allowIconOrSvg);
    if (!check.valid) {
      setError(check.error || 'Invalid image file.');
      return;
    }

    setUploading(true);
    setProgress(15);
    try {
      const controller = uploadStorageAsset({
        bucket,
        file,
        folder,
        onProgress: setProgress,
      });
      const res = await controller.promise;
      onUploaded(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#16221B] tracking-wide">{label}</span>
        {(currentPath || currentUrl) && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-[#9E2A2B] hover:underline cursor-pointer"
          >
            Remove
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-xl border border-[#D8D0C0] bg-[#FCFBF8]">
        <div className="w-full sm:w-24 h-24 rounded-lg overflow-hidden border border-[#E4DED1] shrink-0 bg-[#EFE9DC]">
          {currentPath || currentUrl ? (
            <StorageImage
              bucket={bucket}
              storagePath={currentPath}
              fallbackUrl={currentUrl}
              alt={label}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#8A6F5A]">
              <ImageIcon className="w-6 h-6" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept={allowIconOrSvg ? 'image/jpeg,image/png,image/webp,image/svg+xml,image/x-icon' : 'image/jpeg,image/png,image/webp'}
            className="hidden"
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Button
            variant="outline"
            size="sm"
            loading={uploading}
            icon={<UploadCloud className="w-4 h-4" />}
            onClick={() => inputRef.current?.click()}
          >
            {currentPath || currentUrl ? 'Replace Image' : 'Upload Image'}
          </Button>
          {uploading && (
            <div className="w-full h-1.5 rounded-full bg-[#EFE9DC] overflow-hidden">
              <div
                className="h-full bg-[#162C22] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
          <p className="text-xs text-[#5E5B52]">
            {hint || 'JPG, PNG, or WebP up to 10 MB.'}
          </p>
          {error && <p className="text-xs font-medium text-[#9E2A2B]">{error}</p>}
        </div>
      </div>
    </div>
  );
}

export async function captureVideoFirstFrameFile(
  source: File | string,
  baseName = 'video-frame'
): Promise<File | null> {
  return new Promise((resolve) => {
    const isBlobFile = source instanceof File;
    const objectUrl = isBlobFile ? URL.createObjectURL(source) : source;
    const video = document.createElement('video');
    let settled = false;

    const finish = (result: File | null) => {
      if (settled) return;
      settled = true;
      video.removeAttribute('src');
      video.load();
      if (isBlobFile) URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), 10000);

    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    if (!isBlobFile) {
      video.crossOrigin = 'anonymous';
    }

    const drawFrame = () => {
      try {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) {
          window.clearTimeout(timer);
          finish(null);
          return;
        }
        const maxWidth = 1280;
        const scale = vw > maxWidth ? maxWidth / vw : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vw * scale);
        canvas.height = Math.round(vh * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          window.clearTimeout(timer);
          finish(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            window.clearTimeout(timer);
            if (!blob) {
              finish(null);
              return;
            }
            const safeBase = baseName.replace(/\.[^.]+$/, '').replace(/[^a-z0-9-_]/gi, '-') || 'video-frame';
            finish(new File([blob], `${safeBase}-thumb.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.86
        );
      } catch {
        window.clearTimeout(timer);
        finish(null);
      }
    };

    video.addEventListener(
      'loadeddata',
      () => {
        const targetTime =
          Number.isFinite(video.duration) && video.duration > 0.2 ? Math.min(0.1, video.duration * 0.05) : 0;
        if (targetTime > 0) {
          video.addEventListener('seeked', drawFrame, { once: true });
          try {
            video.currentTime = targetTime;
          } catch {
            drawFrame();
          }
        } else {
          drawFrame();
        }
      },
      { once: true }
    );

    video.addEventListener(
      'error',
      () => {
        window.clearTimeout(timer);
        finish(null);
      },
      { once: true }
    );

    video.src = objectUrl;
  });
}

interface VideoDeviceUploaderProps {
  currentStoragePath?: string | null;
  onUploaded: (storagePath: string) => void;
  onThumbnailCaptured?: (result: { storagePath: string; signedUrl: string | null }) => void;
  onClear?: () => void;
}

export function VideoDeviceUploader({
  currentStoragePath,
  onUploaded,
  onThumbnailCaptured,
  onClear,
}: VideoDeviceUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<UploadController | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startUpload = async (file: File) => {
    setError(null);
    const check = await validateVideoFile(file);
    if (!check.valid) {
      setError(check.error || 'Invalid video file.');
      return;
    }

    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    const preview = URL.createObjectURL(file);
    setLocalPreviewUrl(preview);
    setSelectedFile(file);
    setUploading(true);
    setProgress(0);

    try {
      const framePromise = onThumbnailCaptured
        ? captureVideoFirstFrameFile(file, file.name)
            .then(async (thumbFile) => {
              if (!thumbFile) return null;
              const thumbUpload = uploadStorageAsset({
                bucket: 'portfolio-thumbnails',
                file: thumbFile,
                folder: 'thumbnails',
              });
              return thumbUpload.promise;
            })
            .catch(() => null)
        : Promise.resolve(null);

      const ctrl = uploadStorageAsset({
        bucket: 'portfolio-videos',
        file,
        folder: 'projects',
        onProgress: setProgress,
      });
      controllerRef.current = ctrl;
      const [result, thumbResult] = await Promise.all([ctrl.promise, framePromise]);
      onUploaded(result.storagePath);
      if (thumbResult && onThumbnailCaptured) {
        onThumbnailCaptured(thumbResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      controllerRef.current = null;
      setUploading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) void startUpload(dropped);
  };

  const handleCancel = () => {
    controllerRef.current?.cancel();
    setUploading(false);
    setProgress(0);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".mp4,.mov,video/mp4,video/quicktime"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void startUpload(f);
          e.target.value = '';
        }}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
          dragging
            ? 'border-[#162C22] bg-[#EBF0E8]'
            : 'border-[#D8D0C0] bg-[#F7F4ED]/60 hover:border-[#B8974F]'
        }`}
      >
        <div className="w-11 h-11 rounded-xl bg-[#162C22] text-[#FCFBF8] flex items-center justify-center mx-auto mb-3">
          <Film className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-[#16221B]">
          Select MP4 or MOV master file
        </p>
        <p className="text-xs text-[#5E5B52] mt-1">
          Drag and drop on desktop or choose from mobile camera roll · Resumable upload up to 500 MB
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="primary"
            size="sm"
            disabled={uploading}
            icon={<UploadCloud className="w-4 h-4" />}
            onClick={() => inputRef.current?.click()}
          >
            {currentStoragePath ? 'Upload Replacement Video' : 'Choose MP4 / MOV'}
          </Button>
          {uploading && (
            <Button variant="danger" size="sm" icon={<X className="w-4 h-4" />} onClick={handleCancel}>
              Cancel Upload
            </Button>
          )}
        </div>

        {uploading && (
          <div className="mt-4 max-w-md mx-auto space-y-1.5 text-left">
            <div className="flex items-center justify-between text-xs font-medium text-[#16221B]">
              <span className="truncate">{selectedFile?.name}</span>
              <span className="font-mono tabular-nums">{progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E4DED1] overflow-hidden">
              <div
                className="h-full bg-[#162C22] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            {selectedFile && (
              <p className="text-[11px] text-[#5E5B52] font-mono tabular-nums">
                {formatBytes(selectedFile.size)} · TUS Resumable Transfer
              </p>
            )}
          </div>
        )}
      </div>

      {currentStoragePath && !uploading && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#EBF0E8] border border-[#C6D4BF] text-xs text-[#162C22]">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#4A5D46]" />
            <span className="font-mono truncate">{currentStoragePath}</span>
          </div>
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="text-xs font-semibold text-[#9E2A2B] hover:underline shrink-0 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {localPreviewUrl && (
        <div className="rounded-xl overflow-hidden border border-[#E4DED1] bg-[#0F1F18]">
          <video
            src={localPreviewUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-64 object-contain"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
          {error}
        </p>
      )}
    </div>
  );
}
