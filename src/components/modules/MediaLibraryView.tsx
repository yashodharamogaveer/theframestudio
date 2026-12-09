import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Film,
  UploadCloud,
  Search,
  Trash2,
  Copy,
  Eye,
  X,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import {
  getSignedStorageUrl,
  logAdminActivity,
  removeStorageObject,
  supabase,
  uploadStorageAsset,
  type UploadController,
} from '../../lib/supabase';
import { formatBytes, formatShortDate, validateImageFile, validateVideoFile } from '../../lib/validators';
import type { MediaAsset, StorageBucketName } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Select } from '../ui/FormFields';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { StorageImage } from '../ui/StorageImage';

export function MediaLibraryView() {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<UploadController | null>(null);

  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [folderFilter, setFolderFilter] = useState('all');
  const [uploadFolder, setUploadFolder] = useState('studio-library');

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAssets = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('media_assets')
        .select('*')
        .order('created_at', { ascending: false });
      if (data) setAssets(data as MediaAsset[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAssets();
  }, []);

  const folders = useMemo(() => {
    const set = new Set<string>(assets.map((a) => a.folder || 'general'));
    return ['all', ...Array.from(set).sort()];
  }, [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((asset) => {
      if (typeFilter !== 'all' && asset.file_type !== typeFilter) return false;
      if (folderFilter !== 'all' && asset.folder !== folderFilter) return false;
      if (q) {
        const hit =
          asset.file_name.toLowerCase().includes(q) ||
          asset.folder.toLowerCase().includes(q) ||
          asset.storage_path.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [assets, search, typeFilter, folderFilter]);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const isVideo = file.type.startsWith('video/') || /\.(mp4|mov)$/i.test(file.name);

    if (isVideo) {
      const check = await validateVideoFile(file);
      if (!check.valid) {
        showToast('Invalid video file', { description: check.error, variant: 'error' });
        return;
      }
    } else {
      const check = validateImageFile(file, true);
      if (!check.valid) {
        showToast('Invalid image file', { description: check.error, variant: 'error' });
        return;
      }
    }

    const bucket: StorageBucketName = isVideo ? 'portfolio-videos' : 'website-media';
    setUploading(true);
    setUploadProgress(0);
    try {
      const ctrl = uploadStorageAsset({
        bucket,
        file,
        folder: uploadFolder || 'studio-library',
        registerInMediaLibrary: true,
        onProgress: setUploadProgress,
      });
      controllerRef.current = ctrl;
      const res = await ctrl.promise;
      await logAdminActivity('upload', 'media_assets', null, `Uploaded ${file.name} to ${bucket}`);
      showToast('Asset uploaded', { description: res.storagePath, variant: 'success' });
      await loadAssets();
    } catch (err) {
      showToast('Upload failed', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      controllerRef.current = null;
      setUploading(false);
    }
  };

  const openPreview = async (asset: MediaAsset) => {
    setPreviewAsset(asset);
    setPreviewUrl(null);
    const url = await getSignedStorageUrl(asset.bucket_name, asset.storage_path, 3600);
    setPreviewUrl(url);
  };

  const handleCopyPath = async (asset: MediaAsset) => {
    try {
      const signed = await getSignedStorageUrl(asset.bucket_name, asset.storage_path, 3600);
      await navigator.clipboard.writeText(signed || `${asset.bucket_name}/${asset.storage_path}`);
      showToast('Copied signed URL to clipboard', { variant: 'success' });
    } catch {
      showToast('Unable to access clipboard', { variant: 'warning' });
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      await removeStorageObject(deleteTarget.bucket_name, deleteTarget.storage_path);
      const { error } = await supabase.from('media_assets').delete().eq('id', deleteTarget.id);
      if (error) throw new Error(error.message);
      await logAdminActivity('delete', 'media_assets', deleteTarget.id, `Deleted media asset ${deleteTarget.file_name}`);
      showToast('Media asset deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadAssets();
    } catch (err) {
      showToast('Delete failed', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B]">
            Media Asset Library
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Centralized, RLS-protected Storage repository for images and MP4/MOV video masters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.mp4,.mov,video/mp4,video/quicktime"
            className="hidden"
            onChange={(e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = '';
            }}
          />
          {uploading ? (
            <Button
              variant="danger"
              size="sm"
              icon={<X className="w-4 h-4" />}
              onClick={() => controllerRef.current?.cancel()}
            >
              Cancel ({uploadProgress}%)
            </Button>
          ) : (
            <Button onClick={() => fileInputRef.current?.click()} icon={<UploadCloud className="w-4 h-4" />}>
              Upload Image / Video
            </Button>
          )}
        </div>
      </div>

      {/* Filters & Folder Controls */}
      <Card padding="sm" className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5E5B52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Search filename or path..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#D8D0C0] text-sm text-[#16221B]"
            />
          </div>
          <Select
            aria-label="Filter by media type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'image' | 'video')}
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'image', label: 'Images Only' },
              { value: 'video', label: 'Videos Only' },
            ]}
          />
          <Select
            aria-label="Filter by folder"
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            options={folders.map((f) => ({ value: f, label: f === 'all' ? 'All Folders' : `Folder: ${f}` }))}
          />
          <Input
            aria-label="Target upload folder"
            placeholder="Upload folder (e.g. studio-library)"
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
          />
        </div>
      </Card>

      {loading ? (
        <SkeletonRows count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="w-6 h-6" />}
          title="No media assets found"
          description="Upload images or MP4/MOV video clips directly into your private Supabase Storage buckets."
          actionLabel="Upload First Asset"
          onAction={() => fileInputRef.current?.click()}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((asset) => (
            <Card key={asset.id} padding="none" className="overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#162C22] relative overflow-hidden">
                {asset.file_type === 'image' ? (
                  <StorageImage
                    bucket={asset.bucket_name}
                    storagePath={asset.storage_path}
                    alt={asset.file_name}
                    fallbackLabel={asset.file_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#FCFBF8] p-4 text-center">
                    <Film className="w-8 h-8 text-[#C9A962] mb-2" />
                    <span className="text-xs font-mono text-[#E4DED1] truncate max-w-full">
                      {asset.mime_type}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#16221B] truncate" title={asset.file_name}>
                    {asset.file_name}
                  </p>
                  <p className="text-[11px] text-[#5E5B52] mt-0.5 truncate">
                    {asset.folder} · {asset.bucket_name}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-[#5E5B52] mt-1">
                    {formatBytes(asset.file_size_bytes)} · {formatShortDate(asset.created_at)}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#E4DED1] flex items-center justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => void openPreview(asset)} aria-label={`Preview ${asset.file_name}`}>
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => void handleCopyPath(asset)} aria-label={`Copy link for ${asset.file_name}`}>
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(asset)}
                    aria-label={`Delete ${asset.file_name}`}
                    className="text-[#9E2A2B] hover:bg-[#FDECEC]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.file_name || 'Asset Preview'}
        subtitle={
          previewAsset
            ? `${previewAsset.bucket_name}/${previewAsset.storage_path} · ${formatBytes(previewAsset.file_size_bytes)}`
            : undefined
        }
        size="xl"
      >
        {previewAsset && (
          <div className="space-y-3">
            {!previewUrl ? (
              <p className="py-12 text-center text-sm text-[#5E5B52]">Generating signed asset URL...</p>
            ) : previewAsset.file_type === 'image' ? (
              <div className="rounded-xl overflow-hidden border border-[#E4DED1] bg-[#EFE9DC]">
                <img
                  src={previewUrl}
                  alt={previewAsset.file_name}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[65dvh] object-contain mx-auto"
                />
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden border border-[#E4DED1] bg-[#0F1F18]">
                <video src={previewUrl} controls playsInline className="w-full max-h-[65dvh]" />
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Delete Media Asset"
        description={`Remove "${deleteTarget?.file_name}" from Supabase Storage and the media index?`}
      />
    </div>
  );
}
