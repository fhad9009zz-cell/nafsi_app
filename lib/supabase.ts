import 'react-native-url-polyfill/auto';
import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { SUPABASE_CONFIG } from '@/constants/config';
import { LargeSecureStore } from '@/lib/largeSecureStore';

const SUPABASE_FETCH_TIMEOUT_MS = 15_000;
const nafsiSecureStorage = new LargeSecureStore();

const fetchWithTimeout = async (
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> => {
  const controller = new AbortController();
  const existing = init?.signal;
  const onAbort = () => controller.abort();
  if (existing) {
    if (existing.aborted) controller.abort();
    else existing.addEventListener('abort', onAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), SUPABASE_FETCH_TIMEOUT_MS);
  try {
    const reqInput = (
      typeof URL !== 'undefined' && input instanceof URL ? input.toString() : input
    ) as Parameters<typeof fetch>[0];
    return await fetch(reqInput, {
      ...init,
      signal: controller.signal,
    } as Parameters<typeof fetch>[1]);
  } finally {
    clearTimeout(timer);
    if (existing) existing.removeEventListener('abort', onAbort);
  }
};

export const supabase = createClient(
  SUPABASE_CONFIG.url,
  SUPABASE_CONFIG.publishableKey,
  {
    auth: {
      storage: nafsiSecureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
      flowType: 'pkce',
      ...(Platform.OS !== 'web' ? { lock: processLock } : {}),
    },
    global: { fetch: fetchWithTimeout },
    realtime: { params: { eventsPerSecond: 10 } },
  }
);

const g = globalThis as typeof globalThis & { __nafsiAppStateAuthBound?: boolean };
if (Platform.OS !== 'web' && !g.__nafsiAppStateAuthBound) {
  g.__nafsiAppStateAuthBound = true;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
