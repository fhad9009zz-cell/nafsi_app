import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured =
  SUPABASE_URL.startsWith('https://') && SUPABASE_ANON_KEY.length > 20;

export const supabase = createClient(
  isSupabaseConfigured ? SUPABASE_URL : 'https://offline-placeholder.supabase.co',
  isSupabaseConfigured ? SUPABASE_ANON_KEY : 'offline-placeholder-anon-key',
  {
    auth: {
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: isSupabaseConfigured,
      persistSession: isSupabaseConfigured,
      detectSessionInUrl: Platform.OS === 'web' && isSupabaseConfigured,
    },
    realtime: {
      worker: Platform.OS === 'web',
      heartbeatIntervalMs: 25000,
      heartbeatCallback: (status) => {
        if (status === 'disconnected' && isSupabaseConfigured) {
          supabase.realtime.connect();
        }
      },
    },
  }
);

let appStateBound = false;

export function bindSupabaseLifecycle(): () => void {
  if (!isSupabaseConfigured || appStateBound || Platform.OS === 'web') {
    return () => {};
  }
  appStateBound = true;

  const subscription = AppState.addEventListener('change', (nextState) => {
    if (nextState === 'active') {
      void supabase.auth.startAutoRefresh();
      supabase.realtime.connect();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });

  return () => {
    subscription.remove();
    appStateBound = false;
  };
}
