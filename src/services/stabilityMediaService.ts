import { Platform } from 'react-native';

export interface MediaAndNotificationStatus {
  notificationsPermissionGranted: boolean;
  adhanEnabled: boolean;
  soundEnabled: boolean;
  platform: string;
}

interface DynamicNotificationsModule {
  getPermissionsAsync?: () => Promise<{ status?: string }>;
  requestPermissionsAsync?: () => Promise<{ status?: string }>;
}

let adhanAlertEnabled = true;
let soundEffectsEnabled = true;

async function loadOptionalNotificationsModule(): Promise<DynamicNotificationsModule | null> {
  try {
    const loader = new Function('modName', 'return import(modName);') as (
      modName: string
    ) => Promise<DynamicNotificationsModule>;
    return await loader('expo-notifications');
  } catch {
    return null;
  }
}

export async function ensureNotificationAndMediaPermissions(): Promise<MediaAndNotificationStatus> {
  let granted = true;

  try {
    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      const notifModule = await loadOptionalNotificationsModule();
      if (notifModule && typeof notifModule.getPermissionsAsync === 'function') {
        const current = await notifModule.getPermissionsAsync();
        if (current?.status !== 'granted' && typeof notifModule.requestPermissionsAsync === 'function') {
          const requested = await notifModule.requestPermissionsAsync();
          granted = requested?.status === 'granted';
        } else {
          granted = current?.status === 'granted';
        }
      }
    }
  } catch {
    granted = true;
  }

  return {
    notificationsPermissionGranted: granted,
    adhanEnabled: adhanAlertEnabled,
    soundEnabled: soundEffectsEnabled,
    platform: Platform.OS,
  };
}

export function setAdhanAndSoundPreferences(options: {
  adhanEnabled?: boolean;
  soundEnabled?: boolean;
}): MediaAndNotificationStatus {
  if (typeof options.adhanEnabled === 'boolean') {
    adhanAlertEnabled = options.adhanEnabled;
  }
  if (typeof options.soundEnabled === 'boolean') {
    soundEffectsEnabled = options.soundEnabled;
  }
  return {
    notificationsPermissionGranted: true,
    adhanEnabled: adhanAlertEnabled,
    soundEnabled: soundEffectsEnabled,
    platform: Platform.OS,
  };
}

export async function triggerSafeAdhanOrAlert(
  kind: 'adhan' | 'notification' | 'sound'
): Promise<boolean> {
  try {
    if (kind === 'adhan' && !adhanAlertEnabled) {
      return false;
    }
    if (kind === 'sound' && !soundEffectsEnabled) {
      return false;
    }
    if (Platform.OS === 'web') {
      return true;
    }
    const haptics = await import('expo-haptics').catch(() => null);
    if (haptics?.notificationAsync) {
      await haptics.notificationAsync(haptics.NotificationFeedbackType.Success);
    }
    return true;
  } catch {
    return false;
  }
}
