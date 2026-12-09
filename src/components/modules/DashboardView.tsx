import { useEffect, useState } from 'react';
import {
  Film,
  MessageSquareMore,
  Briefcase,
  Image as ImageIcon,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDateTime, formatShortDate } from '../../lib/validators';
import type {
  AdminActivityLog,
  AdminSection,
  EnquiryItem,
  PortfolioProject,
} from '../../types/database';
import { Button } from '../ui/Button';
import { Card, SkeletonRows } from '../ui/Card';
import { StorageImage } from '../ui/StorageImage';

interface DashboardCounts {
  totalProjects: number;
  publishedProjects: number;
  draftProjects: number;
  newEnquiries: number;
  pendingEnquiries: number;
  totalServices: number;
  totalPackages: number;
  totalTestimonials: number;
  sourceBreakdown: { device: number; youtube: number; instagram: number; showcase: number };
  enquiryBreakdown: Record<'new' | 'contacted' | 'pending' | 'completed' | 'rejected', number>;
}

interface DashboardViewProps {
  onNavigate: (section: AdminSection) => void;
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<DashboardCounts>({
    totalProjects: 0,
    publishedProjects: 0,
    draftProjects: 0,
    newEnquiries: 0,
    pendingEnquiries: 0,
    totalServices: 0,
    totalPackages: 0,
    totalTestimonials: 0,
    sourceBreakdown: { device: 0, youtube: 0, instagram: 0, showcase: 0 },
    enquiryBreakdown: { new: 0, contacted: 0, pending: 0, completed: 0, rejected: 0 },
  });
  const [recentProjects, setRecentProjects] = useState<PortfolioProject[]>([]);
  const [recentEnquiries, setRecentEnquiries] = useState<EnquiryItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<AdminActivityLog[]>([]);

