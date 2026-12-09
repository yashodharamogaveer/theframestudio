import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  MessageSquareMore,
  Search,
  Download,
  Plus,
  Trash2,
  Mail,
  Phone,
  Eye,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, supabase } from '../../lib/supabase';
import { escapeCsvCell, formatDateTime, isValidEmail } from '../../lib/validators';
import type { EnquiryItem, EnquiryStatus } from '../../types/database';
import { Button } from '../ui/Button';
import { Card, EmptyState, SkeletonRows } from '../ui/Card';
import { Input, Select, Textarea } from '../ui/FormFields';
import { ConfirmDialog, Modal } from '../ui/Modal';

const STATUS_OPTIONS: Array<{ value: EnquiryStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
];

const statusTextStyle: Record<EnquiryStatus, string> = {
  new: 'text-[#9E7E38] font-semibold',
  contacted: 'text-[#162C22] font-semibold',
  pending: 'text-[#5C4738] font-semibold',
  completed: 'text-[#2E5A44] font-semibold',
  rejected: 'text-[#9E2A2B] font-medium',
};

export function EnquiriesView() {
  const { showToast } = useToast();
  const [items, setItems] = useState<EnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');

  const [selected, setSelected] = useState<EnquiryItem | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('new');
  const [editNotes, setEditNotes] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    client_name: '',
    email: '',
    phone: '',
    service_interested: '',
    budget: '',
    message: '',
  });
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EnquiryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEnquiries = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('enquiries')
        .select('*')
        .order('submitted_at', { ascending: false });
      if (data) setItems(data as EnquiryItem[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEnquiries();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hit =
          item.client_name.toLowerCase().includes(q) ||
          (item.email || '').toLowerCase().includes(q) ||
          (item.business_name || '').toLowerCase().includes(q) ||
          (item.location || '').toLowerCase().includes(q) ||
          (item.service_interested || '').toLowerCase().includes(q) ||
          (item.message || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [items, search, statusFilter]);

  const openDetails = async (item: EnquiryItem) => {
    setSelected(item);
    setEditStatus(item.status);
    setEditNotes(item.admin_notes || '');

    if (!item.is_read && supabase) {
      await supabase.from('enquiries').update({ is_read: true }).eq('id', item.id);
      setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, is_read: true } : row)));
    }
  };

  const handleUpdateDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !selected) return;
    setSavingDetail(true);
    try {
      const { error } = await supabase
        .from('enquiries')
        .update({
          status: editStatus,
          admin_notes: editNotes.trim(),
          is_read: true,
        })
        .eq('id', selected.id);
      if (error) throw new Error(error.message);

      await logAdminActivity(
        'update',
        'enquiries',
        selected.id,
        `Updated enquiry from ${selected.client_name} to ${editStatus}`
      );
      showToast('Enquiry updated', { variant: 'success' });
      setSelected(null);
      await loadEnquiries();
    } catch (err) {
      showToast('Update failed', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      setSavingDetail(false);
    }
  };

  const handleCreateManual = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setCreateError(null);

    if (!newForm.client_name.trim()) {
      setCreateError('Client name is required.');
      return;
    }
    if (!isValidEmail(newForm.email)) {
      setCreateError('Enter a valid client email address.');
      return;
    }
    if (!newForm.message.trim()) {
      setCreateError('Project brief or message is required.');
      return;
    }

    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('enquiries')
        .insert({
          client_name: newForm.client_name.trim(),
          email: newForm.email.trim().toLowerCase(),
          phone: newForm.phone.trim(),
          service_interested: newForm.service_interested.trim(),
          budget: newForm.budget.trim(),
          message: newForm.message.trim(),
          status: 'new',
          source: 'manual',
          is_read: true,
        })
        .select('id')
        .single();
      if (error) throw new Error(error.message);

      await logAdminActivity('create', 'enquiries', data.id, `Logged manual enquiry for ${newForm.client_name.trim()}`);
      showToast('Enquiry logged', { variant: 'success' });
      setCreateOpen(false);
      setNewForm({ client_name: '', email: '', phone: '', service_interested: '', budget: '', message: '' });
      await loadEnquiries();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to save enquiry.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('enquiries').delete().eq('id', deleteTarget.id);
      if (error) throw new Error(error.message);
      await logAdminActivity('delete', 'enquiries', deleteTarget.id, `Deleted enquiry from ${deleteTarget.client_name}`);
      showToast('Enquiry deleted', { variant: 'success' });
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      await loadEnquiries();
    } catch (err) {
      showToast('Delete failed', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Client Name',
      'Business / Event',
      'Location',
      'Preferred Date',
      'Email',
      'Phone',
      'Service Interested',
      'Estimated Price',
      'Budget',
      'Source',
      'Status',
      'Submitted At',
      'Message',
      'Admin Notes',
    ];
    const rows = filtered.map((e) => [
      escapeCsvCell(e.client_name),
      escapeCsvCell(e.business_name || ''),
      escapeCsvCell(e.location || ''),
      escapeCsvCell(e.preferred_date || ''),
      escapeCsvCell(e.email || ''),
      escapeCsvCell(e.phone),
      escapeCsvCell(e.service_interested),
      escapeCsvCell(e.estimated_price != null ? String(e.estimated_price) : ''),
      escapeCsvCell(e.budget),
      escapeCsvCell(e.source),
      escapeCsvCell(e.status),
      escapeCsvCell(e.submitted_at),
      escapeCsvCell(e.message),
      escapeCsvCell(e.admin_notes),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `framestudio-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    void logAdminActivity('export', 'enquiries', null, `Exported ${filtered.length} enquiries to CSV`);
    showToast(`Exported ${filtered.length} enquiries`, { variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B]">
            Client Enquiries
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Review incoming shoot briefs, update pipeline statuses, and export records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            icon={<Download className="w-4 h-4" />}
          >
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} icon={<Plus className="w-4 h-4" />}>
            Log Enquiry
          </Button>
        </div>
      </div>

      {/* Filter Controls */}
      <Card padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-[#5E5B52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Search client name, email, service, or brief..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#D8D0C0] text-sm text-[#16221B]"
            />
          </div>
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | EnquiryStatus)}
            options={[{ value: 'all', label: 'All Statuses' }, ...STATUS_OPTIONS]}
          />
        </div>
      </Card>

      {loading ? (
        <SkeletonRows count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MessageSquareMore className="w-6 h-6" />}
          title="No enquiries match your filters"
          description="Client briefs sent via authorized integrations or logged manually will appear here."
          actionLabel="Log Manual Enquiry"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <>
          {/* Mobile Card List (320px–767px) */}
          <div className="md:hidden space-y-3">
            {filtered.map((item) => (
              <Card key={item.id} padding="sm" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#16221B] truncate">
                      {item.client_name} {!item.is_read ? '· Unread' : ''}
                    </p>
                    <p className="text-xs text-[#5E5B52] truncate">
                      {item.business_name || item.email || item.location || `via ${item.source}`}
                    </p>
                  </div>
                  <span className={`text-xs capitalize shrink-0 ${statusTextStyle[item.status]}`}>
                    {item.status}
                  </span>
                </div>

                <div className="text-xs text-[#3F3D36] space-y-1">
                  <p className="font-medium">
                    {item.service_interested || 'General Production'}
                    {item.budget ? ` · ${item.budget}` : ''}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                  <p className="line-clamp-2 text-[#5E5B52]">{item.message}</p>
                </div>

                <div className="pt-2 border-t border-[#E4DED1] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-[#5E5B52]">
                    {formatDateTime(item.submitted_at)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => void openDetails(item)}>
                      View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete enquiry from ${item.client_name}`}
                      className="text-[#9E2A2B]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table (768px+) */}
          <Card padding="none" className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4DED1] bg-[#F7F4ED] text-xs font-semibold text-[#5E5B52]">
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Service & Budget</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DED1] text-sm">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F7F4ED]/60 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#16221B]">
                          {item.client_name}
                          {!item.is_read && <span className="ml-2 text-xs text-[#9E7E38]">(Unread)</span>}
                        </p>
                        <p className="text-xs text-[#5E5B52]">
                          {item.business_name || item.email || item.location || `via ${item.source}`}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-xs font-medium text-[#16221B]">
                          {item.service_interested || 'General Production'}
                        </p>
                        <p className="text-xs text-[#5E5B52] font-mono tabular-nums">
                          {item.budget || (item.estimated_price != null ? `Est. ₹${Number(item.estimated_price).toLocaleString('en-IN')}` : 'Budget unspecified')}
                          {item.preferred_date ? ` · ${item.preferred_date}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs capitalize ${statusTextStyle[item.status]}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#5E5B52]">
                        {formatDateTime(item.submitted_at)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void openDetails(item)}
                            icon={<Eye className="w-4 h-4" />}
                          >
                            Details
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete enquiry from ${item.client_name}`}
                            className="text-[#9E2A2B] hover:bg-[#FDECEC]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Enquiry Detail & Notes Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.client_name || 'Enquiry Details'}
        subtitle={selected ? `Submitted ${formatDateTime(selected.submitted_at)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)} disabled={savingDetail}>
              Close
            </Button>
            <Button type="submit" form="enquiry-detail-form" loading={savingDetail}>
              Save Status & Notes
            </Button>
          </>
        }
      >
        {selected && (
          <form id="enquiry-detail-form" onSubmit={handleUpdateDetails} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F7F4ED] border border-[#E4DED1] text-xs">
              <div className="flex items-center gap-2 text-[#16221B]">
                <Mail className="w-4 h-4 text-[#5C4738] shrink-0" />
                {selected.email ? (
                  <a href={`mailto:${selected.email}`} className="underline truncate">
                    {selected.email}
                  </a>
                ) : (
                  <span className="text-[#5E5B52]">No email provided</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[#16221B]">
                <Phone className="w-4 h-4 text-[#5C4738] shrink-0" />
                <span>{selected.phone || 'No phone provided'}</span>
              </div>
              <div>
                <span className="text-[#5E5B52]">Service:</span>{' '}
                <span className="font-semibold text-[#16221B]">{selected.service_interested || '—'}</span>
              </div>
              <div>
                <span className="text-[#5E5B52]">Budget / Est.:</span>{' '}
                <span className="font-semibold font-mono tabular-nums text-[#16221B]">
                  {selected.budget || (selected.estimated_price != null ? `Est. ₹${Number(selected.estimated_price).toLocaleString('en-IN')}` : '—')}
                </span>
              </div>
              <div>
                <span className="text-[#5E5B52]">Business / Event:</span>{' '}
                <span className="font-semibold text-[#16221B]">{selected.business_name || '—'}</span>
              </div>
              <div>
                <span className="text-[#5E5B52]">Location / Date:</span>{' '}
                <span className="font-semibold text-[#16221B]">
                  {[selected.location, selected.preferred_date].filter(Boolean).join(' · ') || '—'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#16221B]">Client Message</span>
              <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#E4DED1] text-sm text-[#16221B] whitespace-pre-wrap leading-relaxed">
                {selected.message}
              </div>
            </div>

            <Select
              id="enq-status-select"
              label="Pipeline Status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
              options={STATUS_OPTIONS}
            />

            <Textarea
              id="enq-notes"
              label="Internal Admin Notes"
              placeholder="Call notes, treatment deck sent, follow-up dates..."
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={4}
            />
          </form>
        )}
      </Modal>

      {/* Manual Enquiry Creation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log Client Enquiry"
        subtitle="Record an inbound phone, WhatsApp, or email production lead."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button type="submit" form="create-enquiry-form" loading={creating}>
              Save Enquiry
            </Button>
          </>
        }
      >
        <form id="create-enquiry-form" onSubmit={handleCreateManual} className="space-y-4" noValidate>
          {createError && (
            <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
              {createError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="new-enq-name"
              label="Client Name"
              value={newForm.client_name}
              onChange={(e) => setNewForm((f) => ({ ...f, client_name: e.target.value }))}
              required
            />
            <Input
              id="new-enq-email"
              label="Email"
              type="email"
              value={newForm.email}
              onChange={(e) => setNewForm((f) => ({ ...f, email: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              id="new-enq-phone"
              label="Phone"
              value={newForm.phone}
              onChange={(e) => setNewForm((f) => ({ ...f, phone: e.target.value }))}
            />
            <Input
              id="new-enq-service"
              label="Service Interested"
              placeholder="Brand Film"
              value={newForm.service_interested}
              onChange={(e) => setNewForm((f) => ({ ...f, service_interested: e.target.value }))}
            />
            <Input
              id="new-enq-budget"
              label="Budget"
              placeholder="$10,000 - $15,000"
              value={newForm.budget}
              onChange={(e) => setNewForm((f) => ({ ...f, budget: e.target.value }))}
            />
          </div>

          <Textarea
            id="new-enq-msg"
            label="Project Brief / Message"
            value={newForm.message}
            onChange={(e) => setNewForm((f) => ({ ...f, message: e.target.value }))}
            rows={4}
            required
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Delete Enquiry"
        description={`Delete the enquiry from "${deleteTarget?.client_name}" permanently?`}
      />
    </div>
  );
}
