import { useEffect, useState, type FormEvent } from 'react';
import { HelpCircle, Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, supabase } from '../../lib/supabase';
import type { FaqItem } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Textarea, ToggleSwitch } from '../ui/FormFields';
import { ConfirmDialog, Modal } from '../ui/Modal';

export function FaqsView() {
  const { showToast } = useToast();
  const [items, setItems] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FaqItem | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFaqs = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('faqs')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (data) setItems(data as FaqItem[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFaqs();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setQuestion('');
    setAnswer('');
    setIsActive(true);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (faq: FaqItem) => {
    setEditing(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setIsActive(faq.is_active);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);

    if (question.trim().length < 3 || answer.trim().length < 3) {
      setError('Both question and answer must be at least 3 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const { error: err } = await supabase
          .from('faqs')
          .update({ question: question.trim(), answer: answer.trim(), is_active: isActive })
          .eq('id', editing.id);
        if (err) throw new Error(err.message);
        await logAdminActivity('update', 'faqs', editing.id, `Updated FAQ: ${question.trim().slice(0, 60)}`);
        showToast('FAQ updated', { variant: 'success' });
      } else {
        const nextOrder = items.length > 0 ? Math.max(...items.map((i) => i.display_order)) + 1 : 0;
        const { data, error: err } = await supabase
          .from('faqs')
          .insert({
            question: question.trim(),
            answer: answer.trim(),
            is_active: isActive,
            display_order: nextOrder,
          })
          .select('id')
          .single();
        if (err) throw new Error(err.message);
        await logAdminActivity('create', 'faqs', data.id, `Created FAQ: ${question.trim().slice(0, 60)}`);
        showToast('FAQ created', { variant: 'success' });
      }

      setModalOpen(false);
      await loadFaqs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save FAQ.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!supabase) return;
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= items.length) return;

    const current = items[index];
    const target = items[swapIndex];
    const orderA = current.display_order === target.display_order ? index : current.display_order;
    const orderB = current.display_order === target.display_order ? swapIndex : target.display_order;

    await Promise.all([
      supabase.from('faqs').update({ display_order: orderB }).eq('id', current.id),
      supabase.from('faqs').update({ display_order: orderA }).eq('id', target.id),
    ]);
    await loadFaqs();
  };

  const handleToggleActive = async (faq: FaqItem) => {
    if (!supabase) return;
    await supabase.from('faqs').update({ is_active: !faq.is_active }).eq('id', faq.id);
    await loadFaqs();
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      const { error: err } = await supabase.from('faqs').delete().eq('id', deleteTarget.id);
      if (err) throw new Error(err.message);
      await logAdminActivity('delete', 'faqs', deleteTarget.id, `Deleted FAQ: ${deleteTarget.question.slice(0, 60)}`);
      showToast('FAQ deleted', { variant: 'success' });
      setDeleteTarget(null);
      await loadFaqs();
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
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Maintain client onboarding, licensing, and production timeline FAQs.
          </p>
        </div>
        <Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
          Add FAQ
        </Button>
      </div>

      {loading ? (
        <SkeletonRows count={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="w-6 h-6" />}
          title="No FAQs added yet"
          description="Document common client questions on turnaround times, usage rights, and travel."
          actionLabel="Add First FAQ"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-3">
          {items.map((faq, idx) => (
            <Card key={faq.id} padding="sm" className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#5E5B52]">
                    <span className="font-mono tabular-nums">#{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(faq)}
                      className={`font-semibold cursor-pointer ${
                        faq.is_active ? 'text-[#2E5A44]' : 'text-[#8A6F5A]'
                      }`}
                    >
                      {faq.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                  <h3 className="text-base font-semibold text-[#16221B]">{faq.question}</h3>
                  <p className="text-sm text-[#5E5B52] leading-relaxed">{faq.answer}</p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label="Move FAQ up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={idx === items.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label="Move FAQ down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(faq)} aria-label="Edit FAQ">
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(faq)}
                    aria-label="Delete FAQ"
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
        title={editing ? 'Edit FAQ' : 'Add FAQ'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="faq-form" loading={saving}>
              {editing ? 'Save Changes' : 'Create FAQ'}
            </Button>
          </>
        }
      >
        <form id="faq-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {error}
            </div>
          )}
          <Input
            id="faq-q"
            label="Question"
            placeholder="What is the typical post-production turnaround time?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
          />
          <Textarea
            id="faq-a"
            label="Answer"
            placeholder="First editorial cuts are delivered within 7 business days..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={4}
            required
          />
          <ToggleSwitch
            label="Active FAQ"
            checked={isActive}
            onChange={setIsActive}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Delete FAQ"
        description={`Delete "${deleteTarget?.question}" permanently?`}
      />
    </div>
  );
}
