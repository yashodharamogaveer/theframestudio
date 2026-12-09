import { useEffect, useState, type FormEvent } from 'react';
import { Quote, Plus, Pencil, Trash2, Star, Eye, EyeOff } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, removeStorageObject, supabase } from '../../lib/supabase';
import type { TestimonialItem } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Textarea, ToggleSwitch } from '../ui/FormFields';
import { ImageUploadField } from '../ui/MediaUploaders';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { StorageImage } from '../ui/StorageImage';

interface TestimonialForm {
  client_name: string;
  client_role: string;
  client_photo_path: string;
  client_photo_url: string;
  review: string;
  rating: number;
  project_name: string;
  is_featured: boolean;
  is_published: boolean;
}

const emptyTestimonial = (): TestimonialForm => ({
  client_name: '',
  client_role: '',
  client_photo_path: '',
  client_photo_url: '',
  review: '',
  rating: 5,
  project_name: '',
  is_featured: false,
  is_published: true,
});

export function TestimonialsView() {
  const { showToast } = useToast();
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialItem | null>(null);
  const [form, setForm] = useState<TestimonialForm>(emptyTestimonial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TestimonialItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTestimonials = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('testimonials')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (data) setItems(data as TestimonialItem[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTestimonials();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyTestimonial());
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (item: TestimonialItem) => {
    setEditing(item);
    setForm({
      client_name: item.client_name,
      client_role: item.client_role || '',
      client_photo_path: item.client_photo_path || '',
      client_photo_url: item.client_photo_url || '',
      review: item.review,
      rating: item.rating,
      project_name: item.project_name || '',
      is_featured: item.is_featured,
      is_published: item.is_published,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);

    if (!form.client_name.trim() || form.review.trim().length < 5) {
      setError('Client name and review (at least 5 characters) are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        client_name: form.client_name.trim(),
        client_role: form.client_role.trim(),
        client_photo_path: form.client_photo_path || null,
        client_photo_url: form.client_photo_url || null,
        review: form.review.trim(),
        rating: form.rating,
        project_name: form.project_name.trim(),
        is_featured: form.is_featured,
        is_published: form.is_published,
      };

      if (editing) {
        const { error: err } = await supabase.from('testimonials').update(payload).eq('id', editing.id);
        if (err) throw new Error(err.message);
        await logAdminActivity('update', 'testimonials', editing.id, `Updated testimonial by ${payload.client_name}`);
        showToast('Testimonial updated', { variant: 'success' });
      } else {
        const { data, error: err } = await supabase.from('testimonials').insert(payload).select('id').single();
        if (err) throw new Error(err.message);
        await logAdminActivity('create', 'testimonials', data.id, `Added testimonial by ${payload.client_name}`);
        showToast('Testimonial created', { variant: 'success' });
      }

      setModalOpen(false);
      await loadTestimonials();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save testimonial.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (item: TestimonialItem) => {
    if (!supabase) return;
    const { error: err } = await supabase
      .from('testimonials')
      .update({ is_published: !item.is_published })
      .eq('id', item.id);
    if (!err) {
      await logAdminActivity(
        'status_change',
        'testimonials',
        item.id,
        `${!item.is_published ? 'Published' : 'Unpublished'} testimonial from ${item.client_name}`
      );
      showToast(item.is_published ? 'Testimonial unpublished' : 'Testimonial published', { variant: 'success' });
      await loadTestimonials();
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.client_photo_path) {
        await removeStorageObject('website-media', deleteTarget.client_photo_path);
      }
      const { error: err } = await supabase.from('testimonials').delete().eq('id', deleteTarget.id);
      if (err) throw new Error(err.message);
      await logAdminActivity('delete', 'testimonials', deleteTarget.id, `Deleted testimonial by ${deleteTarget.client_name}`);
      showToast('Testimonial deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadTestimonials();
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
            Client Testimonials
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Curate verified client reviews, project attributions, and star ratings.
          </p>
        </div>
        <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
          Add Testimonial
        </Button>
      </div>

      {loading ? (
        <SkeletonRows count={3} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Quote className="w-6 h-6" />}
          title="No testimonials yet"
          description="Record client endorsements linked to completed productions."
          actionLabel="Add First Testimonial"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full overflow-hidden border border-[#E4DED1] shrink-0">
                      <StorageImage
                        bucket="website-media"
                        storagePath={item.client_photo_path}
                        fallbackUrl={item.client_photo_url}
                        alt={item.client_name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#16221B] truncate">{item.client_name}</p>
                      <p className="text-xs text-[#5E5B52] truncate">
                        {[item.client_role, item.project_name].filter(Boolean).join(' · ') || 'Client'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" aria-label={`${item.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < item.rating ? 'text-[#B8974F] fill-[#B8974F]' : 'text-[#D8D0C0]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-sm text-[#3F3D36] leading-relaxed">“{item.review}”</p>
              </div>

              <div className="pt-3 border-t border-[#E4DED1] flex items-center justify-between">
                <span className={`text-xs font-medium ${item.is_published ? 'text-[#2E5A44]' : 'text-[#8A6F5A]'}`}>
                  {item.is_published ? 'Published' : 'Unpublished'}
                  {item.is_featured ? ' · Featured' : ''}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void togglePublish(item)}
                    aria-label={item.is_published ? 'Unpublish testimonial' : 'Publish testimonial'}
                  >
                    {item.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(item)} aria-label={`Edit ${item.client_name}`}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.client_name}`}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Testimonial' : 'Add Testimonial'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="testimonial-form" loading={saving}>
              {editing ? 'Save Changes' : 'Create Testimonial'}
            </Button>
          </>
        }
      >
        <form id="testimonial-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="test-name"
              label="Client Name"
              value={form.client_name}
              onChange={(e) => setForm((f) => ({ ...f, client_name: e.target.value }))}
              required
            />
            <Input
              id="test-role"
              label="Role / Company"
              placeholder="Creative Director, Solstice"
              value={form.client_role}
              onChange={(e) => setForm((f) => ({ ...f, client_role: e.target.value }))}
            />
          </div>

          <Input
            id="test-project"
            label="Project Name"
            placeholder="Autumn Brand Film"
            value={form.project_name}
            onChange={(e) => setForm((f) => ({ ...f, project_name: e.target.value }))}
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#16221B]">Client Rating</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, rating: star }))}
                  aria-label={`Set rating to ${star} stars`}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#EFE9DC] cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= form.rating ? 'text-[#B8974F] fill-[#B8974F]' : 'text-[#D8D0C0]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <Textarea
            id="test-review"
            label="Review Quote"
            value={form.review}
            onChange={(e) => setForm((f) => ({ ...f, review: e.target.value }))}
            rows={4}
            required
          />

          <ImageUploadField
            label="Client Portrait"
            bucket="website-media"
            folder="testimonials"
            currentPath={form.client_photo_path}
            currentUrl={form.client_photo_url}
            onUploaded={({ storagePath, signedUrl }) =>
              setForm((f) => ({ ...f, client_photo_path: storagePath, client_photo_url: signedUrl || '' }))
            }
            onClear={() => setForm((f) => ({ ...f, client_photo_path: '', client_photo_url: '' }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ToggleSwitch
              label="Published"
              checked={form.is_published}
              onChange={(checked) => setForm((f) => ({ ...f, is_published: checked }))}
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
        title="Delete Testimonial"
        description={`Delete testimonial by "${deleteTarget?.client_name}" permanently?`}
      />
    </div>
  );
}
