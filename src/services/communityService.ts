import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLOUD_CONFIG, isCloudConfigured } from '../config/cloudConfig';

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
    // تجاهل صامت عند امتلاء التخزين المؤقت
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

  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const response = await fetch(`${baseUrl}/rest/v1/community_posts`, {
      method: 'POST',
      headers: {
        apikey: CLOUD_CONFIG.supabaseAnonKey,
        Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        author_name: cleanAuthor,
        category,
        message: cleanMessage,
      }),
    });

    if (!response.ok) {
      const nextLocal = [localEntry, ...localPosts];
      await writeLocalCache(nextLocal);
      return {
        posts: nextLocal,
        syncedToCloud: false,
        error: 'حُفظت رسالتك محلياً وسيُمكنك إرسالها للمطور بالبريد أو المحاولة لاحقاً.',
      };
    }

    const syncedEntry: CommunityPost = { ...localEntry, syncedToCloud: true };
    const nextMerged = [syncedEntry, ...localPosts];
    await writeLocalCache(nextMerged);
    return { posts: nextMerged, syncedToCloud: true };
  } catch {
    const nextLocal = [localEntry, ...localPosts];
    await writeLocalCache(nextLocal);
    return {
      posts: nextLocal,
      syncedToCloud: false,
      error: 'أنت بدون إنترنت حالياً؛ حُفظت رسالتك على جهازك.',
    };
  }
}
