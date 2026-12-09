import { useEffect, useState, type FormEvent } from 'react';
import { ListOrdered, Plus, Pencil, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, supabase } from '../../lib/supabase';
import type { ProcessStep } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Textarea, ToggleSwitch } from '../ui/FormFields';
import { ConfirmDialog, Modal } from '../ui/Modal';

interface ProcessStepForm {
  step_number: string;
  title: string;
  description: string;
  display_order: string;
  is_visible: boolean;
}

const emptyStep = (nextNum = 1): ProcessStepForm => ({
  step_number: String(nextNum),
  title: '',
  description: '',
  display_order: String(nextNum),
  is_visible: true,
});

export function ProcessStepsView() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ProcessStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProcessStep | null>(null);
  const [form, setForm] = useState<ProcessStepForm>(() => emptyStep(1));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProcessStep | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSteps = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('process_steps')
        .select('*')
        .order('display_order', { ascending: true })
        .order('step_number', { ascending: true });
      if (data) setItems(data as ProcessStep[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSteps();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyStep(items.length + 1));
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (step: ProcessStep) => {
    setEditing(step);
    setForm({
      step_number: String(step.step_number),
      title: step.title,
      description: step.description || '',
      display_order: String(step.display_order),
      is_visible: step.is_visible,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);

    const title = form.title.trim();
    const stepNumber = Math.max(1, Number.parseInt(form.step_number || '1', 10) || 1);
    const displayOrder = Math.max(0, Number.parseInt(form.display_order || '0', 10) || 0);

    if (!title) {
      setError('Step title is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        step_number: stepNumber,
        title,
        description: form.description.trim(),
        display_order: displayOrder,
        is_visible: form.is_visible,
      };

      if (editing) {
        const { error: err } = await supabase.from('process_steps').update(payload).eq('id', editing.id);
        if (err) throw new Error(err.message);
        await logAdminActivity('update', 'process_steps', editing.id, `Updated process step "${title}"`);
        showToast('Process step updated', { variant: 'success' });
      } else {
        const { data, error: err } = await supabase.from('process_steps').insert(payload).select('id').single();
        if (err) throw new Error(err.message);
        await logAdminActivity('create', 'process_steps', data.id, `Created process step "${title}"`);
        showToast('Process step added', { variant: 'success' });
      }

      setModalOpen(false);
      await loadSteps();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save process step.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      const { error: err } = await supabase.from('process_steps').delete().eq('id', deleteTarget.id);
      if (err) throw new Error(err.message);
      await logAdminActivity('delete', 'process_steps', deleteTarget.id, `Deleted process step "${deleteTarget.title}"`);
      showToast('Process step deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadSteps();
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
            Production Process Steps
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Manage the step-by-step workflow timeline displayed on the public FrameStudio site.
          </p>
        </div>
        <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
          Add Step
        </Button>
      </div>

      {loading ? (
        <SkeletonRows count={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ListOrdered className="w-6 h-6" />}
          title="No process steps configured"
          description="Add the stages clients move through from initial enquiry to final file delivery."
          actionLabel="Add First Step"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((step) => (
            <Card key={step.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-[#EFE9DC] text-[#5C4738] font-semibold">
                    Step {String(step.step_number).padStart(2, '0')}
                  </span>
                  <span className={`text-xs font-medium ${step.is_visible ? 'text-[#2E5A44]' : 'text-[#8A6F5A]'}`}>
                    {step.is_visible ? 'Visible' : 'Hidden'} · #{step.display_order}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#16221B]">{step.title}</h3>
                {step.description && (
                  <p className="text-xs text-[#5E5B52] leading-relaxed">{step.description}</p>
                )}
              </div>

              <div className="pt-3 border-t border-[#E4DED1] flex items-center justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => openEdit(step)} aria-label={`Edit ${step.title}`}>
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(step)}
                  aria-label={`Delete ${step.title}`}
                  className="text-[#9E2A2B] hover:bg-[#FDECEC]"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Process Step' : 'Add Process Step'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="process-step-form" loading={saving}>
              {editing ? 'Save Changes' : 'Create Step'}
            </Button>
          </>
        }
      >
        <form id="process-step-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="step-number"
              label="Step Number"
              type="number"
              min={1}
              value={form.step_number}
              onChange={(e) => setForm((f) => ({ ...f, step_number: e.target.value }))}
              required
            />
            <Input
              id="step-order"
              label="Display Order"
              type="number"
              min={0}
              value={form.display_order}
              onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
            />
          </div>

          <Input
            id="step-title"
            label="Step Title"
            placeholder="Enquire"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />

          <Textarea
            id="step-desc"
            label="Step Description"
            placeholder="Choose a service and share the basics on WhatsApp."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
          />

          <ToggleSwitch
            label="Visible on Public Website"
            checked={form.is_visible}
            onChange={(checked) => setForm((f) => ({ ...f, is_visible: checked }))}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Delete Process Step"
        description={`Delete step "${deleteTarget?.title}" permanently?`}
      />
    </div>
  );
}
