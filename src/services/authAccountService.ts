import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import {
  CLOUD_CONFIG,
  NAFSI_STAFF_ACCOUNTS,
  isCloudConfigured,
} from '../config/cloudConfig';

WebBrowser.maybeCompleteAuthSession();

export type StaffRoleType = 'owner' | 'moderator' | null;

export interface UserAccountSession {
  id: string;
  email: string;
  displayName: string;
  accessToken: string;
  isCloudAuthenticated: boolean;
  staffRole?: StaffRoleType;
  totalPoints: number;
  gamesPlayed: number;
  gamesWon: number;
  rankTitle: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  displayName: string;
  totalPoints: number;
  gamesWon: number;
  rankTitle: string;
  isCurrentUser?: boolean;
}

const SESSION_STORAGE_KEY = '@nafsi/account_session_v1';
const LEADERBOARD_CACHE_KEY = '@nafsi/leaderboard_cache_v1';
const AUTH_GATE_SKIPPED_KEY = '@nafsi/auth_gate_skipped_v1';

const DEFAULT_SEED_LEADERBOARD: LeaderboardEntry[] = [];

export function translateAuthError(raw?: string): string {
  const msg = String(raw ?? '').toLowerCase();
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (msg.includes('email not confirmed')) {
    return 'يرجى تأكيد البريد الإلكتروني من الرسالة المرسلة إليك أولاً.';
  }
  if (msg.includes('user already registered') || msg.includes('already exists')) {
    return 'هذا البريد مسجل مسبقاً؛ اختر «تسجيل الدخول» أو سجّل عبر Google.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'محاولات متكررة؛ انتظر دقيقة ثم حاول مجدداً.';
  }
  if (msg.includes('provider is not enabled')) {
    return 'يرجى تفعيل مزود Google في لوحة Supabase أولاً (Authentication -> Providers).';
  }
  return raw && raw.trim().length > 0 ? raw : 'تعذر إتمام العملية؛ تحقق من البيانات واتصالك.';
}

export async function isAuthGateSkipped(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(AUTH_GATE_SKIPPED_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markAuthGateSkipped(): Promise<void> {
  try {
    await AsyncStorage.setItem(AUTH_GATE_SKIPPED_KEY, '1');
  } catch {
    // استمرار صامت
  }
}

export function computeKnowledgeRank(points: number): string {
  if (points >= 400) {
    return 'فارس المجالس';
  }
  if (points >= 250) {
    return 'حافظ للسيرة';
  }
  if (points >= 120) {
    return 'باحث مثابر';
  }
  return 'طالب معرفة';
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number = 9000
): Promise<Response> {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timerId);
  }
}

