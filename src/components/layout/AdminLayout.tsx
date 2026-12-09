import { useEffect, useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Film,
  FolderKanban,
  Briefcase,
  Package,
  MessageSquareMore,
  Quote,
  HelpCircle,
  Image as ImageIcon,
  FileText,
  Settings,
  Menu,
  X,
  Bell,
  LogOut,
  Clapperboard,
  CheckCheck,
  ListOrdered,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/validators';
import type { AdminSection, EnquiryItem } from '../../types/database';
import { StorageImage } from '../ui/StorageImage';
import { PWAInstallButton } from '../ui/PWAInstallButton';

interface NavItem {
  id: AdminSection;
  label: string;
  group: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard },
  { id: 'portfolio', label: 'Portfolio', group: 'Production', icon: Film },
  { id: 'categories', label: 'Categories', group: 'Production', icon: FolderKanban },
  { id: 'services', label: 'Services', group: 'Offerings', icon: Briefcase },
  { id: 'packages', label: 'Packages', group: 'Offerings', icon: Package },
  { id: 'enquiries', label: 'Enquiries', group: 'Clients', icon: MessageSquareMore },
  { id: 'testimonials', label: 'Testimonials', group: 'Clients', icon: Quote },
  { id: 'faqs', label: 'FAQs', group: 'Clients', icon: HelpCircle },
  { id: 'media', label: 'Media Library', group: 'Content', icon: ImageIcon },
  { id: 'process', label: 'Process Steps', group: 'Content', icon: ListOrdered },
  { id: 'content', label: 'Site Content', group: 'Content', icon: FileText },
  { id: 'settings', label: 'Settings & Profile', group: 'System', icon: Settings },
];

export const SECTION_TITLES: Record<AdminSection, string> = {
  dashboard: 'Studio Dashboard',
  portfolio: 'Portfolio Projects',
  categories: 'Portfolio Categories',
  services: 'Production Services',
  packages: 'Production Packages',
  enquiries: 'Client Enquiries',
  testimonials: 'Client Testimonials',
  faqs: 'Frequently Asked Questions',
  process: 'Production Process Steps',
  media: 'Media Asset Library',
  content: 'Website Content Records',
  settings: 'Settings & Profile',
};

interface AdminLayoutProps {
  activeSection: AdminSection;
  onNavigate: (section: AdminSection) => void;
  children: ReactNode;
}

