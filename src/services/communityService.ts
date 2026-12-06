import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CLOUD_CONFIG,
  NAFSI_ADMIN_EMAILS,
  isCloudConfigured,
} from '../config/cloudConfig';
import { enqueueOutboxTask } from './cloudOutboxService';

export type PostCategory = 'reflection' | 'suggestion' | 'support';

export interface CommunityPost {
  id: string;
  authorName: string;
  category: PostCategory;
  message: string;
  createdAt: string;
  syncedToCloud: boolean;
}

const COMMUNITY_CACHE_KEY = '@nafsi/community_posts_v1';
const MUTED_USERS_STORAGE_KEY = '@nafsi/muted_chat_users_v1';
const DEVICE_ID_STORAGE_KEY = '@nafsi/device_install_id_v1';

function isValidCategory(value: unknown): value is PostCategory {
  return value === 'reflection' || value === 'suggestion' || value === 'support';
}

function isValidPost(candidate: unknown): candidate is CommunityPost {
  if (typeof candidate !== 'object' || candidate === null) {
    return false;
  }
  const r = candidate as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.authorName === 'string' &&
    isValidCategory(r.category) &&
    typeof r.message === 'string' &&
    typeof r.createdAt === 'string' &&
    typeof r.syncedToCloud === 'boolean'
  );
}

async function readLocalCache(): Promise<CommunityPost[]> {
  try {
    const raw = await AsyncStorage.getItem(COMMUNITY_CACHE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidPost);
  } catch {
    return [];
  }
}

async function writeLocalCache(posts: CommunityPost[]): Promise<void> {
  try {
    await AsyncStorage.setItem(COMMUNITY_CACHE_KEY, JSON.stringify(posts.slice(0, 60)));
  } catch {
    // تجاهل صامت
  }
}

export async function getOrCreateDeviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim().length > 4) {
      return existing;
    }
    const created = `nafsi-dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return 'nafsi-dev-fallback';
  }
}

export async function checkDeviceBanStatus(): Promise<{
  banned: boolean;
  reason?: string;
  deviceId: string;
}> {
  const deviceId = await getOrCreateDeviceId();
  if (!isCloudConfigured()) {
    return { banned: false, deviceId };
  }
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(
      `${baseUrl}/rest/v1/banned_devices?device_id=eq.${encodeURIComponent(deviceId)}&select=device_id,reason&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );
    if (!res.ok) {
      return { banned: false, deviceId };
    }
    const rows = (await res.json()) as Array<{ device_id?: string; reason?: string }>;
    if (Array.isArray(rows) && rows.length > 0) {
      return {
        banned: true,
        reason: typeof rows[0].reason === 'string' && rows[0].reason.trim()
          ? rows[0].reason
          : 'تم تقييد هذا الجهاز من النشر من قبل الإدارة.',
        deviceId,
      };
    }
    return { banned: false, deviceId };
  } catch {
    return { banned: false, deviceId };
  }
}

export async function fetchCommunityPosts(): Promise<{
  posts: CommunityPost[];
  source: 'cloud' | 'local';
  error?: string;
}> {
  const localPosts = await readLocalCache();
  if (!isCloudConfigured()) {
    return { posts: localPosts, source: 'local' };
  }

  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const response = await fetch(
      `${baseUrl}/rest/v1/community_posts?select=id,author_name,category,message,created_at&order=created_at.desc&limit=50`,
      {
        method: 'GET',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );

    if (!response.ok) {
      return {
        posts: localPosts,
        source: 'local',
        error: 'تعذّر الاتصال بالخادم السحابي الآن؛ تم عرض النسخة المحفوظة على جهازك.',
      };
    }

    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) {
      return { posts: localPosts, source: 'local' };
    }

    const cloudPosts: CommunityPost[] = rows
      .filter((row): row is Record<string, unknown> => typeof row === 'object' && row !== null)
      .map((row) => ({
        id: String(row.id ?? `${Date.now()}`),
        authorName: typeof row.author_name === 'string' ? row.author_name : 'مسلم',
        category: isValidCategory(row.category) ? row.category : 'reflection',
        message: typeof row.message === 'string' ? row.message : '',
        createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
        syncedToCloud: true,
      }))
      .filter((p) => p.message.trim().length > 0);

    await writeLocalCache(cloudPosts);
    return { posts: cloudPosts, source: 'cloud' };
  } catch {
    return {
      posts: localPosts,
      source: 'local',
      error: 'لا يوجد اتصال بالإنترنت؛ تم عرض المحفوظات المحلية بنجاح.',
    };
  }
}