function extractUrlParams(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const parts = url.split(/[?#]/).slice(1);
  for (const part of parts) {
    for (const pair of part.split('&')) {
      const idx = pair.indexOf('=');
      if (idx > 0) {
        const k = decodeURIComponent(pair.slice(0, idx));
        const v = decodeURIComponent(pair.slice(idx + 1).replace(/\+/g, ' '));
        out[k] = v;
      }
    }
  }
  return out;
}

export async function fetchStaffRoleForUser(
  userId: string,
  accessToken: string,
  email: string
): Promise<StaffRoleType> {
  const cleanEmail = email.trim().toLowerCase();
  const knownStaff = NAFSI_STAFF_ACCOUNTS.find(
    (s) => s.uid === userId || s.email.toLowerCase() === cleanEmail
  );

  if (isCloudConfigured() && accessToken && userId && !userId.startsWith('local-')) {
    try {
      const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
      const res = await fetchWithTimeout(
        `${baseUrl}/rest/v1/staff_roles?user_id=eq.${encodeURIComponent(userId)}&select=role,alias&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: CLOUD_CONFIG.supabaseAnonKey,
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ role?: string }>;
        if (Array.isArray(rows) && rows.length > 0) {
          if (rows[0].role === 'owner' || rows[0].role === 'moderator') {
            return rows[0].role;
          }
        }
      }
    } catch {
      // احتياط محلي
    }
  }

  return knownStaff ? knownStaff.role : null;
}

export async function loadAccountSession(): Promise<UserAccountSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<UserAccountSession>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.displayName !== 'string') {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    const pts = Math.max(0, Math.floor(parsed.totalPoints ?? 0));
    const cleanEmail = typeof parsed.email === 'string' ? parsed.email : '';
    const knownStaff = NAFSI_STAFF_ACCOUNTS.find(
      (s) => s.uid === parsed.id || s.email.toLowerCase() === cleanEmail.toLowerCase()
    );
    const staffRole: StaffRoleType =
      parsed.staffRole === 'owner' || parsed.staffRole === 'moderator'
        ? parsed.staffRole
        : knownStaff?.role ?? null;

    return {
      id: parsed.id,
      email: cleanEmail,
      displayName: parsed.displayName,
      accessToken: typeof parsed.accessToken === 'string' ? parsed.accessToken : '',
      isCloudAuthenticated: Boolean(parsed.isCloudAuthenticated),
      staffRole,
      totalPoints: pts,
      gamesPlayed: Math.max(0, Math.floor(parsed.gamesPlayed ?? 0)),
      gamesWon: Math.max(0, Math.floor(parsed.gamesWon ?? 0)),
      rankTitle: computeKnowledgeRank(pts),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY).catch(() => undefined);
    return null;
  }
}

async function saveAccountSession(session: UserAccountSession): Promise<UserAccountSession> {
  await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  return session;
}

export async function signInWithOAuthProvider(
  provider: 'google' | 'apple'
): Promise<{ session: UserAccountSession | null; error?: string; note?: string }> {
  if (!isCloudConfigured()) {
    return { session: null, error: 'الربط السحابي غير مهيأ حالياً.' };
  }
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const redirectUrl = Linking.createURL('auth-callback');
    const authUrl = `${baseUrl}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectUrl)}&prompt=select_account`;

    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
    if (result.type !== 'success' || !result.url) {
      return { session: null, error: 'تم إلغاء تسجيل الدخول قبل الاكتمال.' };
    }

    const params = extractUrlParams(result.url);
    if (params.error_description || params.error) {
      return { session: null, error: translateAuthError(params.error_description || params.error) };
    }

    const accessToken = params.access_token;
    if (!accessToken) {
      return {
        session: null,
        error: 'لم يُعد خادم المصادقة رمز الدخول؛ تأكد من إضافة nafsi://auth-callback في Supabase Redirect URLs.',
      };
    }

    const userRes = await fetchWithTimeout(`${baseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: CLOUD_CONFIG.supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!userRes.ok) {
      return { session: null, error: 'تعذر جلب بيانات الحساب بعد المصادقة.' };
    }

    const userJson = (await userRes.json()) as {
      id?: string;
      email?: string;
      user_metadata?: { full_name?: string; name?: string; display_name?: string };
    };
    if (!userJson.id) {
      return { session: null, error: 'تعذر قراءة معرف الحساب.' };
    }

    const cleanEmail = (userJson.email || '').trim().toLowerCase();
    const displayName =
      userJson.user_metadata?.display_name ||
      userJson.user_metadata?.full_name ||
      userJson.user_metadata?.name ||
      cleanEmail.split('@')[0] ||
      'عضو نفسي';

    const existingLocal = await loadAccountSession();
    const staffRole = await fetchStaffRoleForUser(userJson.id, accessToken, cleanEmail);

    const session: UserAccountSession = {
      id: userJson.id,
      email: cleanEmail,
      displayName,
      accessToken,
      isCloudAuthenticated: true,
      staffRole,
      totalPoints: existingLocal?.totalPoints ?? 0,
      gamesPlayed: existingLocal?.gamesPlayed ?? 0,
      gamesWon: existingLocal?.gamesWon ?? 0,
      rankTitle: computeKnowledgeRank(existingLocal?.totalPoints ?? 0),
      updatedAt: new Date().toISOString(),
    };
    await saveAccountSession(session);
    return {
      session,
      note: staffRole
        ? `تم تسجيل الدخول بصلاحية الإدارة (${staffRole}).`
        : `مرحباً ${displayName}! تم تسجيل دخولك بنجاح.`,
    };
  } catch {
    return { session: null, error: 'تعذر فتح نافذة تسجيل الدخول؛ تحقق من الاتصال بالإنترنت.' };
  }
}

export async function sendPasswordResetEmail(
  email: string
): Promise<{ ok: boolean; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!validateEmail(cleanEmail)) {
    return { ok: false, message: 'اكتب البريد الإلكتروني أولاً لاستعادة كلمة المرور.' };
  }
  if (!isCloudConfigured()) {
    return { ok: false, message: 'الخدمة السحابية غير متاحة حالياً.' };
  }
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetchWithTimeout(`${baseUrl}/auth/v1/recover`, {
      method: 'POST',
      headers: {
        apikey: CLOUD_CONFIG.supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: cleanEmail }),
    });
    if (res.ok) {
      return { ok: true, message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.' };
    }
    return { ok: false, message: 'تعذر إرسال رابط الاستعادة؛ تحقق من صحة البريد.' };
  } catch {
    return { ok: false, message: 'لا يوجد اتصال بالإنترنت حالياً.' };
  }
}

