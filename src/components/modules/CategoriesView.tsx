import { useEffect, useState, type FormEvent } from 'react';
import { FolderKanban, Plus, Pencil, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, removeStorageObject, supabase } from '../../lib/supabase';
import { slugify } from '../../lib/validators';
import type { PortfolioCategory } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Textarea, ToggleSwitch } from '../ui/FormFields';
import { ImageUploadField } from '../ui/MediaUploaders';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { StorageImage } from '../ui/StorageImage';

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  image_path: string;
  image_url: string;
  display_order: string;
  is_active: boolean;
}

const emptyCat = (): CategoryForm => ({
  name: '',
  slug: '',
  description: '',
  image_path: '',
  image_url: '',
  display_order: '0',
  is_active: true,
});

export function CategoriesView() {
  const { showToast } = useToast();
  const [items, setItems] = useState<PortfolioCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PortfolioCategory | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyCat);
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('portfolio_categories')
        .select('*')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true });
      if (data) setItems(data as PortfolioCategory[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyCat());
    setSlugTouched(false);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: PortfolioCategory) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      image_path: cat.image_path || '',
      image_url: cat.image_url || '',
      display_order: String(cat.display_order),
      is_active: cat.is_active,
    });
    setSlugTouched(true);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);

    const name = form.name.trim();
    if (!name) {
      setError('Category name is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        slug: slugify(form.slug || name),
        description: form.description.trim(),
        image_path: form.image_path || null,
        image_url: form.image_url || null,
        display_order: Math.max(0, Number.parseInt(form.display_order || '0', 10) || 0),
        is_active: form.is_active,
      };

      if (editing) {
        const { error: err } = await supabase.from('portfolio_categories').update(payload).eq('id', editing.id);
        if (err) throw new Error(err.message);
        await logAdminActivity('update', 'portfolio_categories', editing.id, `Updated category "${name}"`);
        showToast('Category updated', { variant: 'success' });
      } else {
        const { data, error: err } = await supabase.from('portfolio_categories').insert(payload).select('id').single();
        if (err) throw new Error(err.message);
        await logAdminActivity('create', 'portfolio_categories', data.id, `Created category "${name}"`);
        showToast('Category created', { variant: 'success' });
      }

      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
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
      const { error: err } = await supabase.from('portfolio_categories').delete().eq('id', deleteTarget.id);
      if (err) throw new Error(err.message);
      await logAdminActivity('delete', 'portfolio_categories', deleteTarget.id, `Deleted category "${deleteTarget.name}"`);
      showToast('Category deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadCategories();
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
            Portfolio Categories
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Organize studio films across commercial, documentary, music, and brand reels.
          </p>
        </div>
        <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
          Add Category
        </Button>
      </div>

      {loading ? (
        <SkeletonRows count={3} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-6 h-6" />}
          title="No categories created"
          description="Create production categories like Commercial Spots, Documentary, or Brand Films to organize your projects."
          actionLabel="Add First Category"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((cat) => (
            <Card key={cat.id} padding="none" className="overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#EFE9DC] overflow-hidden">
                <StorageImage
                  bucket="website-media"
                  storagePath={cat.image_path}
                  fallbackUrl={cat.image_url || '/src/assets/images/category_commercial_film_1796739484123.jpg'}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#16221B] truncate">{cat.name}</h3>
                    <span className="text-xs font-mono tabular-nums text-[#5E5B52]">#{cat.display_order}</span>
                  </div>
                  <p className="text-xs font-mono text-[#8A6F5A] mt-0.5">/{cat.slug}</p>
                  {cat.description && (
                    <p className="text-xs text-[#5E5B52] mt-2 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E4DED1] flex items-center justify-between">
                  <span className={`text-xs font-medium ${cat.is_active ? 'text-[#2E5A44]' : 'text-[#8A6F5A]'}`}>
                    {cat.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(cat)} aria-label={`Edit ${cat.name}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(cat)}
                      aria-label={`Delete ${cat.name}`}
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
        title={editing ? 'Edit Category' : 'Add Category'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {editing ? 'Save Changes' : 'Create Category'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="cat-name"
              label="Category Name"
              placeholder="Commercial Films"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
              }}
              required
            />
            <Input
              id="cat-slug"
              label="Slug"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
              }}
              required
            />
          </div>

          <Textarea
            id="cat-desc"
            label="Description"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
          />

          <Input
            id="cat-order"
            label="Display Order"
            type="number"
            min={0}
            value={form.display_order}
            onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
          />

          <ImageUploadField
            label="Category Cover Image"
            bucket="website-media"
            folder="categories"
            currentPath={form.image_path}
            currentUrl={form.image_url}
            onUploaded={({ storagePath, signedUrl }) =>
              setForm((f) => ({ ...f, image_path: storagePath, image_url: signedUrl || '' }))
            }
            onClear={() => setForm((f) => ({ ...f, image_path: '', image_url: '' }))}
          />

          <ToggleSwitch
            label="Active Category"
            description="Available for portfolio assignment"
            checked={form.is_active}
            onChange={(checked) => setForm((f) => ({ ...f, is_active: checked }))}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Delete Category"
        description={`Delete "${deleteTarget?.name}"? Existing projects in this category will remain and become uncategorized.`}
      />
    </div>
  );
}