  const loadDashboard = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [
        allProjectsRes,
        servicesRes,
        packagesRes,
        testimonialsRes,
        allEnquiriesRes,
        recentProjectsRes,
        recentEnquiriesRes,
        logsRes,
      ] = await Promise.all([
        supabase.from('portfolio_projects').select('id, status, video_source'),
        supabase.from('services').select('id', { count: 'exact', head: true }),
        supabase.from('packages').select('id', { count: 'exact', head: true }),
        supabase.from('testimonials').select('id', { count: 'exact', head: true }),
        supabase.from('enquiries').select('id, status'),
        supabase
          .from('portfolio_projects')
          .select('*, category:portfolio_categories(id, name)')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('enquiries')
          .select('*')
          .order('submitted_at', { ascending: false })
          .limit(5),
        supabase
          .from('admin_activity_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(8),
      ]);

      const projRows = (allProjectsRes.data ?? []) as Array<{ id: string; status: string; video_source: string }>;
      const enqRows = (allEnquiriesRes.data ?? []) as Array<{ id: string; status: string }>;

      const sourceBreakdown = {
        device: projRows.filter((p) => p.video_source === 'device').length,
        youtube: projRows.filter((p) => p.video_source === 'youtube').length,
        instagram: projRows.filter((p) => p.video_source === 'instagram').length,
        showcase: projRows.filter((p) => p.video_source === 'showcase').length,
      };

      const enquiryBreakdown = {
        new: enqRows.filter((e) => e.status === 'new').length,
        contacted: enqRows.filter((e) => e.status === 'contacted').length,
        pending: enqRows.filter((e) => e.status === 'pending').length,
        completed: enqRows.filter((e) => e.status === 'completed').length,
        rejected: enqRows.filter((e) => e.status === 'rejected').length,
      };

      setCounts({
        totalProjects: projRows.length,
        publishedProjects: projRows.filter((p) => p.status === 'published').length,
        draftProjects: projRows.filter((p) => p.status === 'draft').length,
        newEnquiries: enquiryBreakdown.new,
        pendingEnquiries: enquiryBreakdown.pending,
        totalServices: servicesRes.count ?? 0,
        totalPackages: packagesRes.count ?? 0,
        totalTestimonials: testimonialsRes.count ?? 0,
        sourceBreakdown,
        enquiryBreakdown,
      });

      setRecentProjects((recentProjectsRes.data ?? []) as PortfolioProject[]);
      setRecentEnquiries((recentEnquiriesRes.data ?? []) as EnquiryItem[]);
      setRecentLogs((logsRes.data ?? []) as AdminActivityLog[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const kpiCards = [
    { label: 'Total Projects', value: counts.totalProjects, detail: `${counts.publishedProjects} published · ${counts.draftProjects} drafts`, action: () => onNavigate('portfolio') },
    { label: 'Published Reels', value: counts.publishedProjects, detail: 'Live in studio catalog', action: () => onNavigate('portfolio') },
    { label: 'Draft Projects', value: counts.draftProjects, detail: 'Awaiting review', action: () => onNavigate('portfolio') },
    { label: 'New Enquiries', value: counts.newEnquiries, detail: `${counts.pendingEnquiries} pending follow-up`, action: () => onNavigate('enquiries') },
    { label: 'Pending Enquiries', value: counts.pendingEnquiries, detail: 'Active client briefs', action: () => onNavigate('enquiries') },
    { label: 'Services', value: counts.totalServices, detail: 'Configured capabilities', action: () => onNavigate('services') },
    { label: 'Packages', value: counts.totalPackages, detail: 'Production tiers', action: () => onNavigate('packages') },
    { label: 'Testimonials', value: counts.totalTestimonials, detail: 'Client reviews', action: () => onNavigate('testimonials') },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B]">
            Studio Overview
          </h2>
          <p className="text-sm text-[#5E5B52] mt-1">
            Live database metrics across portfolio productions, client briefs, and studio services.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadDashboard()}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onNavigate('portfolio')}
            icon={<Film className="w-4 h-4" />}
          >
            Manage Portfolio
          </Button>
        </div>
      </div>

      {/* 8 Actual Database Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.action}
            className="text-left p-4 rounded-2xl bg-[#FCFBF8] border border-[#E4DED1] hover:border-[#B8974F] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5E5B52] truncate">{kpi.label}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#8A6F5A] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </div>
            <p className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B] font-mono tabular-nums">
              {loading ? '—' : kpi.value}
            </p>
            <p className="mt-1 text-[11px] text-[#5E5B52] truncate">{kpi.detail}</p>
          </button>
        ))}
      </div>

      {/* Quick Actions Strip */}
      <Card padding="sm" className="bg-[#162C22] border-[#162C22] text-[#FCFBF8]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#C9A962]">Quick Studio Actions</p>
            <p className="text-sm text-[#F7F4ED] mt-0.5">Jump directly into common administrative workflows.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="gold" size="sm" icon={<Film className="w-4 h-4" />} onClick={() => onNavigate('portfolio')}>
              Add Project
            </Button>
            <Button variant="secondary" size="sm" icon={<MessageSquareMore className="w-4 h-4" />} onClick={() => onNavigate('enquiries')}>
              Review Enquiries
            </Button>
            <Button variant="secondary" size="sm" icon={<Briefcase className="w-4 h-4" />} onClick={() => onNavigate('services')}>
              Services
            </Button>
            <Button variant="secondary" size="sm" icon={<ImageIcon className="w-4 h-4" />} onClick={() => onNavigate('media')}>
              Media Library
            </Button>
          </div>
        </div>
      </Card>

      {/* Real Distribution Analytics (Derived strictly from DB rows) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
              Portfolio by Video Source
            </h3>
            <span className="text-xs font-mono tabular-nums text-[#5E5B52]">
              {counts.totalProjects} total
            </span>
          </div>
          <div className="space-y-3">
            {(
              [
                { label: 'Direct Device Uploads (MP4 / MOV)', count: counts.sourceBreakdown.device, color: 'bg-[#162C22]' },
                { label: 'YouTube & Shorts Links', count: counts.sourceBreakdown.youtube, color: 'bg-[#B8974F]' },
                { label: 'Instagram Reels & Posts', count: counts.sourceBreakdown.instagram, color: 'bg-[#5C4738]' },
                { label: 'Studio Showcase Slots', count: counts.sourceBreakdown.showcase, color: 'bg-[#2E5A44]' },
              ] as const
            ).map((row) => {
              const pct = counts.totalProjects > 0 ? Math.round((row.count / counts.totalProjects) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#16221B]">{row.label}</span>
                    <span className="font-mono tabular-nums text-[#5E5B52]">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE9DC] overflow-hidden">
                    <div className={`h-full ${row.color} transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
              Enquiry Pipeline
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('enquiries')}
              className="text-xs font-medium text-[#162C22] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(['new', 'contacted', 'pending', 'completed', 'rejected'] as const).map((status) => (
              <div
                key={status}
                className="p-3 rounded-xl bg-[#F7F4ED] border border-[#E4DED1] text-center"
              >
                <p className="text-[11px] font-medium text-[#5E5B52] capitalize">{status}</p>
                <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#16221B]">
                  {counts.enquiryBreakdown[status]}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Projects & Recent Enquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
              Recent Projects
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('portfolio')}
              className="text-xs font-medium text-[#162C22] hover:underline cursor-pointer"
            >
              Open Portfolio
            </button>
          </div>

          {loading ? (
            <SkeletonRows count={3} />
          ) : recentProjects.length === 0 ? (
            <p className="text-sm text-[#5E5B52] py-6 text-center">
              No projects created yet. Add your first film in Portfolio.
            </p>
          ) : (
            <div className="divide-y divide-[#E4DED1]">
              {recentProjects.map((proj) => (
                <div key={proj.id} className="py-3 flex items-center gap-3">
                  <div className="w-16 h-11 rounded-lg overflow-hidden border border-[#E4DED1] shrink-0">
                    <StorageImage
                      bucket="portfolio-thumbnails"
                      storagePath={proj.thumbnail_path}
                      fallbackUrl={proj.thumbnail_url}
                      alt={proj.title}
                      fallbackLabel={proj.video_source}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#16221B] truncate">{proj.title}</p>
                    <p className="text-xs text-[#5E5B52] truncate">
                      {proj.category?.name || 'Uncategorized'} · {proj.video_source} · {proj.status}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#5E5B52] shrink-0">
                    {formatShortDate(proj.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
              Recent Enquiries
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('enquiries')}
              className="text-xs font-medium text-[#162C22] hover:underline cursor-pointer"
            >
              Open Inbox
            </button>
          </div>

          {loading ? (
            <SkeletonRows count={3} />
          ) : recentEnquiries.length === 0 ? (
            <p className="text-sm text-[#5E5B52] py-6 text-center">
              No enquiries recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E4DED1]">
              {recentEnquiries.map((enq) => (
                <div key={enq.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#16221B] truncate">
                      {enq.client_name}
                    </p>
                    <p className="text-xs text-[#5E5B52] truncate">
                      {enq.service_interested || 'Production Enquiry'} · {enq.status}
                      {enq.budget ? ` · ${enq.budget}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#5E5B52] shrink-0">
                    {formatShortDate(enq.submitted_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Admin Activity Audit Log */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
              Recent Activity Log
            </h3>
            <p className="text-xs text-[#5E5B52]">
              Immutable audit trail recorded by PostgreSQL security functions.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#5E5B52]">
            Latest {recentLogs.length}
          </span>
        </div>

        {loading ? (
          <SkeletonRows count={4} />
        ) : recentLogs.length === 0 ? (
          <p className="text-sm text-[#5E5B52] py-6 text-center">
            No administrative activity recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[#E4DED1]">
            {recentLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-[#16221B] font-medium truncate">{log.summary}</p>
                  <p className="text-xs text-[#5E5B52] truncate">
                    {log.actor_email} · {log.action} · {log.entity_type}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#5E5B52] shrink-0">
                  {formatDateTime(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