export async function submitCommunityPost(
  authorName: string,
  category: PostCategory,
  message: string
): Promise<{
  posts: CommunityPost[];
  syncedToCloud: boolean;
  error?: string;
}> {
  const cleanAuthor = authorName.trim() || 'مستخدم نفسي';
  const cleanMessage = message.trim();
  const localPosts = await readLocalCache();

  if (isChatParticipantMuted(cleanAuthor)) {
    return {
      posts: localPosts,
      syncedToCloud: false,
      error: 'هذا الاسم مكتوم حالياً في المجلس ولا يمكنه إرسال مشاركات جديدة.',
    };
  }

  const banCheck = await checkDeviceBanStatus();
  if (banCheck.banned) {
    return {
      posts: localPosts,
      syncedToCloud: false,
      error: banCheck.reason || 'هذا الجهاز محظور من النشر حالياً.',
    };
  }

  const localEntry: CommunityPost = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    authorName: cleanAuthor,
    category,
    message: cleanMessage,
    createdAt: new Date().toISOString(),
    syncedToCloud: false,
  };

  if (!isCloudConfigured()) {
    const nextLocal = [localEntry, ...localPosts];
    await writeLocalCache(nextLocal);
    return { posts: nextLocal, syncedToCloud: false };
  }

  const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
  const endpoint = `${baseUrl}/rest/v1/community_posts`;
  const headers = {
    apikey: CLOUD_CONFIG.supabaseAnonKey,
    Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
  const body = JSON.stringify({
    author_name: cleanAuthor,
    category,
    message: cleanMessage,
  });

  try {
    const response = await fetch(endpoint, { method: 'POST', headers, body });

    if (!response.ok) {
      await enqueueOutboxTask({ endpoint, method: 'POST', headers, body });
      const nextLocal = [localEntry, ...localPosts];
      await writeLocalCache(nextLocal);
      return {
        posts: nextLocal,
        syncedToCloud: false,
        error: 'حُفظت رسالتك محلياً في الطابور وستُرفع تلقائياً عند استقرار الاتصال.',
      };
    }

    const syncedEntry: CommunityPost = { ...localEntry, syncedToCloud: true };
    const nextMerged = [syncedEntry, ...localPosts];
    await writeLocalCache(nextMerged);
    return { posts: nextMerged, syncedToCloud: true };
  } catch {
    await enqueueOutboxTask({ endpoint, method: 'POST', headers, body });
    const nextLocal = [localEntry, ...localPosts];
    await writeLocalCache(nextLocal);
    return {
      posts: nextLocal,
      syncedToCloud: false,
      error: 'أنت بدون إنترنت حالياً؛ حُفظت رسالتك وستُرسل تلقائياً عند عودة الشبكة.',
    };
  }
}

export async function deleteCommunityPostByModerator(
  postId: string,
  actorEmailOrRole?: string | null,
  accessToken?: string
): Promise<{ ok: boolean; posts: CommunityPost[]; error?: string }> {
  const localPosts = await readLocalCache();
  if (!canModerateCommunityChat(actorEmailOrRole)) {
    return { ok: false, posts: localPosts, error: 'ليست لديك صلاحية حذف المشاركات.' };
  }

  const filtered = localPosts.filter((p) => p.id !== postId);
  await writeLocalCache(filtered);

  if (!postId.startsWith('local-') && isCloudConfigured()) {
    try {
      const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
      const res = await fetch(
        `${baseUrl}/rest/v1/community_posts?id=eq.${encodeURIComponent(postId)}`,
        {
          method: 'DELETE',
          headers: {
            apikey: CLOUD_CONFIG.supabaseAnonKey,
            Authorization: `Bearer ${accessToken || CLOUD_CONFIG.supabaseAnonKey}`,
          },
        }
      );
      if (!res.ok) {
        return {
          ok: false,
          posts: filtered,
          error: 'أُزيلت محلياً؛ تأكد من صلاحية الجلسة لحذفها من السحابة.',
        };
      }
    } catch {
      return { ok: false, posts: filtered, error: 'تعذر حذف المشاركة سحابياً لضعف الشبكة.' };
    }
  }

  return { ok: true, posts: filtered };
}