export function AdminLayout({ activeSection, onNavigate, children }: AdminLayoutProps) {
  const { admin, profile, signOut } = useAuth();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadEnquiries, setUnreadEnquiries] = useState<EnquiryItem[]>([]);

  const loadNotifications = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('enquiries')
      .select('*')
      .eq('is_read', false)
      .order('submitted_at', { ascending: false })
      .limit(8);
    if (data) setUnreadEnquiries(data as EnquiryItem[]);
  };

  useEffect(() => {
    void loadNotifications();
  }, [activeSection]);

  const handleMarkAllRead = async () => {
    if (!supabase || unreadEnquiries.length === 0) return;
    const ids = unreadEnquiries.map((e) => e.id);
    const { error } = await supabase.from('enquiries').update({ is_read: true }).in('id', ids);
    if (!error) {
      setUnreadEnquiries([]);
      showToast('Notifications marked as read', { variant: 'success' });
    }
  };

  const handleNavSelect = (id: AdminSection) => {
    onNavigate(id);
    setDrawerOpen(false);
    setNotifOpen(false);
  };

  const groups = ['Overview', 'Production', 'Offerings', 'Clients', 'Content', 'System'];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#162C22] text-[#F7F4ED]">
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-[#FCFBF8]/10">
        <button
          type="button"
          onClick={() => handleNavSelect('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer min-w-0"
        >
          <div className="w-9 h-9 rounded-xl bg-[#B8974F] text-[#0F1F18] flex items-center justify-center shrink-0">
            <Clapperboard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="font-editorial text-xl font-semibold tracking-tight block leading-none text-[#FCFBF8] truncate">
              FrameStudio
            </span>
            <span className="text-[11px] text-[#E4DED1]/70 block mt-0.5 truncate">
              Admin Console
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#E4DED1] hover:bg-[#1E3A2F] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Primary administration navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group} className="space-y-1">
              <p className="px-3 text-[11px] font-medium text-[#C9A962]/80 tracking-wide">
                {group}
              </p>
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const badgeCount = item.id === 'enquiries' ? unreadEnquiries.length : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavSelect(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B8974F] text-[#0F1F18] font-semibold'
                        : 'text-[#E4DED1] hover:bg-[#1E3A2F] hover:text-[#FCFBF8]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badgeCount > 0 && (
                      <span
                        className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                          active ? 'bg-[#0F1F18] text-[#FCFBF8]' : 'bg-[#B8974F]/25 text-[#C9A962]'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#FCFBF8]/10 space-y-2">
        <button
          type="button"
          onClick={() => handleNavSelect('settings')}
          className="w-full min-h-[48px] flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#1E3A2F] transition-colors text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#C9A962]/40 shrink-0 bg-[#1E3A2F]">
            <StorageImage
              bucket="admin-avatars"
              storagePath={profile?.avatar_path}
              fallbackUrl={profile?.avatar_url || '/src/assets/images/studio_director_avatar_1796739484431.jpg'}
              alt={profile?.full_name || 'Administrator'}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#FCFBF8] truncate">
              {profile?.full_name || admin?.email || 'Administrator'}
            </p>
            <p className="text-[11px] text-[#E4DED1]/70 truncate capitalize">
              {admin?.role.replace('_', ' ') || 'admin'}
            </p>
          </div>
        </button>

        <PWAInstallButton variant="sidebar" />

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#C9A962] hover:bg-[#1E3A2F] hover:text-[#FCFBF8] transition-colors"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>View Public Website</span>
        </a>

        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#E4DED1] hover:bg-[#9E2A2B]/30 hover:text-[#FCFBF8] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#F7F4ED] text-[#16221B] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#1E3A2F] sticky top-0 h-[100dvh]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#0F1F18]/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[84vw] h-full shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Compact 48px mobile / 64px desktop) */}
        <header className="sticky top-0 z-30 h-12 sm:h-14 lg:h-16 bg-[#FCFBF8]/95 backdrop-blur-md border-b border-[#E4DED1] px-3 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-center rounded-xl text-[#16221B] hover:bg-[#EFE9DC] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="hidden lg:flex items-center gap-2 text-xs text-[#5E5B52]">
                <span>FrameStudio Admin</span>
                <span aria-hidden="true">/</span>
                <span className="font-medium text-[#16221B]">{SECTION_TITLES[activeSection]}</span>
              </div>
              <h1 className="lg:hidden font-editorial text-lg font-semibold text-[#16221B] truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <div className="hidden sm:block">
              <PWAInstallButton variant="topbar" />
            </div>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#16221B] hover:bg-[#EFE9DC] transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadEnquiries.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9E2A2B] text-[#FCFBF8] text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                  {unreadEnquiries.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavSelect('settings')}
              aria-label="Open profile and settings"
              className="hidden sm:flex items-center gap-2 min-h-[44px] pl-1.5 pr-3 rounded-xl hover:bg-[#EFE9DC] transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden border border-[#D8D0C0] shrink-0">
                <StorageImage
                  bucket="admin-avatars"
                  storagePath={profile?.avatar_path}
                  fallbackUrl={profile?.avatar_url || '/src/assets/images/studio_director_avatar_1796739484431.jpg'}
                  alt={profile?.full_name || 'Admin'}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs font-semibold text-[#16221B] max-w-[120px] truncate">
                {profile?.full_name || 'Studio Admin'}
              </span>
            </button>

            {/* Notification Center Dropdown */}
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 top-12 w-[calc(100vw-24px)] max-w-sm z-50 rounded-2xl bg-[#FCFBF8] border border-[#E4DED1] shadow-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E4DED1] flex items-center justify-between gap-2 bg-[#F7F4ED]">
                    <span className="text-xs font-semibold text-[#16221B]">
                      Unread Enquiries ({unreadEnquiries.length})
                    </span>
                    {unreadEnquiries.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleMarkAllRead()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#162C22] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E4DED1]">
                    {unreadEnquiries.length === 0 ? (
                      <p className="p-5 text-center text-xs text-[#5E5B52]">
                        No unread enquiries in queue.
                      </p>
                    ) : (
                      unreadEnquiries.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavSelect('enquiries')}
                          className="w-full text-left px-4 py-3 hover:bg-[#F7F4ED] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#16221B] truncate">
                              {item.client_name}
                            </span>
                            <span className="text-[11px] font-mono text-[#5E5B52] shrink-0">
                              {formatDateTime(item.submitted_at)}
                            </span>
                          </div>
                          <p className="text-xs text-[#5E5B52] truncate mt-0.5">
                            {item.service_interested || 'General Production Brief'}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-5 sm:py-6 pb-20 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-13 bg-[#FCFBF8]/95 backdrop-blur-md border-t border-[#E4DED1] grid grid-cols-4 items-center px-1"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'portfolio', label: 'Portfolio', icon: Film },
            { id: 'enquiries', label: 'Enquiries', icon: MessageSquareMore },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavSelect(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[#162C22] font-semibold' : 'text-[#5E5B52]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg text-[#5E5B52] cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] leading-none">Modules</span>
        </button>
      </nav>
    </div>
  );
}