export async function signInOrRegisterAccount(
  mode: 'login' | 'register',
  email: string,
  password: string,
  displayName: string
): Promise<{ session: UserAccountSession | null; error?: string; note?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = displayName.trim() || cleanEmail.split('@')[0] || 'عضو نفسي';

  if (!validateEmail(cleanEmail)) {
    return { session: null, error: 'يرجى إدخال بريد إلكتروني صحيح.' };
  }
  if (password.length < 6) {
    return { session: null, error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' };
  }

  const existingLocal = await loadAccountSession();
  const basePoints = existingLocal?.totalPoints ?? 0;
  const basePlayed = existingLocal?.gamesPlayed ?? 0;
  const baseWon = existingLocal?.gamesWon ?? 0;

  if (isCloudConfigured()) {
    try {
      const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
      const endpoint =
        mode === 'register'
          ? `${baseUrl}/auth/v1/signup`
          : `${baseUrl}/auth/v1/token?grant_type=password`;

      const res = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          mode === 'register'
            ? { email: cleanEmail, password, data: { display_name: cleanName } }
            : { email: cleanEmail, password }
        ),
      });

      const payload = (await res.json()) as {
        access_token?: string;
        user?: { id?: string; user_metadata?: { display_name?: string } };
        msg?: string;
        error_description?: string;
      };

      if (res.ok && payload.user?.id) {
        const token = payload.access_token ?? '';
        const staffRole = await fetchStaffRoleForUser(payload.user.id, token, cleanEmail);
        const session: UserAccountSession = {
          id: payload.user.id,
          email: cleanEmail,
          displayName: payload.user.user_metadata?.display_name || cleanName,
          accessToken: token,
          isCloudAuthenticated: Boolean(token),
          staffRole,
          totalPoints: basePoints,
          gamesPlayed: basePlayed,
          gamesWon: baseWon,
          rankTitle: computeKnowledgeRank(basePoints),
          updatedAt: new Date().toISOString(),
        };
        await saveAccountSession(session);
        return {
          session,
          note: token
            ? staffRole
              ? `تم تسجيل الدخول بصلاحية الإدارة (${staffRole}).`
              : 'تم تسجيل الدخول ومزامنة حسابك سحابياً.'
            : 'تم إنشاء الحساب؛ فعّل البريد أو ابدأ اللعب محلياً الآن.',
        };
      }

      if (res.status >= 400 && res.status < 500) {
        return {
          session: null,
          error: translateAuthError(payload.error_description || payload.msg),
        };
      }
    } catch {
      // احتياط محلي تلقائي عند انقطاع الشبكة
    }
  }

  const localStaff = NAFSI_STAFF_ACCOUNTS.find((s) => s.email.toLowerCase() === cleanEmail);
  const localSession: UserAccountSession = {
    id: existingLocal?.id || `local-${cleanEmail.toLowerCase()}`,
    email: cleanEmail,
    displayName: cleanName,
    accessToken: '',
    isCloudAuthenticated: false,
    staffRole: localStaff?.role ?? null,
    totalPoints: basePoints,
    gamesPlayed: basePlayed,
    gamesWon: baseWon,
    rankTitle: computeKnowledgeRank(basePoints),
    updatedAt: new Date().toISOString(),
  };
  await saveAccountSession(localSession);
  return {
    session: localSession,
    note: 'تم حفظ الحساب محلياً بأمان ويمكنك المزامنة عند توفر الاتصال.',
  };
}

