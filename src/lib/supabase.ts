import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { CLOUD_CONFIG, NAFSI_CLOUD_TABLES } from '../config/cloudConfig';

const DEVICE_ID_STORAGE_KEY = '@nafsi/device_install_id_v1';

const ssrSafeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return null;
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

export const supabase = createClient(
  CLOUD_CONFIG.supabaseUrl,
  CLOUD_CONFIG.supabaseAnonKey,
  {
    auth: {
      storage: ssrSafeStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  }
);

export function bindSupabaseAppStateRefresh(): () => void {
  if (Platform.OS === 'web') {
    return () => undefined;
  }
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });
  return () => {
    subscription.remove();
  };
}

export async function getOrCreateInstallDeviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim().length > 4) {
      return existing.trim();
    }
    const created = `nafsi-dev-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return 'nafsi-dev-fallback';
  }
}

export async function checkDeviceBannedInCloud(
  deviceId: string
): Promise<{ banned: boolean; reason: string }> {
  try {
    const { data, error } = await supabase
      .from(NAFSI_CLOUD_TABLES.bannedDevices)
      .select('device_id, reason')
      .eq('device_id', deviceId)
      .limit(1);

    if (error || !data || data.length === 0) {
      return { banned: false, reason: '' };
    }
    const row = data[0] as { reason?: string | null };
    return {
      banned: true,
      reason:
        typeof row.reason === 'string' && row.reason.trim().length > 0
          ? row.reason.trim()
          : 'تم تقييد هذا الجهاز من الدخول إلى الخدمات المشتركة.',
    };
  } catch {
    return { banned: false, reason: '' };
  }
}
