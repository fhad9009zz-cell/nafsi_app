import 'react-native-url-polyfill/auto';
import { createClient, processLock } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { SUPABASE_CONFIG } from '@/constants/config';
import { LargeSecureStore } from '@/lib/largeSecureStore';

const nafsiSecureStorage = new LargeSecureStore();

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
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);