export async function signOutAccount(): Promise<void> {
  const current = await loadAccountSession();
  if (current?.accessToken && isCloudConfigured()) {
    try {
      const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
      await fetchWithTimeout(`${baseUrl}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${current.accessToken}`,
        },
      });
    } catch {
      // خروج محلي آمن
    }
  }
  await AsyncStorage.removeItem(SESSION_STORAGE_KEY).catch(() => undefined);
}

export async function recordArenaMatchResult(
  earnedPoints: number,
  didWin: boolean
): Promise<UserAccountSession> {
  const existing = await loadAccountSession();
  const base: UserAccountSession = existing ?? {
    id: 'guest-local-player',
    email: '',
    displayName: 'متسابق نفسي',
    accessToken: '',
    isCloudAuthenticated: false,
    staffRole: null,
    totalPoints: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    rankTitle: 'طالب معرفة',
    updatedAt: new Date().toISOString(),
  };

  const nextPoints = Math.max(0, base.totalPoints + earnedPoints);
  const updated: UserAccountSession = {
    ...base,
    totalPoints: nextPoints,
    gamesPlayed: base.gamesPlayed + 1,
    gamesWon: base.gamesWon + (didWin ? 1 : 0),
    rankTitle: computeKnowledgeRank(nextPoints),
    updatedAt: new Date().toISOString(),
  };
  await saveAccountSession(updated);

  if (isCloudConfigured() && updated.isCloudAuthenticated && updated.displayName) {
    try {
      const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
      await fetchWithTimeout(`${baseUrl}/rest/v1/nafsi_leaderboard`, {
        method: 'POST',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${updated.accessToken || CLOUD_CONFIG.supabaseAnonKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          user_id: updated.id,
          display_name: updated.displayName,
          total_points: updated.totalPoints,
          games_won: updated.gamesWon,
          rank_title: updated.rankTitle,
        }),
      });
    } catch {
      // احتياط محلي تلقائي
    }
  }

  return updated;
}

export async function fetchSyncedLeaderboard(): Promise<{
  entries: LeaderboardEntry[];
  source: 'cloud' | 'local';
}> {
  const session = await loadAccountSession();
  let entries: LeaderboardEntry[] = DEFAULT_SEED_LEADERBOARD;
  let source: 'cloud' | 'local' = 'local';

  try {
    const rawCache = await AsyncStorage.getItem(LEADERBOARD_CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache) as LeaderboardEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        entries = parsed;
      }
    }
  } catch {
    // استخدام القائمة الافتراضية
  }

  if (isCloudConfigured()) {
    try {
      const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
      const res = await fetchWithTimeout(
        `${baseUrl}/rest/v1/nafsi_leaderboard?select=user_id,display_name,total_points,games_won,rank_title&order=total_points.desc&limit=15`,
        {
          method: 'GET',
          headers: {
            apikey: CLOUD_CONFIG.supabaseAnonKey,
            Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
          },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(rows) && rows.length > 0) {
          entries = rows.map((r) => ({
            id: String(r.user_id ?? ''),
            displayName: typeof r.display_name === 'string' ? r.display_name : 'متسابق',
            totalPoints: Number(r.total_points ?? 0),
            gamesWon: Number(r.games_won ?? 0),
            rankTitle: typeof r.rank_title === 'string' ? r.rank_title : 'طالب معرفة',
          }));
          source = 'cloud';
          await AsyncStorage.setItem(LEADERBOARD_CACHE_KEY, JSON.stringify(entries)).catch(() => undefined);
        }
      }
    } catch {
      // استمرار بالنسخة المحلية
    }
  }

  if (session) {
    const withoutMe = entries.filter((item) => item.id !== session.id);
    withoutMe.push({
      id: session.id,
      displayName: session.displayName,
      totalPoints: session.totalPoints,
      gamesWon: session.gamesWon,
      rankTitle: session.rankTitle,
      isCurrentUser: true,
    });
    entries = withoutMe.sort((a, b) => b.totalPoints - a.totalPoints);
  }

  return { entries, source };
}
