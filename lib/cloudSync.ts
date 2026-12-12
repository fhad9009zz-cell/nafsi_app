import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { withAuthTimeout } from '@/lib/authHelpers';
import { applySnapshotToLocalStores, captureLocalSyncSnapshot, mergeCloudSnapshots, type CloudSyncSnapshot } from '@/lib/cloudSyncMerge';
import { supabase } from '@/lib/supabase';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useFastingStore } from '@/store/useFastingStore';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { usePrayerStreakStore } from '@/store/usePrayerStreakStore';
import { useQuranStore } from '@/store/useQuranStore';

const SYNC_META_KEY = 'nafsi_cloud_sync_meta_v1';
const AUTO_SYNC_DEBOUNCE_MS = 20_000;

interface SyncMeta { lastSyncedAtIso: string | null; lastSyncedHash: string | null; lastUserId: string | null; }
export interface CloudSyncResult { ok: boolean; statusTextAr: string; syncedAtIso: string | null; }

let isApplyingRemote = false;
let dirtySinceChange = false;
let lastLocalMutationMs = 0;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let inFlightSync: Promise<CloudSyncResult> | null = null;
let authUserIdProvider: () => string | null = () => null;

export function registerCloudSyncUserProvider(provider: () => string | null): void {
  authUserIdProvider = provider;
}

function hashSnapshot(s: CloudSyncSnapshot): string {
  const str = JSON.stringify({ ...s, clientUpdatedAtMs: 0 });
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}

async function readMeta(): Promise<SyncMeta> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_META_KEY);
    if (raw) return JSON.parse(raw) as SyncMeta;
  } catch {}
  return { lastSyncedAtIso: null, lastSyncedHash: null, lastUserId: null };
}

export async function syncUserProgressWithCloudAsync(userId: string, force = false): Promise<CloudSyncResult> {
  if (!userId) return { ok: false, statusTextAr: 'سجّل دخولك أولاً لتفعيل المزامنة.', syncedAtIso: null };
  if (inFlightSync) return inFlightSync;
  inFlightSync = (async (): Promise<CloudSyncResult> => {
    try {
      const meta = await readMeta();
      const localSnap = captureLocalSyncSnapshot(lastLocalMutationMs || (meta.lastUserId === userId ? 0 : Date.now()));
      const { data: row, error: fetchErr } = await withAuthTimeout(
        Promise.resolve(supabase.from('user_sync_state').select('state_json, client_updated_at').eq('user_id', userId).maybeSingle()),
        8000
      );
      if (fetchErr) {
        const msg = fetchErr.code === '42P01' || fetchErr.code === 'PGRST205' ? 'جدول المزامنة غير مفعّل بعد على Supabase.' : 'تعذر الاتصال بالسحابة حالياً؛ التقدم محفوظ محلياً.';
        return { ok: false, statusTextAr: msg, syncedAtIso: meta.lastSyncedAtIso };
      }
      const remoteSnap = (row?.state_json && typeof row.state_json === 'object' ? row.state_json : null) as CloudSyncSnapshot | null;
      const merged = mergeCloudSnapshots(localSnap, remoteSnap);
      const localHash = hashSnapshot(localSnap);
      const mergedHash = hashSnapshot(merged);
      const remoteHash = remoteSnap ? hashSnapshot(remoteSnap) : null;

      if (remoteSnap && mergedHash !== localHash) {
        isApplyingRemote = true;
        try { applySnapshotToLocalStores(merged); } finally { isApplyingRemote = false; }
      }
      if (!remoteSnap || mergedHash !== remoteHash || force) {
        const nowIso = new Date().toISOString();
        const { error: upErr } = await withAuthTimeout(
          Promise.resolve(supabase.from('user_sync_state').upsert({ user_id: userId, schema_version: 1, state_json: merged, client_updated_at: new Date(merged.clientUpdatedAtMs).toISOString(), updated_at: nowIso }, { onConflict: 'user_id' })),
          8000
        );
        if (upErr) return { ok: false, statusTextAr: 'تعذر رفع التحديث السحابي حالياً؛ سيُعاد لاحقاً.', syncedAtIso: meta.lastSyncedAtIso };
        dirtySinceChange = false;
        await AsyncStorage.setItem(SYNC_META_KEY, JSON.stringify({ lastSyncedAtIso: nowIso, lastSyncedHash: mergedHash, lastUserId: userId })).catch(() => {});
        return { ok: true, statusTextAr: 'تمت مزامنة تقدمك وإعداداتك مع السحابة ✓', syncedAtIso: nowIso };
      }
      dirtySinceChange = false;
      const keptIso = meta.lastSyncedAtIso ?? new Date().toISOString();
      await AsyncStorage.setItem(SYNC_META_KEY, JSON.stringify({ lastSyncedAtIso: keptIso, lastSyncedHash: mergedHash, lastUserId: userId })).catch(() => {});
      return { ok: true, statusTextAr: 'بياناتك متزامنة ومحدّثة ✓', syncedAtIso: keptIso };
    } catch {
      return { ok: false, statusTextAr: 'تعذر إتمام المزامنة؛ التقدم محفوظ بأمان على جهازك.', syncedAtIso: null };
    } finally {
      inFlightSync = null;
    }
  })();
  return inFlightSync;
}

export function scheduleCloudSyncDebounced(): void {
  if (debounceTimer !== null) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    const uid = authUserIdProvider();
    if (uid && dirtySinceChange) void syncUserProgressWithCloudAsync(uid);
  }, AUTO_SYNC_DEBOUNCE_MS);
}

export async function flushCloudSyncIfNeededAsync(): Promise<void> {
  if (debounceTimer !== null) { clearTimeout(debounceTimer); debounceTimer = null; }
  const uid = authUserIdProvider();
  if (uid && dirtySinceChange) await syncUserProgressWithCloudAsync(uid);
}

export function startCloudSyncWatchers(): () => void {
  const markDirty = () => {
    if (isApplyingRemote) return;
    dirtySinceChange = true;
    lastLocalMutationMs = Date.now();
    if (authUserIdProvider()) scheduleCloudSyncDebounced();
  };
  const unsubs = [
    useQuranStore.subscribe(markDirty), useDhikrStore.subscribe(markDirty),
    useNafsiStore.subscribe(markDirty), useFastingStore.subscribe(markDirty),
    useMajalisStatsStore.subscribe(markDirty), useAppPrefsStore.subscribe(markDirty), usePrayerStreakStore.subscribe(markDirty),
  ];
  const appSub = Platform.OS !== 'web' ? AppState.addEventListener('change', (st) => {
    if (st === 'background' || st === 'inactive') void flushCloudSyncIfNeededAsync();
  }) : null;
  return () => {
    if (debounceTimer !== null) { clearTimeout(debounceTimer); debounceTimer = null; }
    unsubs.forEach((u) => u());
    appSub?.remove();
  };
}
