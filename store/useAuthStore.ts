import { create } from 'zustand';
import { getExclusiveStaffMatch, getOAuthRedirectUri, signInWithAppleNative, signOutNativeProviders, startGoogleOAuthFlow } from '@/lib/auth';
import { DEFAULT_BAN_INFO, fetchAuthSecurityBundle, requestPasswordResetHelper, resendConfirmationHelper, translateAuthErrorAr, updatePasswordHelper, verifyEmailOtpHelper, withAuthTimeout } from '@/lib/authHelpers';
import { flushCloudSyncIfNeededAsync, registerCloudSyncUserProvider } from '@/lib/cloudSync';
import { getOrCreateDeviceId } from '@/lib/device';
import { supabase } from '@/lib/supabase';
import type { AuthStoreState } from '@/types/nafsi';

export const useAuthStore = create<AuthStoreState>()((set, get) => ({
  session: null, user: null, profile: null, role: 'user', deviceId: '',
  banInfo: DEFAULT_BAN_INFO, isGuest: true, isInitialized: false,
  isAuthenticating: false, appleAuthorizationCode: null, authError: null, isPasswordRecovery: false,
  clearPasswordRecovery: () => set({ isPasswordRecovery: false }),
  clearAuthError: () => set({ authError: null }),
  continueAsGuest: () => set({ isGuest: true, authError: null }),

  initializeAuth: () => {
    let isCancelled = false;
    let authTimer: ReturnType<typeof setTimeout> | null = null;
    const bootstrap = async () => {
      const deviceId = await withAuthTimeout(getOrCreateDeviceId(), 4000).catch(() => 'local-device');
      if (isCancelled) return;
      set({ deviceId, banInfo: { ...DEFAULT_BAN_INFO, deviceId } });
      try {
        const { data } = await withAuthTimeout(supabase.auth.getSession(), 5000);
        if (isCancelled) return;
        const session = data.session ?? null;
        const user = session?.user ?? null;
        const bundle = await withAuthTimeout(fetchAuthSecurityBundle(user, deviceId), 6000)
          .catch(() => ({ profile: null, role: getExclusiveStaffMatch(user), deviceId, banInfo: { ...DEFAULT_BAN_INFO, deviceId } }));
        if (!isCancelled) set({ session, user, ...bundle, isGuest: !user, isInitialized: true });
      } catch {
        if (!isCancelled) set({ isGuest: true, isInitialized: true });
      }
    };
    void bootstrap();
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      const nextUser = nextSession?.user ?? null;
      set({
        session: nextSession ?? null, user: nextUser, isGuest: !nextUser, isInitialized: true,
        ...(event === 'PASSWORD_RECOVERY' ? { isPasswordRecovery: true } : {}),
      });
      if (authTimer) clearTimeout(authTimer);
      authTimer = setTimeout(() => {
        void fetchAuthSecurityBundle(nextUser, get().deviceId).then((b) => { if (!isCancelled) set(b); }).catch(() => {});
      }, 0);
    });
    return () => { isCancelled = true; if (authTimer) clearTimeout(authTimer); listener.subscription.unsubscribe(); };
  },

  signInWithGoogle: async () => {
    set({ isAuthenticating: true, authError: null });
    try {
      const res = await withAuthTimeout(startGoogleOAuthFlow(), 95_000, 'انتهت مهلة الدخول بجوجل.');
      if (res.redirectedOnWeb) { set({ isAuthenticating: false }); return true; }
      if (res.error) { set({ isAuthenticating: false, authError: translateAuthErrorAr(res.error) }); return false; }
      const nextUser = res.session?.user ?? null;
      const b = await fetchAuthSecurityBundle(nextUser, get().deviceId);
      set({ session: res.session, user: nextUser, ...b, isGuest: !nextUser, isAuthenticating: false });
      return Boolean(nextUser);
    } catch (err) {
      set({ isAuthenticating: false, authError: translateAuthErrorAr(err instanceof Error ? err.message : null) });
      return false;
    }
  },

  signInWithApple: async () => {
    set({ isAuthenticating: true, authError: null });
    try {
      const res = await withAuthTimeout(signInWithAppleNative(), 30_000, 'انتهت مهلة الدخول بحساب Apple.');
      if (res.error) { set({ isAuthenticating: false, authError: translateAuthErrorAr(res.error) }); return false; }
      const nextUser = res.user ?? res.session?.user ?? null;
      const b = await fetchAuthSecurityBundle(nextUser, get().deviceId);
      set({ session: res.session, user: nextUser, ...b, appleAuthorizationCode: res.appleAuthorizationCode ?? null, isGuest: !nextUser, isAuthenticating: false });
      return Boolean(nextUser);
    } catch (err) {
      set({ isAuthenticating: false, authError: translateAuthErrorAr(err instanceof Error ? err.message : null) });
      return false;
    }
  },

  signInWithEmail: async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) { set({ authError: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' }); return false; }
    set({ isAuthenticating: true, authError: null });
    try {
      const { data, error } = await withAuthTimeout(supabase.auth.signInWithPassword({ email: cleanEmail, password }), 15_000);
      if (error) { set({ isAuthenticating: false, authError: translateAuthErrorAr(error.message) }); return false; }
      const nextUser = data.user ?? null;
      const b = await fetchAuthSecurityBundle(nextUser, get().deviceId);
      set({ session: data.session, user: nextUser, ...b, isGuest: !nextUser, isAuthenticating: false });
      return Boolean(nextUser);
    } catch (err) {
      set({ isAuthenticating: false, authError: translateAuthErrorAr(err instanceof Error ? err.message : null) });
      return false;
    }
  },

  signUpWithEmail: async (email, password, displayName) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    if (!cleanEmail || password.length < 6) { set({ authError: 'يرجى إدخال بريد إلكتروني صحيح وكلمة مرور لا تقل عن 6 أحرف.' }); return { success: false, needsConfirmation: false }; }
    set({ isAuthenticating: true, authError: null });
    try {
      const { data, error } = await withAuthTimeout(supabase.auth.signUp({ email: cleanEmail, password, options: { emailRedirectTo: getOAuthRedirectUri(), data: { full_name: cleanName || cleanEmail.split('@')[0] } } }), 15_000);
      if (error) { set({ isAuthenticating: false, authError: translateAuthErrorAr(error.message) }); return { success: false, needsConfirmation: false }; }
      const nextSession = data.session ?? null; const nextUser = nextSession?.user ?? null;
      if (nextUser) {
        const b = await fetchAuthSecurityBundle(nextUser, get().deviceId);
        set({ session: nextSession, user: nextUser, ...b, isGuest: false, isAuthenticating: false });
      } else set({ isAuthenticating: false });
      return { success: true, needsConfirmation: !nextSession };
    } catch (err) {
      set({ isAuthenticating: false, authError: translateAuthErrorAr(err instanceof Error ? err.message : null) });
      return { success: false, needsConfirmation: false };
    }
  },

  requestPasswordReset: async (email) => {
    set({ isAuthenticating: true, authError: null });
    const r = await requestPasswordResetHelper(email);
    set({ isAuthenticating: false, authError: r.error });
    return r;
  },
  updateRecoveredPassword: async (newPassword) => {
    set({ isAuthenticating: true, authError: null });
    const r = await updatePasswordHelper(newPassword);
    set({ isAuthenticating: false, authError: r.error, ...(r.success ? { isPasswordRecovery: false } : {}) });
    return r;
  },
  resendSignupConfirmation: async (email) => {
    set({ isAuthenticating: true, authError: null });
    const r = await resendConfirmationHelper(email);
    set({ isAuthenticating: false, authError: r.error });
    return r;
  },
  verifyEmailOtp: async (email, token, type = 'signup') => {
    set({ isAuthenticating: true, authError: null });
    const r = await verifyEmailOtpHelper(email, token, type);
    if (r.error) { set({ isAuthenticating: false, authError: r.error }); return { success: false, isRecovery: false, error: r.error }; }
    const nextUser = r.session?.user ?? null;
    if (nextUser) {
      const b = await fetchAuthSecurityBundle(nextUser, get().deviceId);
      set({ session: r.session, user: nextUser, ...b, isGuest: false, isPasswordRecovery: r.isRecovery, isAuthenticating: false });
    } else set({ isPasswordRecovery: r.isRecovery, isAuthenticating: false });
    return { success: true, isRecovery: r.isRecovery, error: null };
  },
  signOut: async () => {
    set({ isAuthenticating: true, authError: null });
    await flushCloudSyncIfNeededAsync().catch(() => {});
    try { await signOutNativeProviders(); await withAuthTimeout(supabase.auth.signOut(), 6000); } catch {}
    const b = await fetchAuthSecurityBundle(null, get().deviceId);
    set({ session: null, user: null, ...b, appleAuthorizationCode: null, isPasswordRecovery: false, isGuest: true, isAuthenticating: false });
  },
  refreshSecurityStatus: async () => {
    const b = await fetchAuthSecurityBundle(get().user, get().deviceId);
    set(b);
  },
}));

registerCloudSyncUserProvider(() => useAuthStore.getState().user?.id ?? null);
