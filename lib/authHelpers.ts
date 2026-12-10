import type { Session, User } from '@supabase/supabase-js';
import {
  checkDeviceBanStatus,
  getExclusiveStaffMatch,
  getOAuthRedirectUri,
  resolveUserSecurityProfile,
} from '@/lib/auth';
import { getOrCreateDeviceId } from '@/lib/device';
import { supabase } from '@/lib/supabase';
import type { BannedDeviceInfo, StaffRole, UserSecurityProfile } from '@/types/nafsi';

export const DEFAULT_BAN_INFO: BannedDeviceInfo = {
  isBanned: false, reason: null, deviceId: '', bannedAt: null, expiresAt: null,
};

export async function withAuthTimeout<T>(
  promise: Promise<T>,
  ms = 15_000,
  timeoutMsg = 'انتهت مهلة الاتصال بالخادم (15ث). تأكد من الإنترنت وحاول مجدداً.'
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(timeoutMsg)), ms);
      }),
    ]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export function translateAuthErrorAr(raw?: string | null): string {
  const msg = (raw ?? '').trim();
  const low = msg.toLowerCase();
  if (!msg) return 'تعذر إتمام العملية حالياً. حاول مجدداً.';
  if (low.includes('invalid login credentials')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  if (low.includes('email not confirmed')) return 'البريد لم يُؤكَّد بعد. يمكنك إدخال رمز التأكيد المرسل أو إعادة إرساله.';
  if (low.includes('already registered') || low.includes('already been registered')) return 'هذا البريد مسجّل مسبقاً؛ سجّل الدخول أو اضغط «نسيت كلمة المرور؟».';
  if (low.includes('password should be at least') || low.includes('weak_password')) return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.';
  if (low.includes('rate limit') || low.includes('too many requests')) return 'تم إرسال عدة طلبات متتالية؛ انتظر دقيقة ثم حاول مجدداً.';
  if (low.includes('expired') || low.includes('otp_expired') || low.includes('token has expired')) return 'انتهت صلاحية الرمز أو الرابط؛ اطلب رمزاً جديداً.';
  if (low.includes('invalid email') || low.includes('unable to validate email')) return 'يرجى كتابة بريد إلكتروني صحيح.';
  if (low.includes('abort') || low.includes('network request failed') || low.includes('failed to fetch') || low.includes('timeout')) {
    return 'تعذر الاتصال بالخادم حالياً. تأكد من الإنترنت وحاول مجدداً، أو تابع كزائر كريم.';
  }
  return msg;
}

export async function fetchAuthSecurityBundle(user: User | null, currentDeviceId?: string): Promise<{
  profile: UserSecurityProfile | null; role: StaffRole; deviceId: string; banInfo: BannedDeviceInfo;
}> {
  const deviceId = currentDeviceId || (await withAuthTimeout(getOrCreateDeviceId(), 4000).catch(() => 'local-device'));
  const fallbackProfile: UserSecurityProfile | null = user
    ? { uid: user.id, email: user.email ?? null, displayName: user.email?.split('@')[0] ?? 'عضو نفسي', role: getExclusiveStaffMatch(user), roleLabelAr: 'عضو نفسي' }
    : null;
  try {
    const [profile, banInfo] = await withAuthTimeout(
      Promise.all([resolveUserSecurityProfile(user), checkDeviceBanStatus(deviceId, user)]),
      6000
    );
    return { profile, role: profile?.role ?? 'user', deviceId, banInfo };
  } catch {
    return { profile: fallbackProfile, role: fallbackProfile?.role ?? 'user', deviceId, banInfo: { ...DEFAULT_BAN_INFO, deviceId } };
  }
}

export async function requestPasswordResetHelper(email: string): Promise<{ success: boolean; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { success: false, error: 'أدخل بريدك الإلكتروني أولاً.' };
  try {
    const { error } = await withAuthTimeout(
      supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: getOAuthRedirectUri() }),
      15_000
    );
    return error ? { success: false, error: translateAuthErrorAr(error.message) } : { success: true, error: null };
  } catch (err) {
    return { success: false, error: translateAuthErrorAr(err instanceof Error ? err.message : null) };
  }
}

export async function updatePasswordHelper(newPassword: string): Promise<{ success: boolean; error: string | null }> {
  if (newPassword.length < 6) return { success: false, error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.' };
  try {
    const { error } = await withAuthTimeout(supabase.auth.updateUser({ password: newPassword }), 15_000);
    return error ? { success: false, error: translateAuthErrorAr(error.message) } : { success: true, error: null };
  } catch (err) {
    return { success: false, error: translateAuthErrorAr(err instanceof Error ? err.message : null) };
  }
}

export async function resendConfirmationHelper(email: string): Promise<{ success: boolean; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { success: false, error: 'أدخل بريدك الإلكتروني أولاً.' };
  try {
    const { error } = await withAuthTimeout(
      supabase.auth.resend({ type: 'signup', email: cleanEmail, options: { emailRedirectTo: getOAuthRedirectUri() } }),
      15_000
    );
    return error ? { success: false, error: translateAuthErrorAr(error.message) } : { success: true, error: null };
  } catch (err) {
    return { success: false, error: translateAuthErrorAr(err instanceof Error ? err.message : null) };
  }
}

export async function verifyEmailOtpHelper(
  email: string, token: string, type: 'signup' | 'recovery' | 'email' = 'signup'
): Promise<{ session: Session | null; isRecovery: boolean; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = token.trim();
  if (!cleanEmail || cleanToken.length < 6) return { session: null, isRecovery: false, error: 'أدخل البريد والرمز المكون من 6 أرقام.' };
  try {
    const { data, error } = await withAuthTimeout(supabase.auth.verifyOtp({ email: cleanEmail, token: cleanToken, type }), 15_000);
    if (error) return { session: null, isRecovery: false, error: translateAuthErrorAr(error.message) };
    return { session: data.session ?? null, isRecovery: type === 'recovery', error: null };
  } catch (err) {
    return { session: null, isRecovery: false, error: translateAuthErrorAr(err instanceof Error ? err.message : null) };
  }
}
