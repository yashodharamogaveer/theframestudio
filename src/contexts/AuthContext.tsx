import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  logAdminActivity,
  setRememberSessionPreference,
  supabase,
} from '../lib/supabase';
import type { AdminProfile, AdminRecord } from '../types/database';

export type AuthScreenMode = 'login' | 'forgot-password' | 'reset-password';

export interface PendingProvisioningState {
  userId: string;
  email: string;
  canSelfClaim: boolean;
  reason: 'empty_admins' | 'missing_bootstrap_rpc' | 'missing_schema' | 'missing_grants';
  errorDetail?: string;
}

interface AuthContextValue {
  isConfigured: boolean;
  loading: boolean;
  session: Session | null;
  admin: AdminRecord | null;
  profile: AdminProfile | null;
  authMode: AuthScreenMode;
  setAuthMode: (mode: AuthScreenMode) => void;
  authError: string | null;
  clearAuthError: () => void;
  lockoutUntil: number | null;
  pendingProvisioning: PendingProvisioningState | null;
  claimInitialSuperAdmin: (fullName: string) => Promise<{ ok: boolean; error?: string }>;
  retryAdminVerification: () => Promise<boolean>;
  cancelPendingProvisioning: () => Promise<void>;
  signIn: (email: string, password: string, rememberSession: boolean) => Promise<boolean>;
  signOut: (reason?: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  completePasswordReset: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  refreshAdminData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const THROTTLE_STORAGE_KEY = 'framestudio_login_throttle';

interface ThrottleState {
  failures: number;
  lockedUntil: number | null;
}

function readThrottleState(): ThrottleState {
  try {
    const raw = window.sessionStorage.getItem(THROTTLE_STORAGE_KEY);
    if (!raw) return { failures: 0, lockedUntil: null };
    const parsed = JSON.parse(raw) as ThrottleState;
    if (parsed.lockedUntil && parsed.lockedUntil < Date.now()) {
      return { failures: parsed.failures || 0, lockedUntil: null };
    }
    return parsed;
  } catch {
    return { failures: 0, lockedUntil: null };
  }
}

function writeThrottleState(state: ThrottleState): void {
  try {
    window.sessionStorage.setItem(THROTTLE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [admin, setAdmin] = useState<AdminRecord | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingProvisioning, setPendingProvisioning] = useState<PendingProvisioningState | null>(null);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(() => readThrottleState().lockedUntil);

  const initialMode: AuthScreenMode = (() => {
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path.includes('reset-password') || hash.includes('type=recovery')) {
      return 'reset-password';
    }
    if (path.includes('forgot-password')) {
      return 'forgot-password';
    }
    return 'login';
  })();

  const [authMode, setAuthMode] = useState<AuthScreenMode>(initialMode);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const verifyAdminRecord = useCallback(async (activeSession: Session | null, recordLogin = false) => {
    if (!supabase || !activeSession?.user) {
      setAdmin(null);
      setProfile(null);
      setPendingProvisioning(null);
      return false;
    }

    const { data: adminRow, error: adminErr } = await supabase
      .from('admins')
      .select('*')
      .eq('user_id', activeSession.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (adminErr) {
      const msg = adminErr.message || '';
      const missingTable = msg.includes('does not exist') || msg.includes('schema cache');
      const permissionDenied = msg.toLowerCase().includes('permission denied') || adminErr.code === '42501';
      if (missingTable || permissionDenied) {
        setAdmin(null);
        setProfile(null);
        setPendingProvisioning({
          userId: activeSession.user.id,
          email: activeSession.user.email || '',
          canSelfClaim: false,
          reason: permissionDenied ? 'missing_grants' : 'missing_schema',
          errorDetail: msg,
        });
        return false;
      }
      await supabase.auth.signOut();
      setSession(null);
      setAdmin(null);
      setProfile(null);
      setPendingProvisioning(null);
      setAuthError(`Administrator verification failed: ${msg}`);
      return false;
    }

    if (!adminRow) {
      const { data: hasAny, error: hasAnyErr } = await supabase.rpc('has_any_admin');

      if (!hasAnyErr && hasAny === false) {
        setAdmin(null);
        setProfile(null);
        setPendingProvisioning({
          userId: activeSession.user.id,
          email: activeSession.user.email || '',
          canSelfClaim: true,
          reason: 'empty_admins',
        });
        return false;
      }

      if (hasAnyErr) {
        setAdmin(null);
        setProfile(null);
        setPendingProvisioning({
          userId: activeSession.user.id,
          email: activeSession.user.email || '',
          canSelfClaim: false,
          reason: 'missing_bootstrap_rpc',
          errorDetail: hasAnyErr.message,
        });
        return false;
      }

      await supabase.auth.signOut();
      setSession(null);
      setAdmin(null);
      setProfile(null);
      setPendingProvisioning(null);
      setAuthError('Access denied. This account is not registered as an active FrameStudio administrator.');
      return false;
    }

    setPendingProvisioning(null);
    setAdmin(adminRow as AdminRecord);

    if (recordLogin) {
      void supabase.rpc('record_admin_login');
    }

    const { data: profileRow } = await supabase
      .from('admin_profiles')
      .select('*')
      .eq('admin_id', adminRow.id)
      .maybeSingle();

    if (profileRow) {
      setProfile(profileRow as AdminProfile);
    } else {
      const fallbackName = activeSession.user.email?.split('@')[0] || 'Studio Admin';
      const { data: createdProfile } = await supabase
        .from('admin_profiles')
        .insert({
          admin_id: adminRow.id,
          full_name: fallbackName,
          job_title: adminRow.role === 'super_admin' ? 'Executive Producer' : 'Studio Administrator',
        })
        .select()
        .maybeSingle();
      setProfile((createdProfile as AdminProfile) ?? null);
    }

    return true;
  }, []);

  const claimInitialSuperAdmin = useCallback(
    async (fullName: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
      const { data: sessData } = await supabase.auth.getSession();
      if (!sessData.session) {
        return { ok: false, error: 'Session expired. Please sign in again.' };
      }

      const { error } = await supabase.rpc('claim_initial_super_admin', {
        p_full_name: fullName.trim() || 'Executive Producer',
      });
      if (error) {
        return { ok: false, error: error.message };
      }

      const verified = await verifyAdminRecord(sessData.session, false);
      if (!verified) {
        return { ok: false, error: 'Administrator record was created, but verification failed.' };
      }
      return { ok: true };
    },
    [verifyAdminRecord]
  );

  const retryAdminVerification = useCallback(async (): Promise<boolean> => {
    if (!supabase) return false;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return false;
    setSession(data.session);
    return verifyAdminRecord(data.session, true);
  }, [verifyAdminRecord]);

  const cancelPendingProvisioning = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setAdmin(null);
    setProfile(null);
    setPendingProvisioning(null);
    setAuthError(null);
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      await verifyAdminRecord(data.session, false);
    }
  }, [verifyAdminRecord]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const bootstrap = async () => {
      try {
        // Handle PKCE recovery code in URL if present
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        if (code) {
          await client.auth.exchangeCodeForSession(code);
          window.history.replaceState({}, document.title, window.location.pathname);
        }

        const { data, error } = await client.auth.getSession();
        if (!mounted) return;
        if (error) {
          setSession(null);
          setAuthError('Your previous session has expired. Please sign in again.');
        } else if (data.session) {
          setSession(data.session);
          await verifyAdminRecord(data.session, false);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    void bootstrap();

    const { data: listener } = client.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setSession(nextSession);
        setAuthMode('reset-password');
        setLoading(false);
        return;
      }

      if (event === 'SIGNED_OUT') {
        setSession(null);
        setAdmin(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED' || event === 'SIGNED_IN') {
        setSession(nextSession);
        if (nextSession) {
          await verifyAdminRecord(nextSession, false);
        }
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [verifyAdminRecord]);

  // Clear expired lockout automatically
  useEffect(() => {
    if (!lockoutUntil) return;
    const remaining = lockoutUntil - Date.now();
    if (remaining <= 0) {
      setLockoutUntil(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setLockoutUntil(null);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [lockoutUntil]);

  const signIn = useCallback(
    async (email: string, password: string, rememberSession: boolean): Promise<boolean> => {
      if (!supabase) return false;

      const throttle = readThrottleState();
      if (throttle.lockedUntil && throttle.lockedUntil > Date.now()) {
        const secs = Math.ceil((throttle.lockedUntil - Date.now()) / 1000);
        setLockoutUntil(throttle.lockedUntil);
        setAuthError(`Too many sign-in attempts. Wait ${secs} seconds before trying again.`);
        return false;
      }

      setAuthError(null);
      setRememberSessionPreference(rememberSession);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error || !data.session) {
        const nextFailures = (throttle.failures || 0) + 1;
        let nextLockUntil: number | null = null;
        if (nextFailures >= 5) {
          const delayMs = Math.min(120_000, 15_000 * Math.pow(2, nextFailures - 5));
          nextLockUntil = Date.now() + delayMs;
          setLockoutUntil(nextLockUntil);
        }
        writeThrottleState({ failures: nextFailures, lockedUntil: nextLockUntil });
        setAuthError(error?.message || 'Invalid email or password.');
        return false;
      }

      const verified = await verifyAdminRecord(data.session, true);
      if (!verified) return false;

      writeThrottleState({ failures: 0, lockedUntil: null });
      setLockoutUntil(null);
      setSession(data.session);
      setAuthMode('login');
      return true;
    },
    [verifyAdminRecord]
  );

  const signOut = useCallback(async (reason?: string) => {
    if (!supabase) return;
    await logAdminActivity('logout', 'auth_session', null, reason || 'Administrator signed out');
    await supabase.auth.signOut();
    setSession(null);
    setAdmin(null);
    setProfile(null);
    if (reason) {
      setAuthError(reason);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const completePasswordReset = useCallback(
    async (newPassword: string) => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
      const { data, error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { ok: false, error: error.message };
      }
      if (data.user) {
        const { data: sessData } = await supabase.auth.getSession();
        if (sessData.session) {
          setSession(sessData.session);
          await verifyAdminRecord(sessData.session, false);
          await logAdminActivity('password_reset', 'auth_session', null, 'Administrator completed password reset');
        }
      }
      window.history.replaceState({}, document.title, '/admin');
      setAuthMode('login');
      return { ok: true };
    },
    [verifyAdminRecord]
  );

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        loading,
        session,
        admin,
        profile,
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
        signOut,
        requestPasswordReset,
        completePasswordReset,
        refreshAdminData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
