import { create } from 'zustand';
import {
  checkDeviceBanStatus,
  resolveUserSecurityProfile,
  signInWithAppleNative,
  signOutNativeProviders,
  startGoogleOAuthFlow,
} from '@/lib/auth';
import { getOrCreateDeviceId } from '@/lib/device';
import { supabase } from '@/lib/supabase';
import type { AuthStoreState, BannedDeviceInfo } from '@/types/nafsi';

const DEFAULT_BAN_INFO: BannedDeviceInfo = {
  isBanned: false,
  reason: null,
  deviceId: '',
  bannedAt: null,
  expiresAt: null,
};

export const useAuthStore = create<AuthStoreState>()((set, get) => ({
  session: null,
  user: null,
  profile: null,
  role: 'user',
  deviceId: '',
  banInfo: DEFAULT_BAN_INFO,
  isGuest: true,
  isInitialized: false,
  isAuthenticating: false,
  appleAuthorizationCode: null,
  authError: null,

  initializeAuth: () => {
    let isCancelled = false;

    const bootstrap = async () => {
      const deviceId = await getOrCreateDeviceId();
      if (isCancelled) return;

      set({
        deviceId,
        banInfo: { ...DEFAULT_BAN_INFO, deviceId },
      });

      try {
        const { data } = await supabase.auth.getSession();
        if (isCancelled) return;

        const session = data.session ?? null;
        const user = session?.user ?? null;

        const [profile, banInfo] = await Promise.all([
          resolveUserSecurityProfile(user),
          checkDeviceBanStatus(deviceId, user),
        ]);

        if (isCancelled) return;

        set({
          session,
          user,
          profile,
          role: profile?.role ?? 'user',
          banInfo,
          isGuest: !user,
          isInitialized: true,
        });
      } catch {
        if (!isCancelled) {
          set({
            isGuest: true,
            isInitialized: true,
          });
        }
      }
    };

    void bootstrap();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        const nextUser = nextSession?.user ?? null;
        const currentDeviceId = get().deviceId;

        void (async () => {
          const activeDeviceId =
            currentDeviceId || (await getOrCreateDeviceId());
          const [profile, banInfo] = await Promise.all([
            resolveUserSecurityProfile(nextUser),
            checkDeviceBanStatus(activeDeviceId, nextUser),
          ]);

          if (isCancelled) return;

          set({
            session: nextSession ?? null,
            user: nextUser,
            profile,
            role: profile?.role ?? 'user',
            deviceId: activeDeviceId,
            banInfo,
            isGuest: !nextUser,
            isInitialized: true,
          });
        })();
      }
    );

    return () => {
      isCancelled = true;
      listener.subscription.unsubscribe();
    };
  },

  signInWithGoogle: async () => {
    set({ isAuthenticating: true, authError: null });
    try {
      const result = await startGoogleOAuthFlow();
      if (result.redirectedOnWeb) {
        set({ isAuthenticating: false });
        return true;
      }
      if (result.error) {
        set({ isAuthenticating: false, authError: result.error });
        return false;
      }

      const nextUser = result.session?.user ?? null;
      const activeDeviceId = get().deviceId || (await getOrCreateDeviceId());
      const [profile, banInfo] = await Promise.all([
        resolveUserSecurityProfile(nextUser),
        checkDeviceBanStatus(activeDeviceId, nextUser),
      ]);

      set({
        session: result.session,
        user: nextUser,
        profile,
        role: profile?.role ?? 'user',
        deviceId: activeDeviceId,
        banInfo,
        isGuest: !nextUser,
        isAuthenticating: false,
      });
      return Boolean(nextUser);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'تعذر تسجيل الدخول عبر جوجل. يرجى المحاولة مجدداً.';
      set({ isAuthenticating: false, authError: message });
      return false;
    }
  },


  signInWithApple: async () => {
    set({ isAuthenticating: true, authError: null });
    try {
      const result = await signInWithAppleNative();
      if (result.error) {
        set({ isAuthenticating: false, authError: result.error });
        return false;
      }
      const nextUser = result.user ?? result.session?.user ?? null;
      const activeDeviceId = get().deviceId || (await getOrCreateDeviceId());
      const [profile, banInfo] = await Promise.all([
        resolveUserSecurityProfile(nextUser),
        checkDeviceBanStatus(activeDeviceId, nextUser),
      ]);
      set({
        session: result.session,
        user: nextUser,
        profile,
        role: profile?.role ?? 'user',
        deviceId: activeDeviceId,
        banInfo,
        appleAuthorizationCode: result.appleAuthorizationCode ?? null,
        isGuest: !nextUser,
        isAuthenticating: false,
      });
      return Boolean(nextUser);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر تسجيل الدخول بحساب Apple.';
      set({ isAuthenticating: false, authError: msg });
      return false;
    }
  },

  signInWithEmail: async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      set({ authError: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
      return false;
    }

    set({ isAuthenticating: true, authError: null });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        set({ isAuthenticating: false, authError: error.message });
        return false;
      }

      const nextUser = data.user ?? null;
      const activeDeviceId = get().deviceId || (await getOrCreateDeviceId());
      const [profile, banInfo] = await Promise.all([
        resolveUserSecurityProfile(nextUser),
        checkDeviceBanStatus(activeDeviceId, nextUser),
      ]);

      set({
        session: data.session,
        user: nextUser,
        profile,
        role: profile?.role ?? 'user',
        deviceId: activeDeviceId,
        banInfo,
        isGuest: !nextUser,
        isAuthenticating: false,
      });
      return Boolean(nextUser);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'فشل تسجيل الدخول بالبريد.';
      set({ isAuthenticating: false, authError: message });
      return false;
    }
  },

  signUpWithEmail: async (email, password, displayName) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    if (!cleanEmail || password.length < 6) {
      set({
        authError:
          'يرجى إدخال بريد إلكتروني صحيح وكلمة مرور لا تقل عن 6 أحرف.',
      });
      return { success: false, needsConfirmation: false };
    }

    set({ isAuthenticating: true, authError: null });
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName || cleanEmail.split('@')[0],
          },
        },
      });

      if (error) {
        set({ isAuthenticating: false, authError: error.message });
        return { success: false, needsConfirmation: false };
      }

      const nextSession = data.session ?? null;
      const nextUser = nextSession?.user ?? null;
      const needsConfirmation = !nextSession;

      if (nextUser) {
        const activeDeviceId = get().deviceId || (await getOrCreateDeviceId());
        const [profile, banInfo] = await Promise.all([
          resolveUserSecurityProfile(nextUser),
          checkDeviceBanStatus(activeDeviceId, nextUser),
        ]);
        set({
          session: nextSession,
          user: nextUser,
          profile,
          role: profile?.role ?? 'user',
          deviceId: activeDeviceId,
          banInfo,
          isGuest: false,
          isAuthenticating: false,
        });
      } else {
        set({ isAuthenticating: false });
      }

      return { success: true, needsConfirmation };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'تعذر إنشاء الحساب حالياً.';
      set({ isAuthenticating: false, authError: message });
      return { success: false, needsConfirmation: false };
    }
  },

  continueAsGuest: () => {
    set({
      isGuest: true,
      authError: null,
    });
  },

  signOut: async () => {
    set({ isAuthenticating: true, authError: null });
    try {
      await signOutNativeProviders();
      await supabase.auth.signOut();
    } catch {
      // تجاهل خطأ الشبكة عند تسجيل الخروج المحلي
    }
    const activeDeviceId = get().deviceId;
    const banInfo = await checkDeviceBanStatus(activeDeviceId, null);
    set({
      session: null,
      user: null,
      profile: null,
      role: 'user',
      banInfo,
      appleAuthorizationCode: null,
      isGuest: true,
      isAuthenticating: false,
    });
  },

  refreshSecurityStatus: async () => {
    const activeDeviceId = get().deviceId || (await getOrCreateDeviceId());
    const user = get().user;
    const [profile, banInfo] = await Promise.all([
      resolveUserSecurityProfile(user),
      checkDeviceBanStatus(activeDeviceId, user),
    ]);
    set({
      deviceId: activeDeviceId,
      profile,
      role: profile?.role ?? 'user',
      banInfo,
    });
  },

  clearAuthError: () => set({ authError: null }),
}));
