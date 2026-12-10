import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupportedStorage } from '@supabase/supabase-js';
import {
  AESEncryptionKey,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY_PREFIX = 'nafsi.sec.k1.';
const DATA_PREFIX = 'nafsi.sec.d1.';
const memoryFallback = new Map<string, string>();

export class LargeSecureStore implements SupportedStorage {
  private async getOrCreateKey(storageKey: string): Promise<AESEncryptionKey> {
    const existingHex = await SecureStore.getItemAsync(`${KEY_PREFIX}${storageKey}`);
    if (existingHex) {
      try {
        return await AESEncryptionKey.import(existingHex, 'hex');
      } catch {
        await Promise.allSettled([
          SecureStore.deleteItemAsync(`${KEY_PREFIX}${storageKey}`),
          AsyncStorage.removeItem(`${DATA_PREFIX}${storageKey}`),
        ]);
      }
    }
    const generated = await AESEncryptionKey.generate();
    const hex = await generated.encoded('hex');
    await SecureStore.setItemAsync(`${KEY_PREFIX}${storageKey}`, hex);
    return generated;
  }

  async getItem(key: string): Promise<string | null> {
    let stage: 'read' | 'decrypt' = 'read';
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) return window.localStorage.getItem(key);
        return memoryFallback.get(key) ?? null;
      }
      const combinedB64 = await AsyncStorage.getItem(`${DATA_PREFIX}${key}`);
      if (!combinedB64) return memoryFallback.get(key) ?? null;
      const keyHex = await SecureStore.getItemAsync(`${KEY_PREFIX}${key}`);
      if (!keyHex) {
        await AsyncStorage.removeItem(`${DATA_PREFIX}${key}`).catch(() => {});
        return memoryFallback.get(key) ?? null;
      }
      stage = 'decrypt';
      const aesKey = await AESEncryptionKey.import(keyHex, 'hex');
      const sealed = AESSealedData.fromCombined(combinedB64);
      const plainBytes = await aesDecryptAsync(sealed, aesKey);
      return new TextDecoder().decode(plainBytes).replace(/\0+$/, '');
    } catch {
      if (stage === 'decrypt') await this.removeItem(key);
      return memoryFallback.get(key) ?? null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value);
          return;
        }
        memoryFallback.set(key, value);
        return;
      }
      const aesKey = await this.getOrCreateKey(key);
      const plainBytes = new TextEncoder().encode(value);
      const sealed = await aesEncryptAsync(plainBytes, aesKey);
      await AsyncStorage.setItem(`${DATA_PREFIX}${key}`, await sealed.combined('base64'));
      memoryFallback.delete(key);
    } catch {
      memoryFallback.set(key, value);
    }
  }

  async removeItem(key: string): Promise<void> {
    memoryFallback.delete(key);
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) window.localStorage.removeItem(key);
        return;
      }
      await Promise.allSettled([
        AsyncStorage.removeItem(`${DATA_PREFIX}${key}`),
        SecureStore.deleteItemAsync(`${KEY_PREFIX}${key}`),
      ]);
    } catch {
      // تجاهل آمن عند التنظيف
    }
  }
}
