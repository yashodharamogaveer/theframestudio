import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Plus,
  Search,
  Play,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Film,
  Youtube,
  Instagram,
  UploadCloud,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  getSignedStorageUrl,
  logAdminActivity,
  removeStorageObject,
  supabase,
  uploadStorageAsset,
} from '../../lib/supabase';
import {
  formatShortDate,
  parseInstagramUrl,
  parseYouTubeUrl,
  slugify,
} from '../../lib/validators';
import type {
  PortfolioCategory,
  PortfolioProject,
  ProjectStatus,
  VideoSourceType,
} from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Select, Textarea, ToggleSwitch } from '../ui/FormFields';
import {
  captureVideoFirstFrameFile,
  ImageUploadField,
  VideoDeviceUploader,
} from '../ui/MediaUploaders';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { ProjectThumbnail } from '../ui/StorageImage';
import { VideoPreviewPlayer } from '../ui/VideoPreviewPlayer';

interface ProjectFormState {
  title: string;
  slug: string;
  description: string;
  category_id: string;
  video_source: VideoSourceType;
  video_url: string;
  video_storage_path: string;
  youtube_video_id: string;
  instagram_shortcode: string;
  thumbnail_path: string;
  thumbnail_url: string;
  accent_hue: string;
  duration: string;
  client_name: string;
  shoot_year: string;
  is_featured: boolean;
  status: ProjectStatus;
  display_order: string;
}

const emptyForm = (): ProjectFormState => ({
  title: '',
  slug: '',
  description: '',
  category_id: '',
  video_source: 'device',
  video_url: '',
  video_storage_path: '',
  youtube_video_id: '',
  instagram_shortcode: '',
  thumbnail_path: '',
  thumbnail_url: '',
  accent_hue: '220',
  duration: '',
  client_name: '',
  shoot_year: String(new Date().getFullYear()),
  is_featured: false,
  status: 'draft',
  display_order: '0',
});

