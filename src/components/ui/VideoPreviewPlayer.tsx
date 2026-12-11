import { useEffect, useState } from 'react';
import { ExternalLink, Film, AlertTriangle, Sparkles } from 'lucide-react';
import { getSignedStorageUrl } from '../../lib/supabase';
import { parseInstagramUrl, parseYouTubeUrl } from '../../lib/validators';
import type { PortfolioProject } from '../../types/database';
import { Button } from './Button';
import { StorageImage } from './StorageImage';

interface VideoPreviewPlayerProps {
  project: Pick<
    PortfolioProject,
    | 'title'
    | 'video_source'
    | 'video_url'
    | 'video_storage_path'
    | 'youtube_video_id'
    | 'instagram_shortcode'
  > &
    Partial<Pick<PortfolioProject, 'thumbnail_path' | 'thumbnail_url' | 'accent_hue'>>;
}

export function VideoPreviewPlayer({ project }: VideoPreviewPlayerProps) {
  const [signedVideoUrl, setSignedVideoUrl] = useState<string | null>(null);
  const [loadingSigned, setLoadingSigned] = useState(false);
  const [instagramBlocked, setInstagramBlocked] = useState(false);

  useEffect(() => {
    let active = true;
    setSignedVideoUrl(null);
    setInstagramBlocked(false);

    if (project.video_source === 'device' && project.video_storage_path) {
      setLoadingSigned(true);
      void getSignedStorageUrl('portfolio-videos', project.video_storage_path, 3600)
        .then((url) => {
          if (active) setSignedVideoUrl(url);
        })
        .finally(() => {
          if (active) setLoadingSigned(false);
        });
    }
    return () => {
      active = false;
    };
  }, [project]);

  if (project.video_source === 'showcase') {
    const hue = Math.max(0, Math.min(360, Number(project.accent_hue ?? 220) || 220));
    const hasImage = Boolean(project.thumbnail_path || project.thumbnail_url);

    return (
      <div
        className="relative aspect-video w-full rounded-xl overflow-hidden border border-[#E4DED1] flex flex-col items-center justify-center text-center p-6"
        style={{ background: `linear-gradient(160deg, hsl(${hue} 45% 16%), #03081C)` }}
      >
        {hasImage && (
          <StorageImage
            bucket="portfolio-thumbnails"
            storagePath={project.thumbnail_path}
            fallbackUrl={project.thumbnail_url}
            alt={project.title}
            className="absolute inset-0 w-full h-full object-cover opacity-80"
          />
        )}
        <div className="relative z-10 max-w-sm rounded-xl bg-[#03081C]/75 backdrop-blur-xs border border-[#F5EFE0]/25 px-4 py-3 text-[#F5EFE0]">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Showcase Slot</span>
          </div>
          <p className="text-xs text-[#E4DED1]">
            Displayed as an interactive studio highlight tile on the public website (Hue {hue}°).
          </p>
        </div>
      </div>
    );
  }

  if (project.video_source === 'device') {
    if (loadingSigned) {
      return (
        <div className="aspect-video w-full rounded-xl bg-[#162C22] flex items-center justify-center text-[#F7F4ED] text-sm">
          Generating secure stream URL...
        </div>
      );
    }
    if (!signedVideoUrl) {
      return (
        <div className="aspect-video w-full rounded-xl bg-[#162C22] flex flex-col items-center justify-center text-[#F7F4ED] p-6 text-center">
          <Film className="w-8 h-8 text-[#C9A962] mb-2" />
          <p className="text-sm font-medium">Video file unavailable</p>
          <p className="text-xs text-[#E4DED1]/75 mt-1">Verify storage permissions or re-upload the video asset.</p>
        </div>
      );
    }
    const hasPoster = Boolean(project.thumbnail_path || project.thumbnail_url);
    return (
      <div className="aspect-video w-full rounded-xl overflow-hidden bg-[#0F1F18] border border-[#E4DED1]">
        <video
          src={hasPoster ? signedVideoUrl : `${signedVideoUrl.split('#')[0]}#t=0.1`}
          controls
          playsInline
          preload="metadata"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  if (project.video_source === 'youtube') {
    const parsed = project.youtube_video_id
      ? {
          valid: true,
          embedUrl: `https://www.youtube-nocookie.com/embed/${project.youtube_video_id}?rel=0&modestbranding=1`,
          canonicalUrl: project.video_url || `https://www.youtube.com/watch?v=${project.youtube_video_id}`,
        }
      : parseYouTubeUrl(project.video_url || '');

    if (!parsed.valid || !parsed.embedUrl) {
      return (
        <div className="aspect-video w-full rounded-xl bg-[#EFE9DC] flex items-center justify-center p-6 text-sm text-[#5E5B52]">
          Invalid YouTube video reference.
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="aspect-video w-full rounded-xl overflow-hidden bg-[#0F1F18] border border-[#E4DED1]">
          <iframe
            src={parsed.embedUrl}
            title={project.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
        {parsed.canonicalUrl && (
          <div className="flex justify-end">
            <a
              href={parsed.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#162C22] hover:underline"
            >
              <span>Watch on YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>
    );
  }

  // Instagram Reel / Video Post preview
  const igParsed = parseInstagramUrl(project.video_url || '');
  const embedUrl =
    igParsed.embedUrl ||
    (project.instagram_shortcode
      ? `https://www.instagram.com/reel/${project.instagram_shortcode}/embed/`
      : null);
  const permalink = igParsed.permalink || project.video_url || '';

  return (
    <div className="space-y-3">
      {!instagramBlocked && embedUrl ? (
        <div className="w-full max-w-md mx-auto aspect-[9/12] max-h-[520px] rounded-xl overflow-hidden border border-[#E4DED1] bg-[#FCFBF8]">
          <iframe
            src={embedUrl}
            title={project.title}
            allowTransparency
            onError={() => setInstagramBlocked(true)}
            className="w-full h-full border-0"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-[#E4DED1] bg-[#F7F4ED] p-6 text-center space-y-3">
          <AlertTriangle className="w-7 h-7 text-[#9E7E38] mx-auto" />
          <p className="text-sm font-semibold text-[#16221B]">Instagram Embed Unavailable</p>
          <p className="text-xs text-[#5E5B52] max-w-sm mx-auto leading-relaxed">
            This Reel or post may be private, age-restricted, or blocked by browser embed policies. Original permalink is safely preserved.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setInstagramBlocked((prev) => !prev)}
          className="text-xs text-[#5E5B52] hover:text-[#16221B] underline cursor-pointer"
        >
          {instagramBlocked ? 'Retry Inline Embed' : 'Preview Unavailable? Show Fallback'}
        </button>
        {permalink && (
          <a href={permalink} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
              Open Permalink
            </Button>
          </a>
        )}
      </div>
    </div>
  );
}
