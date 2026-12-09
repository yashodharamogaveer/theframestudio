import { useState } from 'react';
import { Clapperboard } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthPortal } from './components/auth/AuthPortal';
import { SupabaseSetupScreen } from './components/auth/SupabaseSetupScreen';
import { AdminLayout } from './components/layout/AdminLayout';
import { DashboardView } from './components/modules/DashboardView';
import { PortfolioView } from './components/modules/PortfolioView';
import { CategoriesView } from './components/modules/CategoriesView';
import { ServicesView } from './components/modules/ServicesView';
import { PackagesView } from './components/modules/PackagesView';
import { EnquiriesView } from './components/modules/EnquiriesView';
import { TestimonialsView } from './components/modules/TestimonialsView';
import { FaqsView } from './components/modules/FaqsView';
import { ProcessStepsView } from './components/modules/ProcessStepsView';
import { MediaLibraryView } from './components/modules/MediaLibraryView';
import { WebsiteContentView } from './components/modules/WebsiteContentView';
import { SettingsView } from './components/modules/SettingsView';
import { OfflineIndicator } from './components/ui/OfflineIndicator';
import type { AdminSection } from './types/database';

function AdminGate() {
  const { isConfigured, loading, session, admin, authMode } = useAuth();
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');

  if (!isConfigured) {
    return <SupabaseSetupScreen />;
  }

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#F7F4ED] flex flex-col items-center justify-center gap-3 p-6">
        <div className="w-12 h-12 rounded-2xl bg-[#162C22] text-[#C9A962] flex items-center justify-center animate-pulse">
          <Clapperboard className="w-6 h-6" />
        </div>
        <p className="text-sm font-medium text-[#5E5B52]">Verifying studio administrator session...</p>
      </div>
    );
  }

  // Protected route gate: requires BOTH active Supabase session AND active admin row,
  // and keeps user in recovery view if resetting password.
  if (!session || !admin || authMode === 'reset-password') {
    return <AuthPortal />;
  }

  return (
    <AdminLayout activeSection={activeSection} onNavigate={setActiveSection}>
      {activeSection === 'dashboard' && <DashboardView onNavigate={setActiveSection} />}
      {activeSection === 'portfolio' && <PortfolioView />}
      {activeSection === 'categories' && <CategoriesView />}
      {activeSection === 'services' && <ServicesView />}
      {activeSection === 'packages' && <PackagesView />}
      {activeSection === 'enquiries' && <EnquiriesView />}
      {activeSection === 'testimonials' && <TestimonialsView />}
      {activeSection === 'faqs' && <FaqsView />}
      {activeSection === 'process' && <ProcessStepsView />}
      {activeSection === 'media' && <MediaLibraryView />}
      {activeSection === 'content' && <WebsiteContentView />}
      {activeSection === 'settings' && <SettingsView />}
    </AdminLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AdminGate />
        <OfflineIndicator />
      </AuthProvider>
    </ToastProvider>
  );
}
