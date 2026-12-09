import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';
import { Platform } from 'react-native';

const TAG = 'nafsi-quran-reader';
export function useQuranKeepAwake(enabled: boolean): void {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (enabled) {
      void activateKeepAwakeAsync(TAG).catch(() => {});
      return () => { void deactivateKeepAwake(TAG).catch(() => {}); };
    }
    void deactivateKeepAwake(TAG).catch(() => {});
    return undefined;
  }, [enabled]);
}
