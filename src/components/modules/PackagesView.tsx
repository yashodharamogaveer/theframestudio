import { useEffect, useState, type FormEvent } from 'react';
import { Package, Plus, Pencil, Trash2, Star, Check, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, supabase } from '../../lib/supabase';
import type { PackageItem } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Select, Textarea, ToggleSwitch } from '../ui/FormFields';
import { ConfirmDialog, Modal } from '../ui/Modal';

interface PackageForm {
  name: string;
  package_type: 'one_time' | 'monthly';
  price_display: string;
  price_amount: string;
  billing_cycle: string;
  description: string;
  features: string[];
  cta_label: string;
  is_featured: boolean;
  is_active: boolean;
  display_order: string;
}

const emptyPackage = (): PackageForm => ({
  name: '',
  package_type: 'one_time',
  price_display: '',
  price_amount: '',
  billing_cycle: 'One-time',
  description: '',
  features: [],
  cta_label: 'Enquire',
  is_featured: false,
  is_active: true,
  display_order: '0',
});

export function PackagesView() {
  const { showToast } = useToast();
  const [items, setItems] = useState<PackageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PackageItem | null>(null);
  const [form, setForm] = useState<PackageForm>(emptyPackage);
  const [featureInput, setFeatureInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PackageItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPackages = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('packages')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (data) setItems(data as PackageItem[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPackages();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyPackage());
    setFeatureInput('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (pkg: PackageItem) => {
    setEditing(pkg);
    setForm({
      name: pkg.name,
      package_type: pkg.package_type === 'monthly' ? 'monthly' : 'one_time',
      price_display: pkg.price_display,
      price_amount: pkg.price_amount != null ? String(pkg.price_amount) : '',
      billing_cycle: pkg.billing_cycle || 'One-time',
      description: pkg.description || '',
      features: Array.isArray(pkg.features) ? pkg.features : [],
      cta_label: pkg.cta_label || '',
      is_featured: pkg.is_featured,
      is_active: pkg.is_active,
      display_order: String(pkg.display_order),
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

    const name = form.name.trim();
    const priceDisplay = form.price_display.trim();
    if (!name || !priceDisplay) {
      setError('Package name and display price are required.');
      return;
    }

    const priceAmount = form.price_amount.trim() ? Number.parseFloat(form.price_amount) : null;
    if (priceAmount !== null && (Number.isNaN(priceAmount) || priceAmount < 0)) {
      setError('Numeric price must be zero or positive.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        package_type: form.package_type,
        price_display: priceDisplay,
        price_amount: priceAmount,
        billing_cycle: form.billing_cycle.trim() || (form.package_type === 'monthly' ? 'Monthly (Frame Social)' : 'One-time'),
        description: form.description.trim(),
        features: form.features,
        cta_label: form.cta_label.trim(),
        is_featured: form.is_featured,
        is_active: form.is_active,
        display_order: Math.max(0, Number.parseInt(form.display_order || '0', 10) || 0),
      };

      if (editing) {
        const { error: err } = await supabase.from('packages').update(payload).eq('id', editing.id);
        if (err) throw new Error(err.message);
        await logAdminActivity('update', 'packages', editing.id, `Updated package "${name}"`);
        showToast('Package updated', { variant: 'success' });
      } else {
        const { data, error: err } = await supabase.from('packages').insert(payload).select('id').single();
        if (err) throw new Error(err.message);
        await logAdminActivity('create', 'packages', data.id, `Created package "${name}"`);
        showToast('Package created', { variant: 'success' });
      }

      setModalOpen(false);
      await loadPackages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save package.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      const { error: err } = await supabase.from('packages').delete().eq('id', deleteTarget.id);
      if (err) throw new Error(err.message);
      await logAdminActivity('delete', 'packages', deleteTarget.id, `Deleted package "${deleteTarget.name}"`);
      showToast('Package deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadPackages();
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
            Production Packages
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Configure tiered shoot scopes, pricing, and included production deliverables.
          </p>
        </div>
        <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
          Add Package
        </Button>
      </div>

      {loading ? (
        <SkeletonRows count={3} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6" />}
          title="No packages configured"
          description="Create production packages with transparent pricing and deliverable checklists."
          actionLabel="Add First Package"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((pkg) => (
            <Card
              key={pkg.id}
              className={`flex flex-col justify-between gap-4 ${
                pkg.is_featured ? 'border-[#B8974F] bg-[#FCFBF8]' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-semibold text-[#16221B]">{pkg.name}</h3>
                    <p className="text-xs text-[#5E5B52] mt-0.5">
                      {pkg.package_type === 'monthly' ? 'Monthly (Frame Social)' : 'One-Time'} · {pkg.billing_cycle}
                    </p>
                  </div>
                  {pkg.is_featured && (
                    <Star className="w-4 h-4 text-[#B8974F] fill-[#B8974F] shrink-0 mt-1" />
                  )}
                </div>

                <p className="font-editorial text-3xl font-semibold text-[#162C22] font-mono tabular-nums">
                  {pkg.price_display}
                </p>

                {pkg.description && (
                  <p className="text-xs text-[#5E5B52] leading-relaxed">{pkg.description}</p>
                )}

                {Array.isArray(pkg.features) && pkg.features.length > 0 && (
                  <ul className="space-y-2 pt-2 border-t border-[#E4DED1]">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-[#16221B]">
                        <Check className="w-4 h-4 text-[#4A5D46] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-3 border-t border-[#E4DED1] flex items-center justify-between">
                <span className={`text-xs font-medium ${pkg.is_active ? 'text-[#2E5A44]' : 'text-[#8A6F5A]'}`}>
                  {pkg.is_active ? 'Active' : 'Inactive'} · #{pkg.display_order}
                </span>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(pkg)} aria-label={`Edit ${pkg.name}`}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(pkg)}
                    aria-label={`Delete ${pkg.name}`}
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
        title={editing ? 'Edit Package' : 'Add Package'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="package-form" loading={saving}>
              {editing ? 'Save Changes' : 'Create Package'}
            </Button>
          </>
        }
      >
        <form id="package-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="pkg-name"
              label="Package Name"
              placeholder="Signature Brand Campaign"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            <Input
              id="pkg-price-disp"
              label="Price Display"
              placeholder="$8,500"
              value={form.price_display}
              onChange={(e) => setForm((f) => ({ ...f, price_display: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              id="pkg-type"
              label="Pricing Tab Category"
              value={form.package_type}
              onChange={(e) => {
                const nextType = e.target.value as 'one_time' | 'monthly';
                setForm((f) => ({
                  ...f,
                  package_type: nextType,
                  billing_cycle: nextType === 'monthly' ? 'Monthly (Frame Social)' : 'One-time',
                }));
              }}
              options={[
                { value: 'one_time', label: 'One-Time' },
                { value: 'monthly', label: 'Monthly (Frame Social)' },
              ]}
            />
            <Input
              id="pkg-price-num"
              label="Numeric Starting Rate (₹)"
              type="number"
              min={0}
              step="0.01"
              placeholder="1500"
              value={form.price_amount}
              onChange={(e) => setForm((f) => ({ ...f, price_amount: e.target.value }))}
            />
            <Input
              id="pkg-order"
              label="Display Order"
              type="number"
              min={0}
              value={form.display_order}
              onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="pkg-cycle"
              label="Scope / Billing Cycle Label"
              placeholder="One-time"
              value={form.billing_cycle}
              onChange={(e) => setForm((f) => ({ ...f, billing_cycle: e.target.value }))}
            />
            <Input
              id="pkg-cta"
              label="Button CTA Label"
              placeholder="Enquire"
              value={form.cta_label}
              onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))}
            />
          </div>

          <Textarea
            id="pkg-desc"
            label="Package Summary"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={2}
          />

          {/* Features Builder */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#16221B]">Included Features</span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add deliverable (e.g. Color grading in DaVinci Resolve)"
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
                    aria-label="Remove feature"
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center text-[#9E2A2B] hover:bg-[#FDECEC] rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ToggleSwitch
              label="Active Package"
              checked={form.is_active}
              onChange={(checked) => setForm((f) => ({ ...f, is_active: checked }))}
            />
            <ToggleSwitch
              label="Featured Package"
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
        title="Delete Package"
        description={`Delete "${deleteTarget?.name}" permanently?`}
      />
    </div>
  );
}
