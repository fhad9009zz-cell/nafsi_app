import { create } from 'zustand';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import type { Session, User } from '@supabase/supabase-js';
import {
  NAFSI_CLOUD_TABLES,
  NAFSI_STAFF_ACCOUNTS,
} from '../config/cloudConfig';
import {
  checkDeviceBannedInCloud,
  getOrCreateInstallDeviceId,
  supabase,
} from '../lib/supabase';
import { getLocalPref, setLocalPref } from '../db/localDb';

WebBrowser.maybeCompleteAuthSession();

export type StaffRole = 'owner' | 'moderator' | null;

interface AuthStoreState {
  isInitialized: boolean;
  session: Session | null;
  user: User | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  staffRole: StaffRole;
  displayName: string;
  deviceId: string;
  isBanned: boolean;
  banReason: string;
  isBusy: boolean;
  authError: string | null;
  authNotice: string | null;

  initializeAuth: () => Promise<() => void>;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  continueAsGuest: () => Promise<void>;
  signOut: () => Promise<void>;
  clearMessages: () => void;
}

function translateAuthMsg(raw?: string | null): string {
  const msg = String(raw ?? '').toLowerCase();
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (msg.includes('email not confirmed')) {
    return 'يرجى تأكيد البريد الإلكتروني من الرسالة المرسلة إليك أولاً.';
  }
  if (msg.includes('user already registered') || msg.includes('already exists')) {
    return 'هذا البريد مسجل مسبقاً؛ اختر «تسجيل الدخول» أو تابع بحساب جوجل.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'محاولات متكررة؛ انتظر دقيقة ثم حاول مجدداً.';
  }
  return raw && raw.trim().length > 0
    ? raw
    : 'تعذر إتمام الطلب؛ تحقق من البيانات والاتصال.';
}

function deriveDisplayName(user: User | null): string {
  if (!user) return 'ضيف نفسي';
  const meta = user.user_metadata as
    | { full_name?: string; name?: string; display_name?: string }
    | undefined;
  return (
    meta?.display_name ||
    meta?.full_name ||
    meta?.name ||
    user.email?.split('@')[0] ||
    'عضو نفسي'
  );
}

async function resolveStaffRole(user: User | null): Promise<StaffRole> {
  if (!user) return null;
  const emailLower = (user.email ?? '').trim().toLowerCase();
  const known = NAFSI_STAFF_ACCOUNTS.find(
    (s) => s.uid === user.id || s.email.toLowerCase() === emailLower
  );

  try {
    const { data } = await supabase
      .from(NAFSI_CLOUD_TABLES.staffRoles)
      .select('role')
      .eq('user_id', user.id)
      .limit(1);

    if (data && data.length > 0) {
      const roleVal = (data[0] as { role?: string }).role;
      if (roleVal === 'owner' || roleVal === 'moderator') {
        return roleVal;
      }
    }
  } catch {
    // نعتمد التحقق الاحتياطي من قائمة الإدارة الموثقة
  }

  return known ? known.role : null;
}