export async function banDeviceByModerator(
  targetDeviceId: string,
  reason: string,
  actorEmailOrRole?: string | null,
  accessToken?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!canModerateCommunityChat(actorEmailOrRole)) {
    return { ok: false, error: 'ليست لديك صلاحية حظر الأجهزة.' };
  }
  const cleanId = targetDeviceId.trim();
  if (!cleanId) {
    return { ok: false, error: 'معرف الجهاز غير صالح.' };
  }
  if (!isCloudConfigured()) {
    return { ok: false, error: 'السحابة غير مفعلة.' };
  }
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/rest/v1/banned_devices`, {
      method: 'POST',
      headers: {
        apikey: CLOUD_CONFIG.supabaseAnonKey,
        Authorization: `Bearer ${accessToken || CLOUD_CONFIG.supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        device_id: cleanId,
        reason: reason.trim() || 'مخالفة ضوابط المجلس',
      }),
    });
    if (!res.ok) {
      return { ok: false, error: 'تعذر تسجيل الحظر في السحابة؛ تأكد من تسجيل الدخول الإداري.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالسحابة لتنفيذ الحظر.' };
  }
}

const MODERATOR_IDENTITIES = new Set<string>([
  'owner',
  'moderator',
  ...NAFSI_ADMIN_EMAILS.map((e) => e.toLowerCase()),
]);

const MUTED_CHAT_USERS = new Set<string>();

function persistMutedUsers(): void {
  void AsyncStorage.setItem(
    MUTED_USERS_STORAGE_KEY,
    JSON.stringify(Array.from(MUTED_CHAT_USERS))
  ).catch(() => undefined);
}

export async function hydrateMutedParticipants(): Promise<Record<string, boolean>> {
  try {
    const raw = await AsyncStorage.getItem(MUTED_USERS_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return {};
    }
    const map: Record<string, boolean> = {};
    for (const item of parsed) {
      if (typeof item === 'string' && item.trim()) {
        MUTED_CHAT_USERS.add(item.trim());
        map[item.trim()] = true;
      }
    }
    return map;
  } catch {
    return {};
  }
}

export function canModerateCommunityChat(
  actorEmailOrRole?: string | null,
  staffRole?: 'owner' | 'moderator' | null
): boolean {
  if (staffRole === 'owner' || staffRole === 'moderator') {
    return true;
  }
  const actor = String(actorEmailOrRole ?? '').trim().toLowerCase();
  if (!actor) return false;
  return MODERATOR_IDENTITIES.has(actor);
}

export function muteChatParticipant(
  targetUserId: string,
  actorEmailOrRole?: string | null,
  staffRole?: 'owner' | 'moderator' | null
): boolean {
  const cleanTarget = String(targetUserId ?? '').trim();
  if (!cleanTarget || !canModerateCommunityChat(actorEmailOrRole, staffRole)) return false;
  MUTED_CHAT_USERS.add(cleanTarget);
  persistMutedUsers();
  return true;
}

export function unmuteChatParticipant(
  targetUserId: string,
  actorEmailOrRole?: string | null,
  staffRole?: 'owner' | 'moderator' | null
): boolean {
  const cleanTarget = String(targetUserId ?? '').trim();
  if (!cleanTarget || !canModerateCommunityChat(actorEmailOrRole, staffRole)) return false;
  const removed = MUTED_CHAT_USERS.delete(cleanTarget);
  persistMutedUsers();
  return removed;
}

export function isChatParticipantMuted(targetUserId: string): boolean {
  const cleanTarget = String(targetUserId ?? '').trim();
  if (!cleanTarget) return false;
  return MUTED_CHAT_USERS.has(cleanTarget);
}
