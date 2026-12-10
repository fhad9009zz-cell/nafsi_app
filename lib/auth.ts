import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { EXCLUSIVE_STAFF_ACCOUNTS, GOOGLE_OAUTH_CONFIG } from '@/constants/config';
import {
  signInWithAppleNative,
  signOutNativeProviders,
  tryNativeGoogleSignIn,
} from '@/lib/nativeAuthProviders';
import { supabase } from '@/lib/supabase';
import type { BannedDeviceInfo, StaffRole, UserSecurityProfile } from '@/types/nafsi';

WebBrowser.maybeCompleteAuthSession();
export { isGoogleAuthAvailableOnDevice, signInWithAppleNative, signOutNativeProviders } from '@/lib/nativeAuthProviders';

export type AuthCallbackResult = { session: Session | null; error: string | null; isRecovery?: boolean };
const inFlightCallbacks = new Map<string, Promise<AuthCallbackResult>>();
const resolvedCallbacks = new Map<string, AuthCallbackResult>();

export function getOAuthRedirectUri(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}/${GOOGLE_OAUTH_CONFIG.callbackPath}`;
  }
  return Linking.createURL(GOOGLE_OAUTH_CONFIG.callbackPath, { scheme: 'nafsi' });
}

function extractParamsFromCallbackUrl(rawUrl: string) {
  try {
    const parsed = new URL(rawUrl.replace('#', '?'));
    return {
      code: parsed.searchParams.get('code'),
      accessToken: parsed.searchParams.get('access_token'),
      refreshToken: parsed.searchParams.get('refresh_token'),
      tokenHash: parsed.searchParams.get('token_hash'),
      type: parsed.searchParams.get('type'),
      errorDescription: parsed.searchParams.get('error_description') ?? parsed.searchParams.get('error'),
    };
  } catch {
    return { code: null, accessToken: null, refreshToken: null, tokenHash: null, type: null, errorDescription: null };
  }
}

export async function completeOAuthCallbackUrl(callbackUrl: string): Promise<AuthCallbackResult> {
  const { code, accessToken, refreshToken, tokenHash, type, errorDescription } = extractParamsFromCallbackUrl(callbackUrl);
  if (errorDescription) return { session: null, error: errorDescription };
  const isRecovery = type === 'recovery';
  const dedupeKey = code || tokenHash || callbackUrl;
  if (resolvedCallbacks.has(dedupeKey)) return resolvedCallbacks.get(dedupeKey)!;
  if (inFlightCallbacks.has(dedupeKey)) return inFlightCallbacks.get(dedupeKey)!;

  const task = (async () => {
    if (tokenHash && type) {
      const otpType = (type === 'recovery' || type === 'signup' || type === 'magiclink' || type === 'email') ? type : 'email';
      const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
      return error ? { session: null, error: error.message } : { session: data.session, error: null, isRecovery };
    }
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      return error ? { session: null, error: error.message } : { session: data.session, error: null, isRecovery };
    }
    if (accessToken && refreshToken) {
      const { data, error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      return error ? { session: null, error: error.message } : { session: data.session, error: null, isRecovery };
    }
    const { data: cur } = await supabase.auth.getSession();
    return cur.session
      ? { session: cur.session, error: null }
      : { session: null, error: 'لم يتم العثور على رمز التحقق في رابط العودة من جوجل.' };
  })();

  inFlightCallbacks.set(dedupeKey, task);
  try {
    const res = await task;
    resolvedCallbacks.set(dedupeKey, res);
    return res;
  } finally {
    inFlightCallbacks.delete(dedupeKey);
  }
}

export async function startGoogleOAuthFlow(): Promise<{ session: Session | null; error: string | null; redirectedOnWeb?: boolean }> {
  const nativeRes = await tryNativeGoogleSignIn();
  if (nativeRes.status === 'success') return { session: nativeRes.session, error: null };
  if (nativeRes.status === 'error') return { session: null, error: nativeRes.error };

  const redirectTo = getOAuthRedirectUri();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: Platform.OS !== 'web', queryParams: { access_type: 'offline', prompt: 'select_account' } },
  });
  if (error) return { session: null, error: error.message };
  if (Platform.OS === 'web') return { session: null, error: null, redirectedOnWeb: true };
  if (!data?.url) return { session: null, error: 'تعذر إنشاء رابط مصادقة جوجل.' };

  const timeout = new Promise<{ type: 'cancel'; url?: string }>((r) => setTimeout(() => r({ type: 'cancel' }), 90_000));
  const browserResult = await Promise.race([WebBrowser.openAuthSessionAsync(data.url, redirectTo), timeout]);
  if (browserResult.type !== 'success' || !('url' in browserResult) || !browserResult.url) {
    return { session: null, error: 'انتهت المهلة أو تم إلغاء نافذة تسجيل الدخول.' };
  }
  return completeOAuthCallbackUrl(browserResult.url);
}

export function getRoleLabelAr(role: StaffRole): string {
  switch (role) {
    case 'owner':
      return 'المالك الأساسي';
    case 'moderator':
      return 'مشرف معتمد';
    default:
      return 'عضو أفق التزكية';
  }
}

export function getExclusiveStaffMatch(user: User | null): StaffRole {
  if (!user) return 'user';
  const normalizedEmail = (user.email ?? '').trim().toLowerCase();

  for (const staff of EXCLUSIVE_STAFF_ACCOUNTS) {
    if (user.id === staff.uid || normalizedEmail === staff.email) {
      return staff.role;
    }
  }
  return 'user';
}

export async function resolveUserSecurityProfile(
  user: User | null
): Promise<UserSecurityProfile | null> {
  if (!user) return null;

  const exclusiveRole = getExclusiveStaffMatch(user);
  let finalRole: StaffRole = exclusiveRole;

  if (finalRole !== 'user') {
    try {
      const { data } = await supabase
        .from('staff_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();

      const dbRole = data?.role;
      if (dbRole === 'owner' || dbRole === 'moderator') {
        finalRole = dbRole;
      }
    } catch {
      // الاحتفاظ بالصلاحية المعتمدة محلياً عند العمل بدون إنترنت
    }
  }

  const metaName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === 'string'
        ? user.user_metadata.name
        : null;

  const fallbackName =
    finalRole === 'owner'
      ? 'مطور نفسي 1'
      : finalRole === 'moderator'
        ? 'مطور نفسي 2'
        : (user.email?.split('@')[0] ?? 'مستخدم أفق التزكية');

  return {
    uid: user.id,
    email: user.email ?? null,
    displayName: metaName?.trim() || fallbackName,
    role: finalRole,
    roleLabelAr: getRoleLabelAr(finalRole),
  };
}

export async function checkDeviceBanStatus(
  deviceId: string,
  user: User | null
): Promise<BannedDeviceInfo> {
  const cleanResult: BannedDeviceInfo = {
    isBanned: false,
    reason: null,
    deviceId,
    bannedAt: null,
    expiresAt: null,
  };

  if (getExclusiveStaffMatch(user) === 'owner') {
    return cleanResult;
  }

  try {
    let query = supabase
      .from('banned_devices')
      .select('device_id, user_id, reason, is_active, expires_at, created_at')
      .limit(5);

    if (user?.id) {
      query = query.or(`device_id.eq.${deviceId},user_id.eq.${user.id}`);
    } else {
      query = query.eq('device_id', deviceId);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return cleanResult;
    }

    const nowMs = Date.now();
    const activeBan = data.find((row: Record<string, unknown>) => {
      const isActive = row.is_active !== false;
      if (!isActive) return false;
      if (typeof row.expires_at === 'string' && row.expires_at.length > 0) {
        const expMs = Date.parse(row.expires_at);
        if (!Number.isNaN(expMs) && expMs <= nowMs) {
          return false;
        }
      }
      return true;
    });

    if (!activeBan) {
      return cleanResult;
    }

    return {
      isBanned: true,
      reason:
        typeof activeBan.reason === 'string' && activeBan.reason.trim().length > 0
          ? activeBan.reason
          : 'تم تقييد هذا الجهاز لمخالفة ضوابط الاستخدام والآداب العامة.',
      deviceId,
      bannedAt:
        typeof activeBan.created_at === 'string' ? activeBan.created_at : null,
      expiresAt:
        typeof activeBan.expires_at === 'string' ? activeBan.expires_at : null,
    };
  } catch {
    return cleanResult;
  }
}

export async function requestOwnAccountDeletion(appleAuthorizationCode?: string): Promise<{ deleted: boolean; error: string | null }> {
  try {
    const { data, error } = await supabase.functions.invoke('delete-own-account', {
      method: 'POST',
      body: { appleAuthorizationCode },
    });
    if (error) return { deleted: false, error: error.message };
    await signOutNativeProviders();
    await supabase.auth.signOut().catch(() => {});
    return { deleted: Boolean((data as { deleted?: boolean } | null)?.deleted ?? true), error: null };
  } catch (err) {
    return { deleted: false, error: err instanceof Error ? err.message : 'تعذر حذف الحساب عبر الخادم.' };
  }
}