export function PortfolioView() {
  const { admin } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [categories, setCategories] = useState<PortfolioCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterSource, setFilterSource] = useState<'all' | VideoSourceType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | ProjectStatus>('all');
  const [sortBy, setSortBy] = useState<'display_order' | 'newest' | 'title'>('display_order');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [form, setForm] = useState<ProjectFormState>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [previewProject, setPreviewProject] = useState<PortfolioProject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioProject | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [capturingThumb, setCapturingThumb] = useState(false);

  const loadData = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [projRes, catRes] = await Promise.all([
        supabase
          .from('portfolio_projects')
          .select('*, category:portfolio_categories(id, name)')
          .order('display_order', { ascending: true })
          .order('created_at', { ascending: false }),
        supabase
          .from('portfolio_categories')
          .select('*')
          .order('display_order', { ascending: true })
          .order('name', { ascending: true }),
      ]);

      if (projRes.data) setProjects(projRes.data as PortfolioProject[]);
      if (catRes.data) setCategories(catRes.data as PortfolioCategory[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (filterCategory !== 'all' && p.category_id !== filterCategory) return false;
      if (filterSource !== 'all' && p.video_source !== filterSource) return false;
      if (filterStatus !== 'all' && p.status !== filterStatus) return false;
      if (q) {
        const match =
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.client_name || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    if (sortBy === 'newest') {
      return [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => a.display_order - b.display_order);
  }, [projects, search, filterCategory, filterSource, filterStatus, sortBy]);

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(emptyForm());
    setSlugTouched(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (proj: PortfolioProject) => {
    setEditingProject(proj);
    setForm({
      title: proj.title,
      slug: proj.slug,
      description: proj.description || '',
      category_id: proj.category_id || '',
      video_source: proj.video_source,
      video_url: proj.video_url || '',
      video_storage_path: proj.video_storage_path || '',
      youtube_video_id: proj.youtube_video_id || '',
      instagram_shortcode: proj.instagram_shortcode || '',
      thumbnail_path: proj.thumbnail_path || '',
      thumbnail_url: proj.thumbnail_url || '',
      accent_hue: proj.accent_hue != null ? String(proj.accent_hue) : '220',
      duration: proj.duration || '',
      client_name: proj.client_name || '',
      shoot_year: proj.shoot_year ? String(proj.shoot_year) : '',
      is_featured: proj.is_featured,
      status: proj.status,
      display_order: String(proj.display_order),
    });
    setSlugTouched(true);
    setFormError(null);
    setModalOpen(true);
  };

  const parsedYouTube = useMemo(
    () => (form.video_source === 'youtube' && form.video_url.trim() ? parseYouTubeUrl(form.video_url) : null),
    [form.video_source, form.video_url]
  );

  const parsedInstagram = useMemo(
    () => (form.video_source === 'instagram' && form.video_url.trim() ? parseInstagramUrl(form.video_url) : null),
    [form.video_source, form.video_url]
  );

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setFormError(null);

    const title = form.title.trim();
    if (!title) {
      setFormError('Project title is required.');
      return;
    }

    const finalSlug = slugify(form.slug || title);
    const displayOrder = Math.max(0, Number.parseInt(form.display_order || '0', 10) || 0);
    const shootYear = form.shoot_year.trim() ? Number.parseInt(form.shoot_year, 10) : null;

    if (shootYear !== null && (Number.isNaN(shootYear) || shootYear < 1990 || shootYear > 2100)) {
      setFormError('Enter a valid shoot year between 1990 and 2100.');
      return;
    }

    let videoUrl: string | null = null;
    let videoStoragePath: string | null = null;
    let youtubeId: string | null = null;
    let instagramShortcode: string | null = null;
    let fallbackThumbnailUrl: string | null = form.thumbnail_url.trim() || null;
    const rawHue = Number.parseInt(form.accent_hue || '220', 10);
    const accentHue = Number.isNaN(rawHue) ? 220 : Math.max(0, Math.min(360, rawHue));

    if (form.video_source === 'device') {
      if (!form.video_storage_path.trim()) {
        setFormError('Upload an MP4 or MOV video file before saving.');
        return;
      }
      videoStoragePath = form.video_storage_path.trim();
    } else if (form.video_source === 'youtube') {
      const yt = parseYouTubeUrl(form.video_url);
      if (!yt.valid || !yt.videoId || !yt.canonicalUrl) {
        setFormError(yt.error || 'Enter a valid YouTube video or Shorts URL.');
        return;
      }
      videoUrl = yt.canonicalUrl;
      youtubeId = yt.videoId;
      if (!form.thumbnail_path && !fallbackThumbnailUrl && yt.thumbnailUrl) {
        fallbackThumbnailUrl = yt.thumbnailUrl;
      }
    } else if (form.video_source === 'instagram') {
      const ig = parseInstagramUrl(form.video_url);
      if (!ig.valid || !ig.shortcode || !ig.permalink) {
        setFormError(ig.error || 'Enter a valid Instagram Reel or post permalink.');
        return;
      }
      videoUrl = ig.permalink;
      instagramShortcode = ig.shortcode;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        slug: finalSlug,
        description: form.description.trim(),
        category_id: form.category_id || null,
        video_source: form.video_source,
        video_url: videoUrl,
        video_storage_path: videoStoragePath,
        youtube_video_id: youtubeId,
        instagram_shortcode: instagramShortcode,
        thumbnail_path: form.thumbnail_path || null,
        thumbnail_url: fallbackThumbnailUrl,
        accent_hue: accentHue,
        duration: form.duration.trim(),
        client_name: form.client_name.trim(),
        shoot_year: shootYear,
        is_featured: form.is_featured,
        status: form.status,
        display_order: displayOrder,
        created_by: editingProject ? editingProject.created_by : admin?.id || null,
      };

      if (editingProject) {
        const { error } = await supabase
          .from('portfolio_projects')
          .update(payload)
          .eq('id', editingProject.id);
        if (error) throw new Error(error.message);
        await logAdminActivity('update', 'portfolio_projects', editingProject.id, `Updated project "${title}"`);
        showToast('Project updated', { variant: 'success' });
      } else {
        const { data, error } = await supabase
          .from('portfolio_projects')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw new Error(error.message);
        await logAdminActivity('create', 'portfolio_projects', data.id, `Created project "${title}"`);
        showToast('Project created', { variant: 'success' });
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (proj: PortfolioProject) => {
    if (!supabase) return;
    const nextStatus: ProjectStatus = proj.status === 'published' ? 'draft' : 'published';
    const { error } = await supabase
      .from('portfolio_projects')
      .update({ status: nextStatus })
      .eq('id', proj.id);
    if (error) {
      showToast('Failed to update status', { description: error.message, variant: 'error' });
      return;
    }
    await logAdminActivity('status_change', 'portfolio_projects', proj.id, `Set "${proj.title}" to ${nextStatus}`);
    showToast(`Project ${nextStatus === 'published' ? 'published' : 'moved to draft'}`, { variant: 'success' });
    await loadData();
  };

  const handleConfirmDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.video_storage_path) {
        await removeStorageObject('portfolio-videos', deleteTarget.video_storage_path);
      }
      if (deleteTarget.thumbnail_path) {
        await removeStorageObject('portfolio-thumbnails', deleteTarget.thumbnail_path);
      }
      const { error } = await supabase.from('portfolio_projects').delete().eq('id', deleteTarget.id);
      if (error) throw new Error(error.message);

      await logAdminActivity('delete', 'portfolio_projects', deleteTarget.id, `Deleted project "${deleteTarget.title}"`);
      showToast('Project deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast('Delete failed', {
        description: err instanceof Error ? err.message : 'Unable to delete project.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleCaptureFirstFrame = async () => {
    if (!form.video_storage_path && !form.video_url) return;
    setCapturingThumb(true);
    try {
      const videoUrl = form.video_storage_path
        ? await getSignedStorageUrl('portfolio-videos', form.video_storage_path, 3600)
        : form.video_url;
      if (!videoUrl) throw new Error('Unable to access video stream URL.');
      const thumbFile = await captureVideoFirstFrameFile(videoUrl, form.slug || form.title || 'project');
      if (!thumbFile) throw new Error('Could not capture frame from video.');
      const uploadCtrl = uploadStorageAsset({
        bucket: 'portfolio-thumbnails',
        file: thumbFile,
        folder: 'thumbnails',
      });
      const res = await uploadCtrl.promise;
      setForm((f) => ({
        ...f,
        thumbnail_path: res.storagePath,
        thumbnail_url: res.signedUrl || '',
      }));
      showToast('Captured first frame as thumbnail', { variant: 'success' });
    } catch (err) {
      showToast('Frame capture failed', {
        description: err instanceof Error ? err.message : 'Unable to capture video frame.',
        variant: 'error',
      });
    } finally {
      setCapturingThumb(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B]">
            Portfolio Productions
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Manage device-uploaded MP4/MOV reels, YouTube films, and Instagram Reels.
          </p>
        </div>

        <Button onClick={openCreateModal} icon={<Plus className="w-4 h-4" />}>
          Add Project
        </Button>
      </div>

      {/* Search, Filters & Sort Bar */}
      <Card padding="sm" className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#5E5B52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Search title, client, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#D8D0C0] text-sm text-[#16221B]"
            />
          </div>

          <Select
            aria-label="Filter by category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />

          <Select
            aria-label="Filter by video source"
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value as 'all' | VideoSourceType)}
            options={[
              { value: 'all', label: 'All Sources' },
              { value: 'device', label: 'Device Upload' },
              { value: 'youtube', label: 'YouTube' },
              { value: 'instagram', label: 'Instagram' },
              { value: 'showcase', label: 'Showcase Slot' },
            ]}
          />

          <div className="grid grid-cols-2 gap-2">
            <Select
              aria-label="Filter by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | ProjectStatus)}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'published', label: 'Published' },
                { value: 'draft', label: 'Draft' },
              ]}
            />
            <Select
              aria-label="Sort projects"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'display_order' | 'newest' | 'title')}
              options={[
                { value: 'display_order', label: 'Order' },
                { value: 'newest', label: 'Newest' },
                { value: 'title', label: 'A–Z' },
              ]}
            />
          </div>
        </div>
      </Card>

      {/* Projects List */}
      {loading ? (
        <SkeletonRows count={4} />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={<Film className="w-6 h-6" />}
          title="No portfolio projects found"
          description="Upload an MP4/MOV master file, or attach a YouTube or Instagram Reel link to build your studio catalog."
          actionLabel="Add First Project"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredProjects.map((project) => (
            <Card key={project.id} padding="none" className="overflow-hidden flex flex-col">
              <div className="relative aspect-video bg-[#162C22] overflow-hidden">
                <ProjectThumbnail
                  project={project}
                  fallbackLabel={project.title}
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0F1F18]/80 via-transparent to-transparent"
                />
                <button
                  type="button"
                  onClick={() => setPreviewProject(project)}
                  aria-label={`Preview ${project.title}`}
                  className="absolute inset-0 flex items-center justify-center group cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-full bg-[#FCFBF8]/95 text-[#162C22] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <Play className="w-5 h-5 ml-0.5" />
                  </span>
                </button>
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-[#FCFBF8]">
                  <span className="font-medium truncate">
                    {project.video_source === 'device'
                      ? 'Device MP4/MOV'
                      : project.video_source === 'youtube'
                        ? 'YouTube'
                        : project.video_source === 'instagram'
                          ? 'Instagram'
                          : 'Showcase Slot'}
                  </span>
                  {project.duration && (
                    <span className="font-mono tabular-nums bg-[#0F1F18]/80 px-2 py-0.5 rounded">
                      {project.duration}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#16221B] leading-snug line-clamp-1">
                      {project.title}
                    </h3>
                    {project.is_featured && (
                      <Star className="w-4 h-4 text-[#B8974F] fill-[#B8974F] shrink-0 mt-0.5" aria-label="Featured" />
                    )}
                  </div>

                  <p className="text-xs text-[#5E5B52]">
                    {project.category?.name || 'Uncategorized'}
                    <span aria-hidden="true"> · </span>
                    <span className={project.status === 'published' ? 'text-[#2E5A44] font-semibold' : 'text-[#8A6F5A] font-medium'}>
                      {project.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">#{project.display_order}</span>
                  </p>

                  {project.description && (
                    <p className="text-xs text-[#5E5B52] line-clamp-2 leading-relaxed pt-1">
                      {project.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E4DED1] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-[#5E5B52]">
                    {formatShortDate(project.created_at)}
                  </span>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleToggleStatus(project)}
                      aria-label={project.status === 'published' ? 'Move to draft' : 'Publish project'}
                      title={project.status === 'published' ? 'Unpublish' : 'Publish'}
                    >
                      {project.status === 'published' ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(project)}
                      aria-label={`Edit ${project.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={`Delete ${project.title}`}
                      className="text-[#9E2A2B] hover:bg-[#FDECEC]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
        subtitle="Upload an MP4/MOV file, or link a YouTube or Instagram Reel."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="portfolio-project-form" loading={saving}>
              {editingProject ? 'Save Changes' : 'Create Project'}
            </Button>
          </>
        }
      >
        <form id="portfolio-project-form" onSubmit={handleSave} className="space-y-5" noValidate>
          {formError && (
            <div role="alert" className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {formError}
            </div>
          )}

          {/* Video Source Segmented Tabs */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#16221B]">Video Source Method</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 rounded-xl bg-[#EFE9DC]">
              {(
                [
                  { id: 'device', label: 'Device Upload', icon: UploadCloud },
                  { id: 'youtube', label: 'YouTube Link', icon: Youtube },
                  { id: 'instagram', label: 'Instagram Reel', icon: Instagram },
                  { id: 'showcase', label: 'Showcase Slot', icon: Sparkles },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = form.video_source === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, video_source: tab.id }))}
                    className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#162C22] text-[#FCFBF8] shadow-xs'
                        : 'text-[#5E5B52] hover:text-[#16221B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source-Specific Panel */}
          {form.video_source === 'device' && (
            <VideoDeviceUploader
              currentStoragePath={form.video_storage_path}
              onUploaded={(path) => setForm((f) => ({ ...f, video_storage_path: path }))}
              onThumbnailCaptured={({ storagePath, signedUrl }) =>
                setForm((f) =>
                  f.thumbnail_path || f.thumbnail_url
                    ? f
                    : { ...f, thumbnail_path: storagePath, thumbnail_url: signedUrl || '' }
                )
              }
              onClear={() => setForm((f) => ({ ...f, video_storage_path: '' }))}
            />
          )}

          {form.video_source === 'youtube' && (
            <div className="space-y-3">
              <Input
                id="yt-url"
                label="YouTube Video or Shorts URL"
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                value={form.video_url}
                onChange={(e) => setForm((f) => ({ ...f, video_url: e.target.value }))}
                error={form.video_url.trim() && parsedYouTube && !parsedYouTube.valid ? parsedYouTube.error : undefined}
                hint="Supports standard watch URLs, youtu.be share links, and YouTube Shorts."
                required
              />
              {parsedYouTube?.valid && parsedYouTube.videoId && (
                <div className="space-y-2">
                  <p className="text-xs font-mono text-[#2E5A44]">
                    Extracted Video ID: {parsedYouTube.videoId}
                  </p>
                  <VideoPreviewPlayer
                    project={{
                      title: form.title || 'YouTube Preview',
                      video_source: 'youtube',
                      video_url: parsedYouTube.canonicalUrl || null,
                      video_storage_path: null,
                      youtube_video_id: parsedYouTube.videoId,
                      instagram_shortcode: null,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {form.video_source === 'instagram' && (
            <div className="space-y-3">
              <Input
                id="ig-url"
                label="Public Instagram Reel or Video Post Permalink"
                placeholder="https://www.instagram.com/reel/C8xYz123AbC/"
                value={form.video_url}
                onChange={(e) => setForm((f) => ({ ...f, video_url: e.target.value }))}
                error={form.video_url.trim() && parsedInstagram && !parsedInstagram.valid ? parsedInstagram.error : undefined}
                hint="Original permalink is stored safely without automated scraping or downloading."
                required
              />
              {parsedInstagram?.valid && parsedInstagram.shortcode && (
                <div className="space-y-2">
                  <p className="text-xs font-mono text-[#2E5A44]">
                    Extracted Shortcode: {parsedInstagram.shortcode}
                  </p>
                  <VideoPreviewPlayer
                    project={{
                      title: form.title || 'Instagram Reel Preview',
                      video_source: 'instagram',
                      video_url: parsedInstagram.permalink || null,
                      video_storage_path: null,
                      youtube_video_id: null,
                      instagram_shortcode: parsedInstagram.shortcode,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {form.video_source === 'showcase' && (
            <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#E4DED1] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#16221B]">Studio Showcase Slot</p>
                  <p className="text-xs text-[#5E5B52] mt-0.5">
                    Displays as an interactive portfolio frame on the public website without requiring a video stream.
                  </p>
                </div>
                <span
                  className="w-10 h-10 rounded-lg border border-[#D8D0C0] shrink-0"
                  style={{
                    background: `linear-gradient(160deg, hsl(${Math.max(0, Math.min(360, Number(form.accent_hue) || 220))} 45% 16%), #03081C)`,
                  }}
                />
              </div>
              <Input
                id="proj-accent-hue"
                label="Card Accent Hue (0–360°)"
                type="number"
                min={0}
                max={360}
                value={form.accent_hue}
                onChange={(e) => setForm((f) => ({ ...f, accent_hue: e.target.value }))}
                hint="Controls the subtle background tint on sample showcase tiles (e.g. 210, 280, 330, 170)."
              />
            </div>
          )}

          {/* Metadata Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="proj-title"
              label="Project Title"
              placeholder="Solstice — Autumn Brand Film"
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((f) => ({
                  ...f,
                  title,
                  slug: slugTouched ? f.slug : slugify(title),
                }));
              }}
              required
            />
            <Input
              id="proj-slug"
              label="URL Slug"
              placeholder="solstice-autumn-brand-film"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
              }}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              id="proj-category"
              label="Category"
              value={form.category_id}
              onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
              options={[
                { value: '', label: 'Select Category' },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <Input
              id="proj-duration"
              label="Duration"
              placeholder="02:45"
              value={form.duration}
              onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
            />
            <Input
              id="proj-order"
              label="Display Order"
              type="number"
              min={0}
              value={form.display_order}
              onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="proj-client"
              label="Client Name"
              placeholder="Aesop / Independent"
              value={form.client_name}
              onChange={(e) => setForm((f) => ({ ...f, client_name: e.target.value }))}
            />
            <Input
              id="proj-year"
              label="Shoot Year"
              type="number"
              min={1990}
              max={2100}
              value={form.shoot_year}
              onChange={(e) => setForm((f) => ({ ...f, shoot_year: e.target.value }))}
            />
          </div>

          <Textarea
            id="proj-desc"
            label="Production Description"
            placeholder="Camera package, creative brief, and production deliverables..."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
          />

          <div className="space-y-2">
            <ImageUploadField
              label="Custom Thumbnail Image"
              bucket="portfolio-thumbnails"
              folder="thumbnails"
              currentPath={form.thumbnail_path}
              currentUrl={form.thumbnail_url}
              onUploaded={({ storagePath, signedUrl }) =>
                setForm((f) => ({
                  ...f,
                  thumbnail_path: storagePath,
                  thumbnail_url: signedUrl || '',
                }))
              }
              onClear={() => setForm((f) => ({ ...f, thumbnail_path: '', thumbnail_url: '' }))}
              hint="Auto-uses the first clip frame for device videos (and HQ frame for YouTube) if left blank."
            />
            {form.video_source === 'device' && (form.video_storage_path || form.video_url) && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={capturingThumb}
                  onClick={() => void handleCaptureFirstFrame()}
                >
                  Use First Clip Frame as Thumbnail
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ToggleSwitch
              label="Published Status"
              description={form.status === 'published' ? 'Published and active in catalog' : 'Saved as internal draft'}
              checked={form.status === 'published'}
              onChange={(checked) => setForm((f) => ({ ...f, status: checked ? 'published' : 'draft' }))}
            />
            <ToggleSwitch
              label="Featured Showcase"
              description="Highlight this film in featured selections"
              checked={form.is_featured}
              onChange={(checked) => setForm((f) => ({ ...f, is_featured: checked }))}
            />
          </div>
        </form>
      </Modal>

      {/* Video Preview Modal */}
      <Modal
        open={Boolean(previewProject)}
        onClose={() => setPreviewProject(null)}
        title={previewProject?.title || 'Project Preview'}
        subtitle={
          previewProject
            ? `${previewProject.category?.name || 'Uncategorized'} · ${previewProject.video_source.toUpperCase()}`
            : undefined
        }
        size="xl"
      >
        {previewProject && (
          <div className="space-y-4">
            <VideoPreviewPlayer project={previewProject} />
            {previewProject.description && (
              <p className="text-sm text-[#3F3D36] leading-relaxed">{previewProject.description}</p>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleting}
        title="Delete Portfolio Project"
        description={`Permanently delete "${deleteTarget?.title}" and remove its uploaded storage assets? This action cannot be undone.`}
      />
    </div>
  );
}