function parseCallbackParams(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const fragments = url.split(/[?#]/).slice(1);
  for (const part of fragments) {
    for (const pair of part.split('&')) {
      const eqIdx = pair.indexOf('=');
      if (eqIdx > 0) {
        const k = decodeURIComponent(pair.slice(0, eqIdx));
        const v = decodeURIComponent(pair.slice(eqIdx + 1).replace(/\+/g, ' '));
        out[k] = v;
      }
    }
  }
  return out;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  isInitialized: false,
  session: null,
  user: null,
  isAuthenticated: false,
  isGuest: false,
  staffRole: null,
  displayName: 'ضيف نفسي',
  deviceId: '',
  isBanned: false,
  banReason: '',
  isBusy: false,
  authError: null,
  authNotice: null,

  clearMessages: () => set({ authError: null, authNotice: null }),

  initializeAuth: async () => {
    const [deviceId, guestFlag] = await Promise.all([
      getOrCreateInstallDeviceId(),
      getLocalPref('is_guest'),
    ]);

    const [banStatus, sessionRes] = await Promise.all([
      checkDeviceBannedInCloud(deviceId),
      supabase.auth.getSession(),
    ]);

    const currentSession = sessionRes.data.session ?? null;
    const currentUser = currentSession?.user ?? null;
    const role = await resolveStaffRole(currentUser);

    set({
      isInitialized: true,
      deviceId,
      isBanned: banStatus.banned,
      banReason: banStatus.reason,
      session: currentSession,
      user: currentUser,
      isAuthenticated: Boolean(currentSession && currentUser),
      isGuest: !currentSession && guestFlag === '1',
      staffRole: role,
      displayName: deriveDisplayName(currentUser),
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (event === 'INITIAL_SESSION' && !nextSession) {
          return;
        }
        const nextUser = nextSession?.user ?? null;
        void (async () => {
          const nextRole = await resolveStaffRole(nextUser);
          if (nextSession && nextUser) {
            await setLocalPref('is_guest', '0');
            set({
              session: nextSession,
              user: nextUser,
              isAuthenticated: true,
              isGuest: false,
              staffRole: nextRole,
              displayName: deriveDisplayName(nextUser),
            });
          } else if (event === 'SIGNED_OUT') {
            set({
              session: null,
              user: null,
              isAuthenticated: false,
              staffRole: null,
              displayName: 'ضيف نفسي',
            });
          }
        })();
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  },

  signInWithGoogle: async () => {
    if (get().isBusy) return false;
    set({ isBusy: true, authError: null, authNotice: null });

    try {
      const redirectTo = Linking.createURL('auth-callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: { prompt: 'select_account' },
        },
      });

      if (error || !data?.url) {
        set({
          isBusy: false,
          authError: translateAuthMsg(error?.message),
        });
        return false;
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== 'success' || !result.url) {
        set({
          isBusy: false,
          authError: 'تم إلغاء تسجيل الدخول عبر جوجل.',
        });
        return false;
      }

      const params = parseCallbackParams(result.url);
      if (params.error_description || params.error) {
        set({
          isBusy: false,
          authError: translateAuthMsg(params.error_description || params.error),
        });
        return false;
      }

      if (params.code) {
        const exchange = await supabase.auth.exchangeCodeForSession(params.code);
        if (exchange.error) {
          set({ isBusy: false, authError: translateAuthMsg(exchange.error.message) });
          return false;
        }
      } else if (params.access_token && params.refresh_token) {
        const setRes = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (setRes.error) {
          set({ isBusy: false, authError: translateAuthMsg(setRes.error.message) });
          return false;
        }
      } else {
        set({
          isBusy: false,
          authError: 'لم يصل رمز التحقق من جوجل؛ تأكد من إعداد Redirect URLs في Supabase.',
        });
        return false;
      }

      await setLocalPref('is_guest', '0');
      set({ isBusy: false });
      return true;
    } catch {
      set({
        isBusy: false,
        authError: 'تعذر فتح متصفح تسجيل الدخول؛ تحقق من اتصالك بالإنترنت.',
      });
      return false;
    }
  },

  signInWithEmail: async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || password.length < 6) {
      set({ authError: 'أدخل بريداً إلكترونياً صحيحاً وكلمة مرور من 6 أحرف على الأقل.' });
      return false;
    }
    set({ isBusy: true, authError: null, authNotice: null });
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error || !data.session) {
      set({ isBusy: false, authError: translateAuthMsg(error?.message) });
      return false;
    }
    const role = await resolveStaffRole(data.user);
    await setLocalPref('is_guest', '0');
    set({
      isBusy: false,
      session: data.session,
      user: data.user,
      isAuthenticated: true,
      isGuest: false,
      staffRole: role,
      displayName: deriveDisplayName(data.user),
    });
    return true;
  },

  registerWithEmail: async (email, password, displayName) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim() || cleanEmail.split('@')[0] || 'عضو نفسي';
    if (!cleanEmail.includes('@') || password.length < 6) {
      set({ authError: 'أدخل بريداً صحيحاً وكلمة مرور من 6 أحرف على الأقل.' });
      return false;
    }
    set({ isBusy: true, authError: null, authNotice: null });
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { display_name: cleanName } },
    });
    if (error) {
      set({ isBusy: false, authError: translateAuthMsg(error.message) });
      return false;
    }
    if (!data.session) {
      set({
        isBusy: false,
        authNotice: 'تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد التسجيل ثم سجّل الدخول.',
      });
      return true;
    }
    const role = await resolveStaffRole(data.user);
    await setLocalPref('is_guest', '0');
    set({
      isBusy: false,
      session: data.session,
      user: data.user,
      isAuthenticated: true,
      isGuest: false,
      staffRole: role,
      displayName: deriveDisplayName(data.user),
    });
    return true;
  },

  sendPasswordReset: async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      set({ authError: 'اكتب بريدك الإلكتروني أولاً لاستعادة كلمة المرور.' });
      return false;
    }
    set({ isBusy: true, authError: null, authNotice: null });
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
    if (error) {
      set({ isBusy: false, authError: translateAuthMsg(error.message) });
      return false;
    }
    set({
      isBusy: false,
      authNotice: 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.',
    });
    return true;
  },

  continueAsGuest: async () => {
    await setLocalPref('is_guest', '1');
    set({
      isGuest: true,
      isAuthenticated: false,
      displayName: 'ضيف نفسي',
      authError: null,
      authNotice: null,
    });
  },

  signOut: async () => {
    set({ isBusy: true });
    try {
      await supabase.auth.signOut();
    } catch {
      // خروج آمن حتى مع ضعف الشبكة
    }
    await setLocalPref('is_guest', '0');
    set({
      isBusy: false,
      session: null,
      user: null,
      isAuthenticated: false,
      isGuest: false,
      staffRole: null,
      displayName: 'ضيف نفسي',
      authError: null,
      authNotice: null,
    });
  },
}));
