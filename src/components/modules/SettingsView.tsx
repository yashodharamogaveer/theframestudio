import { useEffect, useState, type FormEvent } from 'react';
import {
  User,
  ShieldCheck,
  Building2,
  Phone,
  Share2,
  Globe,
  Sliders,
  Download,
  Save,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity, supabase } from '../../lib/supabase';
import {
  formatDateTime,
  isValidEmail,
  validateOptionalUrl,
  validateStrongPassword,
} from '../../lib/validators';
import type { WebsiteSettings } from '../../types/database';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input, Select, Textarea, ToggleSwitch } from '../ui/FormFields';
import { ImageUploadField } from '../ui/MediaUploaders';

type SettingsTab = 'profile' | 'security' | 'general' | 'contact' | 'social' | 'seo' | 'preferences';

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof User }> = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'general', label: 'General', icon: Building2 },
  { id: 'contact', label: 'Contact', icon: Phone },
  { id: 'social', label: 'Social Media', icon: Share2 },
  { id: 'seo', label: 'SEO', icon: Globe },
  { id: 'preferences', label: 'Preferences & Backup', icon: Sliders },
];

export function SettingsView() {
  const { admin, profile, session, refreshAdminData, signOut } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile form
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [jobTitle, setJobTitle] = useState(profile?.job_title || 'Studio Producer');
  const [adminPhone, setAdminPhone] = useState(profile?.phone || '');
  const [avatarPath, setAvatarPath] = useState(profile?.avatar_path || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [newEmail, setNewEmail] = useState(admin?.email || '');

  // Security form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Backup state
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setJobTitle(profile?.job_title || 'Studio Producer');
    setAdminPhone(profile?.phone || '');
    setAvatarPath(profile?.avatar_path || '');
    setAvatarUrl(profile?.avatar_url || '');
    setNewEmail(admin?.email || '');
  }, [profile, admin]);

  useEffect(() => {
    const loadSettings = async () => {
      if (!supabase) return;
      setLoadingSettings(true);
      try {
        const { data } = await supabase
          .from('website_settings')
          .select('*')
          .eq('singleton_key', 'primary')
          .maybeSingle();
        if (data) {
          const loaded = data as WebsiteSettings;
          const isLegacyLogo = (v: string | null | undefined) =>
            Boolean(v && /chatgpt-image-may-16/i.test(v));
          setSettings({
            ...loaded,
            logo_path: isLegacyLogo(loaded.logo_path) ? null : loaded.logo_path,
            logo_url: isLegacyLogo(loaded.logo_url) ? null : loaded.logo_url,
            favicon_path: isLegacyLogo(loaded.favicon_path) ? null : loaded.favicon_path,
            favicon_url: isLegacyLogo(loaded.favicon_url) ? null : loaded.favicon_url,
          });
        }
      } finally {
        setLoadingSettings(false);
      }
    };
    void loadSettings();
  }, []);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !admin) return;
    if (!fullName.trim()) {
      showToast('Full name is required', { variant: 'error' });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('admin_profiles')
        .upsert(
          {
            admin_id: admin.id,
            full_name: fullName.trim(),
            job_title: jobTitle.trim() || 'Studio Administrator',
            phone: adminPhone.trim() || null,
            avatar_path: avatarPath || null,
            avatar_url: avatarUrl || null,
          },
          { onConflict: 'admin_id' }
        );
      if (error) throw new Error(error.message);

      let emailVerificationMsg = '';
      if (newEmail.trim().toLowerCase() !== admin.email.toLowerCase()) {
        if (!isValidEmail(newEmail)) throw new Error('Enter a valid email address.');
        const { error: emailErr } = await supabase.auth.updateUser({
          email: newEmail.trim().toLowerCase(),
        });
        if (emailErr) throw new Error(emailErr.message);
        emailVerificationMsg = 'Verification email sent to your new address.';
      }

      await logAdminActivity('update', 'admin_profiles', admin.id, 'Updated administrator profile');
      await refreshAdminData();
      showToast('Profile saved', { description: emailVerificationMsg || undefined, variant: 'success' });
    } catch (err) {
      showToast('Profile update failed', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !admin) return;
    if (!currentPassword) {
      showToast('Enter your current password', { variant: 'error' });
      return;
    }
    const strength = validateStrongPassword(newPassword);
    if (!strength.valid) {
      showToast('Weak password', { description: strength.error, variant: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match', { variant: 'error' });
      return;
    }

    setSaving(true);
    try {
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: admin.email,
        password: currentPassword,
      });
      if (verifyErr) throw new Error('Current password verification failed.');

      const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
      if (updateErr) throw new Error(updateErr.message);

      await logAdminActivity('password_change', 'auth_session', admin.id, 'Administrator changed password');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully', { variant: 'success' });
    } catch (err) {
      showToast('Password change failed', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !settings) return;

    const urlChecks = [
      validateOptionalUrl(settings.google_maps_url || ''),
      validateOptionalUrl(settings.instagram_url || ''),
      validateOptionalUrl(settings.youtube_url || ''),
      validateOptionalUrl(settings.facebook_url || ''),
    ];
    const invalid = urlChecks.find((c) => !c.valid);
    if (invalid) {
      showToast('Invalid URL', { description: invalid.error, variant: 'error' });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('website_settings')
        .update({
          agency_name: settings.agency_name.trim() || 'FrameStudio',
          tagline: settings.tagline,
          description: settings.description,
          logo_path: settings.logo_path,
          logo_url: settings.logo_url,
          favicon_path: settings.favicon_path,
          favicon_url: settings.favicon_url,
          contact_phone: settings.contact_phone,
          contact_email: settings.contact_email,
          whatsapp_number: settings.whatsapp_number,
          call_number: settings.call_number || '',
          call_display: settings.call_display || '',
          whatsapp_prefill_message: settings.whatsapp_prefill_message || 'Hi The Frame Studio! I would like to book a shoot.',
          copyright_note: settings.copyright_note || 'Prices and details to be confirmed by the studio.',
          hero_media_type: settings.hero_media_type === 'video' ? 'video' : 'image',
          hero_media_path: settings.hero_media_path || null,
          hero_media_url: settings.hero_media_url || null,
          voiceover_addon_price: Math.max(0, Number(settings.voiceover_addon_price ?? 500) || 0),
          address: settings.address,
          google_maps_url: urlChecks[0].normalized,
          instagram_url: urlChecks[1].normalized,
          youtube_url: urlChecks[2].normalized,
          facebook_url: urlChecks[3].normalized,
          seo_meta_title: settings.seo_meta_title,
          seo_meta_description: settings.seo_meta_description,
          seo_og_image_path: settings.seo_og_image_path,
          seo_og_image_url: settings.seo_og_image_url,
          maintenance_mode: settings.maintenance_mode,
          maintenance_message: settings.maintenance_message,
          appearance_config: settings.appearance_config,
          notification_settings: settings.notification_settings,
          updated_by: admin?.id || null,
        })
        .eq('singleton_key', 'primary');

      if (error) throw new Error(error.message);
      await logAdminActivity('update', 'website_settings', settings.id, `Updated ${activeTab} studio settings`);
      showToast('Studio settings saved', { variant: 'success' });
    } catch (err) {
      showToast('Failed to save settings', { description: err instanceof Error ? err.message : '', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = async () => {
    if (!supabase) return;
    setExporting(true);
    try {
      const [projects, categories, services, packages, enquiries, testimonials, faqs, processSteps, content, siteSettings] =
        await Promise.all([
          supabase.from('portfolio_projects').select('*'),
          supabase.from('portfolio_categories').select('*'),
          supabase.from('services').select('*'),
          supabase.from('packages').select('*'),
          supabase.from('enquiries').select('*'),
          supabase.from('testimonials').select('*'),
          supabase.from('faqs').select('*'),
          supabase.from('process_steps').select('*'),
          supabase.from('website_content').select('*'),
          supabase.from('website_settings').select('*'),
        ]);

      const backup = {
        exported_at: new Date().toISOString(),
        exported_by: admin?.email,
        tables: {
          website_settings: siteSettings.data ?? [],
          website_content: content.data ?? [],
          portfolio_categories: categories.data ?? [],
          portfolio_projects: projects.data ?? [],
          services: services.data ?? [],
          packages: packages.data ?? [],
          enquiries: enquiries.data ?? [],
          testimonials: testimonials.data ?? [],
          faqs: faqs.data ?? [],
          process_steps: processSteps.data ?? [],
        },
      };

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `framestudio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      await logAdminActivity('backup_export', 'system', null, 'Exported full JSON studio database backup');
      showToast('Database backup exported', { variant: 'success' });
    } finally {
      setExporting(false);
    }
  };

  const updateSettingsField = <K extends keyof WebsiteSettings>(key: K, value: WebsiteSettings[K]) => {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B]">
          Settings & Administrator Profile
        </h2>
        <p className="text-sm text-[#5E5B52] mt-1">
          Manage credentials, agency metadata, SEO defaults, and JSON backups.
        </p>
      </div>

      {/* Responsive Tab Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#162C22] text-[#FCFBF8]'
                  : 'bg-[#FCFBF8] border border-[#E4DED1] text-[#5E5B52] hover:text-[#16221B]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'profile' && (
        <Card>
          <form onSubmit={handleSaveProfile} className="space-y-5 max-w-2xl">
            <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
              Administrator Profile
            </h3>

            <ImageUploadField
              label="Profile Photo"
              bucket="admin-avatars"
              folder="avatars"
              currentPath={avatarPath}
              currentUrl={avatarUrl}
              onUploaded={({ storagePath, signedUrl }) => {
                setAvatarPath(storagePath);
                setAvatarUrl(signedUrl || '');
              }}
              onClear={() => {
                setAvatarPath('');
                setAvatarUrl('');
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="prof-name"
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                id="prof-title"
                label="Studio Title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="prof-email"
                label="Account Email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                hint="Changing email triggers a Supabase confirmation link."
              />
              <Input
                id="prof-phone"
                label="Direct Phone"
                value={adminPhone}
                onChange={(e) => setAdminPhone(e.target.value)}
              />
            </div>

            <Button type="submit" loading={saving} icon={<Save className="w-4 h-4" />}>
              Save Profile
            </Button>
          </form>
        </Card>
      )}

      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
                Change Password
              </h3>
              <Input
                id="sec-cur-pw"
                label="Current Password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                id="sec-new-pw"
                label="New Password"
                type="password"
                autoComplete="new-password"
                hint="Minimum 10 characters with uppercase, lowercase, and a number."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Input
                id="sec-conf-pw"
                label="Confirm New Password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <Button type="submit" loading={saving} icon={<ShieldCheck className="w-4 h-4" />}>
                Update Password
              </Button>
            </form>
          </Card>

          <Card className="space-y-4">
            <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
              Session & Access Role
            </h3>
            <div className="space-y-2.5 text-xs bg-[#F7F4ED] border border-[#E4DED1] rounded-xl p-4">
              <div className="flex justify-between gap-2">
                <span className="text-[#5E5B52]">Role</span>
                <span className="font-semibold text-[#16221B] capitalize">
                  {admin?.role.replace('_', ' ')}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5E5B52]">Last Login</span>
                <span className="font-mono tabular-nums text-[#16221B]">
                  {formatDateTime(admin?.last_login_at)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5E5B52]">Token Expiry</span>
                <span className="font-mono tabular-nums text-[#16221B]">
                  {session?.expires_at ? formatDateTime(new Date(session.expires_at * 1000).toISOString()) : '—'}
                </span>
              </div>
            </div>
            <Button variant="danger" onClick={() => void signOut()} icon={<LogOut className="w-4 h-4" />}>
              Sign Out of Console
            </Button>
          </Card>
        </div>
      )}

      {activeTab !== 'profile' && activeTab !== 'security' && (
        <Card>
          {loadingSettings || !settings ? (
            <p className="text-sm text-[#5E5B52] py-8 text-center">Loading studio configuration...</p>
          ) : (
            <form onSubmit={handleSaveSettings} className="space-y-5 max-w-2xl">
              {activeTab === 'general' && (
                <>
                  <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">General Studio Info</h3>
                  <Input
                    id="gen-name"
                    label="Agency Name"
                    value={settings.agency_name}
                    onChange={(e) => updateSettingsField('agency_name', e.target.value)}
                    required
                  />
                  <Input
                    id="gen-tagline"
                    label="Tagline"
                    value={settings.tagline || ''}
                    onChange={(e) => updateSettingsField('tagline', e.target.value)}
                  />
                  <Textarea
                    id="gen-desc"
                    label="Studio Description"
                    value={settings.description || ''}
                    onChange={(e) => updateSettingsField('description', e.target.value)}
                    rows={3}
                  />
                  <ImageUploadField
                    label="Agency Logo (Optional Override)"
                    bucket="website-media"
                    folder="branding"
                    allowIconOrSvg
                    currentPath={settings.logo_path}
                    currentUrl={settings.logo_url}
                    onUploaded={({ storagePath, signedUrl }) =>
                      setSettings((s) => (s ? { ...s, logo_path: storagePath, logo_url: signedUrl } : s))
                    }
                    onClear={() => setSettings((s) => (s ? { ...s, logo_path: null, logo_url: null } : s))}
                    hint="Leave empty to keep the initial FrameStudio header mark, wordmark, and footer tagline."
                  />
                  <ImageUploadField
                    label="Favicon"
                    bucket="website-media"
                    folder="branding"
                    allowIconOrSvg
                    currentPath={settings.favicon_path}
                    currentUrl={settings.favicon_url}
                    onUploaded={({ storagePath, signedUrl }) =>
                      setSettings((s) => (s ? { ...s, favicon_path: storagePath, favicon_url: signedUrl } : s))
                    }
                    onClear={() => setSettings((s) => (s ? { ...s, favicon_path: null, favicon_url: null } : s))}
                  />
                  <ImageUploadField
                    label="Hero Viewfinder Photo (Optional Override)"
                    bucket="website-media"
                    folder="hero"
                    currentPath={settings.hero_media_path}
                    currentUrl={settings.hero_media_url}
                    onUploaded={({ storagePath, signedUrl }) =>
                      setSettings((s) =>
                        s ? { ...s, hero_media_type: 'image', hero_media_path: storagePath, hero_media_url: signedUrl } : s
                      )
                    }
                    onClear={() =>
                      setSettings((s) => (s ? { ...s, hero_media_path: null, hero_media_url: null } : s))
                    }
                    hint="Leave empty to keep the approved studio viewfinder hero photograph."
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="gen-vo-price"
                      label="Quote Estimator Voice-Over Add-On (₹)"
                      type="number"
                      min={0}
                      value={String(settings.voiceover_addon_price ?? 500)}
                      onChange={(e) =>
                        updateSettingsField(
                          'voiceover_addon_price',
                          Math.max(0, Number.parseFloat(e.target.value || '0') || 0)
                        )
                      }
                    />
                    <Input
                      id="gen-copyright"
                      label="Footer Notice / Copyright Line"
                      value={settings.copyright_note || ''}
                      onChange={(e) => updateSettingsField('copyright_note', e.target.value)}
                    />
                  </div>
                </>
              )}

              {activeTab === 'contact' && (
                <>
                  <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">Studio Contact Channels</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="con-call-raw"
                      label="Call Number (Digits w/ Country Code)"
                      placeholder="916360488679"
                      value={settings.call_number || ''}
                      onChange={(e) => updateSettingsField('call_number', e.target.value)}
                    />
                    <Input
                      id="con-call-disp"
                      label="Call Number Display"
                      placeholder="+91 63604 88679"
                      value={settings.call_display || ''}
                      onChange={(e) => updateSettingsField('call_display', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="con-phone"
                      label="Secondary Phone"
                      value={settings.contact_phone || ''}
                      onChange={(e) => updateSettingsField('contact_phone', e.target.value)}
                    />
                    <Input
                      id="con-email"
                      label="Studio Email"
                      type="email"
                      value={settings.contact_email || ''}
                      onChange={(e) => updateSettingsField('contact_email', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="con-whatsapp"
                      label="WhatsApp Number (Digits Only)"
                      placeholder="917349178769"
                      value={settings.whatsapp_number || ''}
                      onChange={(e) => updateSettingsField('whatsapp_number', e.target.value)}
                    />
                    <Input
                      id="con-wa-msg"
                      label="Default WhatsApp Prefill Message"
                      value={settings.whatsapp_prefill_message || ''}
                      onChange={(e) => updateSettingsField('whatsapp_prefill_message', e.target.value)}
                    />
                  </div>
                  <Textarea
                    id="con-address"
                    label="Studio Address"
                    value={settings.address || ''}
                    onChange={(e) => updateSettingsField('address', e.target.value)}
                    rows={2}
                  />
                  <Input
                    id="con-maps"
                    label="Google Maps Link"
                    placeholder="https://maps.google.com/..."
                    value={settings.google_maps_url || ''}
                    onChange={(e) => updateSettingsField('google_maps_url', e.target.value)}
                  />
                </>
              )}

              {activeTab === 'social' && (
                <>
                  <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">Social Channels</h3>
                  <Input
                    id="soc-ig"
                    label="Instagram URL"
                    placeholder="https://instagram.com/framestudio"
                    value={settings.instagram_url || ''}
                    onChange={(e) => updateSettingsField('instagram_url', e.target.value)}
                  />
                  <Input
                    id="soc-yt"
                    label="YouTube Channel URL"
                    placeholder="https://youtube.com/@framestudio"
                    value={settings.youtube_url || ''}
                    onChange={(e) => updateSettingsField('youtube_url', e.target.value)}
                  />
                  <Input
                    id="soc-fb"
                    label="Facebook URL"
                    placeholder="https://facebook.com/framestudio"
                    value={settings.facebook_url || ''}
                    onChange={(e) => updateSettingsField('facebook_url', e.target.value)}
                  />
                </>
              )}

              {activeTab === 'seo' && (
                <>
                  <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">SEO & Sharing Defaults</h3>
                  <Input
                    id="seo-title"
                    label="Meta Title"
                    value={settings.seo_meta_title || ''}
                    onChange={(e) => updateSettingsField('seo_meta_title', e.target.value)}
                  />
                  <Textarea
                    id="seo-desc"
                    label="Meta Description"
                    value={settings.seo_meta_description || ''}
                    onChange={(e) => updateSettingsField('seo_meta_description', e.target.value)}
                    rows={3}
                  />
                  <ImageUploadField
                    label="Social Sharing Image (OG 1200×630)"
                    bucket="website-media"
                    folder="seo"
                    currentPath={settings.seo_og_image_path}
                    currentUrl={settings.seo_og_image_url}
                    onUploaded={({ storagePath, signedUrl }) =>
                      setSettings((s) =>
                        s ? { ...s, seo_og_image_path: storagePath, seo_og_image_url: signedUrl } : s
                      )
                    }
                    onClear={() =>
                      setSettings((s) => (s ? { ...s, seo_og_image_path: null, seo_og_image_url: null } : s))
                    }
                  />
                </>
              )}

              {activeTab === 'preferences' && (
                <>
                  <h3 className="font-editorial text-2xl font-semibold text-[#16221B]">
                    Notifications, Maintenance & Backup
                  </h3>

                  <ToggleSwitch
                    label="Notify on New Client Enquiries"
                    checked={settings.notification_settings?.notify_on_new_enquiry ?? true}
                    onChange={(checked) =>
                      updateSettingsField('notification_settings', {
                        ...settings.notification_settings,
                        notify_on_new_enquiry: checked,
                      })
                    }
                  />

                  <ToggleSwitch
                    label="Maintenance Mode Flag"
                    description="Stored configuration flag for downstream public website integration"
                    checked={settings.maintenance_mode}
                    onChange={(checked) => updateSettingsField('maintenance_mode', checked)}
                  />

                  <Input
                    id="maint-msg"
                    label="Maintenance Notice Message"
                    value={settings.maintenance_message || ''}
                    onChange={(e) => updateSettingsField('maintenance_message', e.target.value)}
                  />

                  <Select
                    id="pref-accent"
                    label="Studio Accent Preference"
                    value={settings.appearance_config?.accent || 'forest'}
                    onChange={(e) =>
                      updateSettingsField('appearance_config', {
                        ...settings.appearance_config,
                        accent: e.target.value as 'forest' | 'olive' | 'gold',
                      })
                    }
                    options={[
                      { value: 'forest', label: 'Deep Forest Green (Default)' },
                      { value: 'olive', label: 'Olive Studio' },
                      { value: 'gold', label: 'Muted Gold' },
                    ]}
                  />

                  <div className="pt-4 border-t border-[#E4DED1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#16221B]">Export Studio Backup</p>
                      <p className="text-xs text-[#5E5B52]">
                        Download all PostgreSQL CMS tables as a structured JSON archive.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => void handleExportBackup()}
                      loading={exporting}
                      icon={<Download className="w-4 h-4" />}
                    >
                      Download JSON Backup
                    </Button>
                  </div>
                </>
              )}

              <Button type="submit" loading={saving} icon={<Save className="w-4 h-4" />}>
                Save Studio Settings
              </Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
