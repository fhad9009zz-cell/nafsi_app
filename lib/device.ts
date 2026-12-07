import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = 'nafsi_secure_device_id_v1';

function generateUuidV4(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export async function getOrCreateDeviceId(): Promise<string> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        const existing = window.localStorage.getItem(DEVICE_ID_KEY);
        if (existing && existing.length >= 16) {
          return existing;
        }
        const generated = generateUuidV4();
        window.localStorage.setItem(DEVICE_ID_KEY, generated);
        return generated;
      }
      return generateUuidV4();
    }

    const secureExisting = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    if (secureExisting && secureExisting.length >= 16) {
      return secureExisting;
    }

    const asyncBackup = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (asyncBackup && asyncBackup.length >= 16) {
      await SecureStore.setItemAsync(DEVICE_ID_KEY, asyncBackup).catch(() => {});
      return asyncBackup;
    }

    const newDeviceId = generateUuidV4();
    await SecureStore.setItemAsync(DEVICE_ID_KEY, newDeviceId).catch(async () => {
      await AsyncStorage.setItem(DEVICE_ID_KEY, newDeviceId);
    });
    return newDeviceId;
  } catch {
    return generateUuidV4();
  }
}
