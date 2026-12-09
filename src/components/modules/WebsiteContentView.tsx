import { useEffect, useState, type FormEvent } from 'react';
import { FileText, Plus, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/validators';
import type { WebsiteContentBlock } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Textarea } from '../ui/FormFields';
import { Modal } from '../ui/Modal';

export function WebsiteContentView() {
  const { admin } = useAuth();
  const { showToast } = useToast();

  const [blocks, setBlocks] = useState<WebsiteContentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [newOpen, setNewOpen] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newError, setNewError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadContent = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('website_content')
        .select('*')
        .order('section_title', { ascending: true });
      if (data) {
        const list = data as WebsiteContentBlock[];
        setBlocks(list);
        if (!activeId && list.length > 0) setActiveId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadContent();
  }, []);

  const updateField = (id: string, field: keyof WebsiteContentBlock, value: string) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, [field]: value } : b)));
  };

  const handleSaveBlock = async (block: WebsiteContentBlock) => {
    if (!supabase) return;
    setSavingId(block.id);
    try {
      const { error } = await supabase
        .from('website_content')
        .update({
          section_title: block.section_title.trim(),
          heading: block.heading.trim(),
          subheading: block.subheading.trim(),
          body: block.body.trim(),
          cta_label: block.cta_label.trim(),
          updated_by: admin?.id || null,
        })
        .eq('id', block.id);
      if (error) throw new Error(error.message);

      await logAdminActivity('update', 'website_content', block.id, `Updated content record "${block.section_key}"`);
      showToast(`Saved "${block.section_title}"`, { variant: 'success' });
      await loadContent();
    } catch (err) {
      showToast('Save failed', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateBlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setNewError(null);
    const cleanKey = newKey.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    if (!cleanKey || !newTitle.trim()) {
      setNewError('Both section key and display title are required.');
      return;
    }

    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('website_content')
        .insert({
          section_key: cleanKey,
          section_title: newTitle.trim(),
          updated_by: admin?.id || null,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      await logAdminActivity('create', 'website_content', data.id, `Created content record "${cleanKey}"`);
      showToast('Content section created', { variant: 'success' });
      setNewOpen(false);
      setNewKey('');
      setNewTitle('');
      await loadContent();
      setActiveId(data.id);
    } catch (err) {
      setNewError(err instanceof Error ? err.message : 'Unable to create section.');
    } finally {
      setCreating(false);
    }
  };

  const activeBlock = blocks.find((b) => b.id === activeId) || blocks[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B]">
            Website Content Records
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Manage live public website headlines, marquee ticker phrases, and section copy synced to Supabase PostgreSQL.
          </p>
        </div>
        <Button onClick={() => setNewOpen(true)} icon={<Plus className="w-4 h-4" />}>
          Add Content Section
        </Button>
      </div>

      {loading ? (
        <SkeletonRows count={4} />
      ) : blocks.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No content records found"
          description="Create structured copy blocks (Hero, Agency Intro, About, Contact, Footer) for downstream website integration."
          actionLabel="Add First Section"
          onAction={() => setNewOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Section Selector */}
          <div className="lg:col-span-4 space-y-2">
            {blocks.map((block) => {
              const isSelected = activeBlock?.id === block.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => setActiveId(block.id)}
                  className={`w-full min-h-[56px] text-left px-4 py-3 rounded-2xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#162C22] border-[#162C22] text-[#FCFBF8]'
                      : 'bg-[#FCFBF8] border-[#E4DED1] hover:border-[#B8974F] text-[#16221B]'
                  }`}
                >
                  <p className="text-sm font-semibold truncate">{block.section_title}</p>
                  <p className={`text-xs font-mono mt-0.5 truncate ${isSelected ? 'text-[#C9A962]' : 'text-[#5E5B52]'}`}>
                    key: {block.section_key}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Editor */}
          {activeBlock && (
            <Card className="lg:col-span-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E4DED1]">
                <div>
                  <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
                    {activeBlock.section_title}
                  </h3>
                  <p className="text-xs font-mono text-[#5E5B52]">
                    {activeBlock.section_key} · Last saved {formatDateTime(activeBlock.updated_at)}
                  </p>
                </div>
                <Button
                  loading={savingId === activeBlock.id}
                  onClick={() => void handleSaveBlock(activeBlock)}
                  icon={<Save className="w-4 h-4" />}
                >
                  Save Record
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="wc-title"
                  label="Section Title"
                  value={activeBlock.section_title}
                  onChange={(e) => updateField(activeBlock.id, 'section_title', e.target.value)}
                />
                <Input
                  id="wc-cta"
                  label="Primary Action Label"
                  value={activeBlock.cta_label || ''}
                  onChange={(e) => updateField(activeBlock.id, 'cta_label', e.target.value)}
                />
              </div>

              <Input
                id="wc-heading"
                label="Heading"
                value={activeBlock.heading || ''}
                onChange={(e) => updateField(activeBlock.id, 'heading', e.target.value)}
              />

              <Input
                id="wc-subheading"
                label="Subheading"
                value={activeBlock.subheading || ''}
                onChange={(e) => updateField(activeBlock.id, 'subheading', e.target.value)}
              />

              {activeBlock.section_key === 'marquee' && (
                <div className="p-3 rounded-xl bg-[#F7F4ED] border border-[#E4DED1] text-xs text-[#3F3D36]">
                  Separate scrolling marquee phrases with a pipe (<span className="font-mono font-semibold">|</span>), e.g.{' '}
                  <span className="font-mono">Promotional films | Creator reels | Instagram | Posters</span>.
                </div>
              )}

              <Textarea
                id="wc-body"
                label="Body Copy"
                value={activeBlock.body || ''}
                onChange={(e) => updateField(activeBlock.id, 'body', e.target.value)}
                rows={6}
              />
            </Card>
          )}
        </div>
      )}

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Add Content Record"
        footer={
          <>
            <Button variant="outline" onClick={() => setNewOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button type="submit" form="new-content-form" loading={creating}>
              Create Section
            </Button>
          </>
        }
      >
        <form id="new-content-form" onSubmit={handleCreateBlock} className="space-y-4">
          {newError && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {newError}
            </div>
          )}
          <Input
            id="new-wc-title"
            label="Section Title"
            placeholder="Equipment & Studio Stage"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              setNewKey(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''));
            }}
            required
          />
          <Input
            id="new-wc-key"
            label="Section Key (snake_case)"
            placeholder="equipment_stage"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            required
          />
        </form>
      </Modal>
    </div>
  );
}
