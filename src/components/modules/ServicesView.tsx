import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase, Plus, Pencil, Trash2, Star, Check, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, removeStorageObject, supabase } from '../../lib/supabase';
import type { ServiceItem } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Textarea, ToggleSwitch } from '../ui/FormFields';
import { ImageUploadField } from '../ui/MediaUploaders';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { StorageImage } from '../ui/StorageImage';

interface ServiceForm {
  slug: string;
  title: string;
  description: string;
  image_path: string;
  image_url: string;
  pricing_info: string;
  base_price: string;
  features: string[];
  exclusion_note: string;
  cta_label: string;
  is_featured: boolean;
  is_active: boolean;
  display_order: string;
}

const emptyService = (): ServiceForm => ({
  slug: '',
  title: '',
  description: '',
  image_path: '',
  image_url: '',
  pricing_info: '',
  base_price: '',
  features: [],
  exclusion_note: '',
  cta_label: '',
  is_featured: false,
  is_active: true,
  display_order: '0',
});

export function ServicesView() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyService);
  const [featureInput, setFeatureInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('services')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (data) setItems(data as ServiceItem[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadServices();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyService());
    setFeatureInput('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (svc: ServiceItem) => {
    setEditing(svc);
    setForm({
      slug: svc.slug || '',
      title: svc.title,
      description: svc.description || '',
      image_path: svc.image_path || '',
      image_url: svc.image_url || '',
      pricing_info: svc.pricing_info || '',
      base_price: svc.base_price != null ? String(svc.base_price) : '',
      features: Array.isArray(svc.features) ? svc.features : [],
      exclusion_note: svc.exclusion_note || '',
      cta_label: svc.cta_label || '',
      is_featured: svc.is_featured,
      is_active: svc.is_active,
      display_order: String(svc.display_order),
    });
    setFeatureInput('');
    setError(null);
    setModalOpen(true);
  };

  const addFeature = () => {
    const clean = featureInput.trim();
    if (!clean) return;
    setForm((f) => ({ ...f, features: [...f.features, clean] }));
    setFeatureInput('');
  };

  const removeFeature = (idx: number) => {
    setForm((f) => ({ ...f, features: f.features.filter((_, i) => i !== idx) }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);

    const title = form.title.trim();
    if (!title) {
      setError('Service title is required.');
      return;
    }

    const basePrice = form.base_price.trim() ? Number.parseFloat(form.base_price) : null;
    if (basePrice !== null && (Number.isNaN(basePrice) || basePrice < 0)) {
      setError('Base price must be a non-negative number.');
      return;
    }

    const cleanSlug = form.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    setSaving(true);
    try {
      const payload = {
        slug: cleanSlug || null,
        title,
        description: form.description.trim(),
        image_path: form.image_path || null,
        image_url: form.image_url || null,
        pricing_info: form.pricing_info.trim(),
        base_price: basePrice,
        features: form.features,
        exclusion_note: form.exclusion_note.trim(),
        cta_label: form.cta_label.trim(),
        is_featured: form.is_featured,
        is_active: form.is_active,
        display_order: Math.max(0, Number.parseInt(form.display_order || '0', 10) || 0),
      };

      if (editing) {
        const { error: err } = await supabase.from('services').update(payload).eq('id', editing.id);
        if (err) throw new Error(err.message);
        await logAdminActivity('update', 'services', editing.id, `Updated service "${title}"`);
        showToast('Service updated', { variant: 'success' });
      } else {
        const { data, error: err } = await supabase.from('services').insert(payload).select('id').single();
        if (err) throw new Error(err.message);
        await logAdminActivity('create', 'services', data.id, `Created service "${title}"`);
        showToast('Service created', { variant: 'success' });
      }

      setModalOpen(false);
      await loadServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.image_path) {
        await removeStorageObject('website-media', deleteTarget.image_path);
      }
      const { error: err } = await supabase.from('services').delete().eq('id', deleteTarget.id);
      if (err) throw new Error(err.message);
      await logAdminActivity('delete', 'services', deleteTarget.id, `Deleted service "${deleteTarget.title}"`);
      showToast('Service deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadServices();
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
            Production Services
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Define studio capabilities, camera packages, and post-production offerings.
          </p>
        </div>
        <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
          Add Service
        </Button>
      </div>

      {loading ? (
        <SkeletonRows count={3} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-6 h-6" />}
          title="No services listed"
          description="Add commercial shooting, aerial cinematography, color grading, or post-production services."
          actionLabel="Add First Service"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((svc) => (
            <Card key={svc.id} padding="none" className="overflow-hidden flex flex-col">
              <div className="aspect-[16/10] bg-[#EFE9DC] overflow-hidden">
                <StorageImage
                  bucket="website-media"
                  storagePath={svc.image_path}
                  fallbackUrl={svc.image_url || '/src/assets/images/category_documentary_film_1796739484048.jpg'}
                  alt={svc.title}
                  fallbackLabel={svc.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#16221B] leading-snug">{svc.title}</h3>
                    {svc.is_featured && (
                      <Star className="w-4 h-4 text-[#B8974F] fill-[#B8974F] shrink-0 mt-1" />
                    )}
                  </div>
                  {(svc.pricing_info || svc.base_price != null) && (
                    <p className="text-xs font-mono tabular-nums text-[#5C4738] font-medium">
                      {svc.pricing_info || `$${Number(svc.base_price).toLocaleString()}`}
                    </p>
                  )}
                  {svc.description && (
                    <p className="text-xs text-[#5E5B52] line-clamp-3 leading-relaxed">
                      {svc.description}
                    </p>
                  )}
                  {Array.isArray(svc.features) && svc.features.length > 0 && (
                    <ul className="space-y-1 pt-2 border-t border-[#E4DED1]">
                      {svc.features.slice(0, 3).map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-[11px] text-[#3F3D36]">
                          <Check className="w-3.5 h-3.5 text-[#4A5D46] shrink-0 mt-0.5" />
                          <span className="truncate">{feat}</span>
                        </li>
                      ))}
                      {svc.features.length > 3 && (
                        <li className="text-[11px] text-[#5E5B52] pl-5">+{svc.features.length - 3} more</li>
                      )}
                    </ul>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E4DED1] flex items-center justify-between">
                  <span className={`text-xs font-medium ${svc.is_active ? 'text-[#2E5A44]' : 'text-[#8A6F5A]'}`}>
                    {svc.is_active ? 'Active' : 'Inactive'} · #{svc.display_order}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(svc)} aria-label={`Edit ${svc.title}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(svc)}
                      aria-label={`Delete ${svc.title}`}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Service' : 'Add Service'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="service-form" loading={saving}>
              {editing ? 'Save Changes' : 'Create Service'}
            </Button>
          </>
        }
      >
        <form id="service-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="svc-title"
              label="Service / Division Title"
              placeholder="Frame Productions"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
            <Input
              id="svc-slug"
              label="Division Slug (optional)"
              placeholder="frame-productions"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              id="svc-pricing-label"
              label="Pricing Display"
              placeholder="From ₹1,500"
              value={form.pricing_info}
              onChange={(e) => setForm((f) => ({ ...f, pricing_info: e.target.value }))}
            />
            <Input
              id="svc-base-price"
              label="Base Price (INR)"
              type="number"
              min={0}
              step="0.01"
              placeholder="1500"
              value={form.base_price}
              onChange={(e) => setForm((f) => ({ ...f, base_price: e.target.value }))}
            />
            <Input
              id="svc-order"
              label="Display Order"
              type="number"
              min={0}
              value={form.display_order}
              onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
            />
          </div>

          <Textarea
            id="svc-desc"
            label="Description"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
          />

          {/* Features List Builder */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#16221B]">Division Capabilities / Bullets</span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add capability bullet (e.g. Commercial shoots and advertisements)"
                value={featureInput}
                onChange={(e) => setFeatureInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addFeature();
                  }
                }}
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#D8D0C0] text-sm text-[#16221B]"
              />
              <Button variant="secondary" onClick={addFeature}>
                Add
              </Button>
            </div>
            <div className="space-y-1.5">
              {form.features.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F7F4ED] border border-[#E4DED1] text-xs text-[#16221B]"
                >
                  <span className="truncate">{feat}</span>
                  <button
                    type="button"
                    onClick={() => removeFeature(idx)}
                    aria-label="Remove capability"
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center text-[#9E2A2B] hover:bg-[#FDECEC] rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="svc-cta"
              label="Button CTA Label"
              placeholder="Enquire about Frame Productions"
              value={form.cta_label}
              onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))}
            />
            <Input
              id="svc-exclusion"
              label="Exclusion Note (optional)"
              placeholder="Does not include paid ads or SEO"
              value={form.exclusion_note}
              onChange={(e) => setForm((f) => ({ ...f, exclusion_note: e.target.value }))}
            />
          </div>

          <ImageUploadField
            label="Service Thumbnail"
            bucket="website-media"
            folder="services"
            currentPath={form.image_path}
            currentUrl={form.image_url}
            onUploaded={({ storagePath, signedUrl }) =>
              setForm((f) => ({ ...f, image_path: storagePath, image_url: signedUrl || '' }))
            }
            onClear={() => setForm((f) => ({ ...f, image_path: '', image_url: '' }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ToggleSwitch
              label="Active Service"
              checked={form.is_active}
              onChange={(checked) => setForm((f) => ({ ...f, is_active: checked }))}
            />
            <ToggleSwitch
              label="Featured"
              checked={form.is_featured}
              onChange={(checked) => setForm((f) => ({ ...f, is_featured: checked }))}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Delete Service"
        description={`Delete "${deleteTarget?.title}" permanently?`}
      />
    </div>
  );
}
