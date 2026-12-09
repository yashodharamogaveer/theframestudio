import { useEffect, useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Clapperboard,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { isValidEmail, validateStrongPassword } from '../../lib/validators';
import { Button } from '../ui/Button';
import { Input } from '../ui/FormFields';
import { PWAInstallButton } from '../ui/PWAInstallButton';

export function AuthPortal() {
  const {
    authMode,
    setAuthMode,
    authError,
    clearAuthError,
    lockoutUntil,
    pendingProvisioning,
    claimInitialSuperAdmin,
    retryAdminVerification,
    cancelPendingProvisioning,
    signIn,
    requestPasswordReset,
    completePasswordReset,
    session,
  } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminFullName, setAdminFullName] = useState('Executive Producer');
  const [copiedSql, setCopiedSql] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetCompleted, setResetCompleted] = useState(false);
  const [countdownSec, setCountdownSec] = useState(0);

  useEffect(() => {
    if (!lockoutUntil) {
      setCountdownSec(0);
      return;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setCountdownSec(rem);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    if (!isValidEmail(email)) {
      setLocalError('Enter a valid administrator email address.');
      return;
    }
    if (!password) {
      setLocalError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await signIn(email, password, rememberSession);
      if (ok) {
        showToast('Signed in to FrameStudio Console', { variant: 'success' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!isValidEmail(email)) {
      setLocalError('Enter your registered administrator email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      if (!res.ok) {
        setLocalError(res.error || 'Could not send recovery email.');
        return;
      }
      setResetEmailSent(true);
      showToast('Recovery instructions sent', {
        description: 'Check your inbox for the secure password reset link.',
        variant: 'success',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const strength = validateStrongPassword(password);
    if (!strength.valid) {
      setLocalError(strength.error || 'Choose a stronger password.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await completePasswordReset(password);
      if (!res.ok) {
        setLocalError(res.error || 'Failed to update password.');
        return;
      }
      setResetCompleted(true);
      setPassword('');
      setConfirmPassword('');
      showToast('Password updated', {
        description: 'Your administrator credentials have been updated.',
        variant: 'success',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const combinedError = localError || authError;

  const grantsSql = `GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.admins, public.admin_profiles, public.website_settings,
  public.portfolio_categories, public.portfolio_projects, public.services,
  public.packages, public.enquiries, public.testimonials,
  public.faqs, public.website_content, public.media_assets
TO authenticated;
GRANT SELECT, INSERT ON public.admin_activity_logs TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;`;

  const provisioningSql =
    pendingProvisioning?.reason === 'missing_grants'
      ? grantsSql
      : pendingProvisioning
        ? `DO $$
DECLARE
  v_user_id UUID := '${pendingProvisioning.userId}';
  v_email TEXT := '${pendingProvisioning.email.replace(/'/g, "''")}';
  v_admin_id UUID;
BEGIN
  INSERT INTO public.admins (user_id, email, role, is_active)
  VALUES (v_user_id, lower(trim(v_email)), 'super_admin', true)
  ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', is_active = true
  RETURNING id INTO v_admin_id;

  INSERT INTO public.admin_profiles (admin_id, full_name, job_title)
  VALUES (v_admin_id, 'Executive Producer', 'Studio Director')
  ON CONFLICT (admin_id) DO NOTHING;
END $$;`
        : '';

  const handleClaimInitialAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      const res = await claimInitialSuperAdmin(adminFullName);
      if (!res.ok) {
        setLocalError(res.error || 'Could not activate administrator account.');
        return;
      }
      showToast('Super Admin account activated', { variant: 'success' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryVerification = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      const ok = await retryAdminVerification();
      if (ok) {
        showToast('Administrator verified', { variant: 'success' });
      } else {
        setLocalError('Verification still pending. Confirm the SQL ran cleanly in Supabase SQL Editor.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(provisioningSql);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="min-h-[100dvh] grid grid-cols-1 lg:grid-cols-12 bg-[#F7F4ED]">
      {/* Editorial Cinema Backdrop Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#162C22]">
        <img
          src="/src/assets/images/login_cinema_backdrop_1796739484972.jpg"
          alt="FrameStudio production stage with cinema camera on dolly track"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0F1F18] via-[#162C22]/60 to-[#0F1F18]/40"
        />
        <div className="relative z-10 flex flex-col justify-between p-12 text-[#F7F4ED] w-full">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#B8974F] text-[#0F1F18] flex items-center justify-center">
              <Clapperboard className="w-5 h-5" />
            </div>
            <span className="font-editorial text-2xl font-semibold tracking-tight">FrameStudio</span>
          </div>

          <div className="max-w-lg space-y-4">
            <p className="text-xs font-medium tracking-widest uppercase text-[#C9A962]">
              Private Administration Console
            </p>
            <h1 className="font-editorial text-4xl xl:text-5xl font-semibold leading-[1.1] text-[#FCFBF8]">
              Production Operations & Studio Archive
            </h1>
            <p className="text-sm text-[#E4DED1]/90 leading-relaxed max-w-md">
              Manage showreels, client briefs, production packages, and verified media assets inside a role-restricted workspace.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#E4DED1]/75 border-t border-[#FCFBF8]/15 pt-6">
            <span>Row-Level Security Enforced</span>
            <span aria-hidden="true">·</span>
            <span>Invite-Only Access</span>
          </div>
        </div>
      </div>

      {/* Authentication Form Column */}
      <div className="lg:col-span-6 flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-14 xl:px-20">
        <div className="w-full max-w-md mx-auto space-y-6">
          {/* Mobile Brand Header + Install Action */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 lg:hidden">
              <div className="w-10 h-10 rounded-xl bg-[#162C22] text-[#C9A962] flex items-center justify-center shrink-0">
                <Clapperboard className="w-5 h-5" />
              </div>
              <div>
                <span className="font-editorial text-2xl font-semibold text-[#16221B] block leading-none">
                  FrameStudio
                </span>
                <span className="text-xs text-[#5E5B52]">Administration Console</span>
              </div>
            </div>
            <div className="ml-auto">
              <PWAInstallButton variant="auth" />
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-[#E4DED1] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            {pendingProvisioning ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <h2 className="font-editorial text-3xl font-semibold text-[#16221B]">
                    {pendingProvisioning.canSelfClaim
                      ? 'Initialize First Super Admin'
                      : pendingProvisioning.reason === 'missing_grants'
                        ? 'Grant Database Privileges'
                        : 'Complete Admin Provisioning'}
                  </h2>
                  <p className="text-sm text-[#5E5B52] leading-relaxed">
                    Signed in as <span className="font-semibold text-[#16221B]">{pendingProvisioning.email}</span>.{' '}
                    {pendingProvisioning.canSelfClaim
                      ? 'No administrators exist in public.admins yet. Claim the initial super_admin seat below (this one-time setup locks permanently once claimed).'
                      : pendingProvisioning.reason === 'missing_grants'
                        ? 'PostgreSQL requires authenticated table GRANTs alongside RLS (migration 0006). Copy and run the SQL below in Supabase SQL Editor, then click Verify.'
                        : pendingProvisioning.reason === 'missing_schema'
                          ? 'Database tables have not been created yet. Run migrations 0001 through 0006 in your Supabase SQL Editor.'
                          : 'Your Supabase Auth user exists, but has not been added to public.admins yet. Run the pre-filled SQL below in Supabase SQL Editor, then click Verify.'}
                  </p>
                </div>

                {localError && (
                  <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
                    {localError}
                  </div>
                )}

                {pendingProvisioning.canSelfClaim ? (
                  <form onSubmit={handleClaimInitialAdmin} className="space-y-4">
                    <Input
                      id="claim-full-name"
                      label="Administrator Full Name"
                      value={adminFullName}
                      onChange={(e) => setAdminFullName(e.target.value)}
                      required
                    />
                    <Button type="submit" loading={submitting} className="w-full" size="lg" icon={<ShieldCheck className="w-4 h-4" />}>
                      Activate Super Admin Account
                    </Button>
                  </form>
                ) : (
                  <div className="space-y-3">
                    {(pendingProvisioning.reason === 'missing_bootstrap_rpc' ||
                      pendingProvisioning.reason === 'missing_grants') && (
                      <div className="rounded-xl bg-[#162C22] text-[#F7F4ED] p-3.5 font-mono text-[11px] overflow-x-auto space-y-3">
                        <pre className="leading-relaxed">{provisioningSql}</pre>
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="gold"
                            size="sm"
                            onClick={() => void handleCopySql()}
                            icon={copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          >
                            {copiedSql ? 'Copied SQL' : 'Copy SQL for Supabase'}
                          </Button>
                        </div>
                      </div>
                    )}
                    <Button
                      type="button"
                      loading={submitting}
                      onClick={() => void handleRetryVerification()}
                      className="w-full"
                      size="lg"
                      icon={<RefreshCw className="w-4 h-4" />}
                    >
                      Verify & Enter Console
                    </Button>
                  </div>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => void cancelPendingProvisioning()}
                >
                  Sign Out & Use Different Account
                </Button>
              </div>
            ) : (
              <>
                {authMode === 'login' && (
              <>
                <div className="space-y-1.5">
                  <h2 className="font-editorial text-3xl font-semibold text-[#16221B]">
                    Administrator Sign In
                  </h2>
                  <p className="text-sm text-[#5E5B52]">
                    Authorized personnel only. Public registration is disabled.
                  </p>
                </div>

                {combinedError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B] leading-relaxed"
                  >
                    {combinedError}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                  <Input
                    id="login-email"
                    label="Administrator Email"
                    type="email"
                    autoComplete="email"
                    placeholder="producer@framestudio.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="login-password" className="text-xs font-semibold text-[#16221B] tracking-wide">
                        Password <span className="text-[#9E2A2B]">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setLocalError(null);
                          clearAuthError();
                          setResetEmailSent(false);
                          setAuthMode('forgot-password');
                        }}
                        className="text-xs font-medium text-[#162C22] hover:text-[#9E7E38] underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 rounded-xl bg-[#FCFBF8] border border-[#D8D0C0] hover:border-[#B8974F] focus:border-[#162C22] text-sm text-[#16221B] placeholder:text-[#8C8577]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5E5B52] hover:text-[#16221B] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 min-h-[40px] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberSession}
                      onChange={(e) => setRememberSession(e.target.checked)}
                      className="w-4 h-4 rounded border-[#D8D0C0] accent-[#162C22]"
                    />
                    <span className="text-xs font-medium text-[#3F3D36]">
                      Remember session on this device
                    </span>
                  </label>

                  <Button
                    type="submit"
                    loading={submitting}
                    disabled={countdownSec > 0}
                    className="w-full"
                    size="lg"
                    icon={<Lock className="w-4 h-4" />}
                  >
                    {countdownSec > 0
                      ? `Retry available in ${countdownSec}s`
                      : 'Sign In to Console'}
                  </Button>
                </form>
              </>
            )}

            {authMode === 'forgot-password' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setAuthMode('login');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E5B52] hover:text-[#16221B] cursor-pointer min-h-[36px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Sign In</span>
                </button>

                <div className="space-y-1.5">
                  <h2 className="font-editorial text-3xl font-semibold text-[#16221B]">
                    Recover Access
                  </h2>
                  <p className="text-sm text-[#5E5B52]">
                    Enter your registered administrator email to receive a verified recovery link.
                  </p>
                </div>

                {localError && (
                  <div role="alert" className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
                    {localError}
                  </div>
                )}

                {resetEmailSent ? (
                  <div className="p-4 rounded-xl bg-[#EBF0E8] border border-[#C6D4BF] space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#162C22]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Recovery Email Dispatched</span>
                    </div>
                    <p className="text-xs text-[#3F3D36] leading-relaxed">
                      If <span className="font-semibold">{email}</span> is a registered administrator, a password recovery link has been sent. Open the link from your inbox to set a new password.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} className="space-y-4" noValidate>
                    <Input
                      id="forgot-email"
                      label="Registered Email"
                      type="email"
                      autoComplete="email"
                      placeholder="producer@framestudio.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <Button type="submit" loading={submitting} className="w-full" size="lg" icon={<Mail className="w-4 h-4" />}>
                      Send Recovery Link
                    </Button>
                  </form>
                )}
              </>
            )}

            {authMode === 'reset-password' && (
              <>
                <div className="space-y-1.5">
                  <h2 className="font-editorial text-3xl font-semibold text-[#16221B]">
                    Set New Password
                  </h2>
                  <p className="text-sm text-[#5E5B52]">
                    Choose a strong password (10+ characters, uppercase, lowercase, and digit).
                  </p>
                </div>

                {!session && !resetCompleted && (
                  <div role="alert" className="p-3.5 rounded-xl bg-[#F6EFE0] border border-[#E4D3AC] text-xs text-[#5C4738] leading-relaxed">
                    Verifying your recovery link session. If your link expired, request a new recovery email.
                  </div>
                )}

                {localError && (
                  <div role="alert" className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C6C6] text-xs font-medium text-[#9E2A2B]">
                    {localError}
                  </div>
                )}

                <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <label htmlFor="reset-password" className="text-xs font-semibold text-[#16221B]">
                      New Password <span className="text-[#9E2A2B]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="reset-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full min-h-[44px] pl-3.5 pr-12 py-2.5 rounded-xl bg-[#FCFBF8] border border-[#D8D0C0] text-sm text-[#16221B]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label="Toggle password visibility"
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5E5B52]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <Input
                    id="reset-confirm-password"
                    label="Confirm New Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />

                  <Button type="submit" loading={submitting} className="w-full" size="lg" icon={<ShieldCheck className="w-4 h-4" />}>
                    Update Password
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setAuthMode('login')}
                  >
                    Return to Sign In
                  </Button>
                </form>
              </>
            )}
              </>
            )}
          </div>

          <p className="text-center text-xs text-[#5E5B52]">
            Protected by Supabase Auth & PostgreSQL Row-Level Security
          </p>
        </div>
      </div>
    </div>
  );
}
