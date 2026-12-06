import { DeviceEventEmitter, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import type { PrayerKey } from '../utils/nafsiTimeEngine';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NotificationPreferences,
  getLocalDateKey,
  loadNotificationPreferences,
} from '../storage/serenityStorage';
import {
  MuezzinOptionId,
  isAdhanPlayingNow,
  loadAudioHapticsPrefs,
  playGentleAdhanTone,
  setNafsiAlertPermissionsState,
  stopActiveAdhanPlayback,
  triggerNafsiSoundAndHaptic,
} from '../utils/soundEffects';

export interface PrayerScheduleItem {
  key: PrayerKey;
  timestamp: number;
}

export interface ScheduledAlertEvent {
  id: string;
  category: 'prayer' | 'prayer_lead' | 'time_dhikr' | 'last_third' | 'harvest';
  titleAr: string;
  bodyAr: string;
  triggerAt: number;
  prayerKey?: PrayerKey;
}

const LAST_FIRED_KEY = '@nafsi/adhan_alerts_last_fired_v1';
const SCHEDULED_IDS_KEY = '@nafsi/scheduled_system_notif_ids_v1';
const ADHAN_EXTRAS_KEY = '@nafsi/adhan_volume_muezzin_v1';

export const REMINDERS_CHANNEL_ID = 'nafsi-gentle-reminders';
export const ADHAN_CHANNEL_ID = 'nafsi-adhan-alerts';
export const ADHAN_CATEGORY_ID = 'nafsi_adhan_controls';
export const STOP_ADHAN_ACTION_ID = 'stop_adhan';

const FIVE_PRAYERS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const PRAYER_LABELS_AR: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export interface AdhanAudioCustomization {
  adhanVolume: number;
  muezzinId: MuezzinOptionId;
  stopOnVolumeDown: boolean;
}

export const DEFAULT_ADHAN_CUSTOMIZATION: AdhanAudioCustomization = {
  adhanVolume: 0.7,
  muezzinId: 'raad_kurdi',
  stopOnVolumeDown: true,
};

let cachedAdhanCustomization: AdhanAudioCustomization = DEFAULT_ADHAN_CUSTOMIZATION;

export async function syncAdhanAndAlertState(
  prefsOverride?: NotificationPreferences
): Promise<NotificationPreferences> {
  const [notifPrefs, audioPrefs] = await Promise.all([
    prefsOverride ? Promise.resolve(prefsOverride) : loadNotificationPreferences(),
    loadAudioHapticsPrefs(),
  ]);
  const effectivePrefs = notifPrefs ?? DEFAULT_NOTIFICATION_PREFS;
  const anyAlertsActive =
    effectivePrefs.prayersEnabled ||
    effectivePrefs.timeLinkedDhikrEnabled ||
    effectivePrefs.lastThirdEnabled ||
    effectivePrefs.dailyHarvestReminderEnabled;

  setNafsiAlertPermissionsState({
    notificationsEnabled: anyAlertsActive,
    adhanEnabled: Boolean(effectivePrefs.prayersEnabled && audioPrefs.soundEnabled),
    soundEnabled: audioPrefs.soundEnabled,
    hapticsEnabled: audioPrefs.hapticsEnabled,
  });
  return effectivePrefs;
}

export function buildUpcomingAlertSchedule(
  prayers: PrayerScheduleItem[],
  nowTimestamp: number = Date.now(),
  prefs: NotificationPreferences = DEFAULT_NOTIFICATION_PREFS
): ScheduledAlertEvent[] {
  const events: ScheduledAlertEvent[] = [];
  const dateKey = getLocalDateKey(new Date(nowTimestamp));
  const leadMs = Math.max(0, prefs.prayerLeadMinutes) * 60 * 1000;

  if (prefs.prayersEnabled) {
    for (const prayer of prayers) {
      if (!FIVE_PRAYERS.includes(prayer.key)) continue;
      const label = PRAYER_LABELS_AR[prayer.key];
      events.push({
        id: `${dateKey}:prayer:${prayer.key}`,
        category: 'prayer',
        titleAr: `حان موعد أذان ${label}`,
        bodyAr: `جدد النية واستعد لصلاة ${label} بطمأنينة.`,
        triggerAt: prayer.timestamp,
        prayerKey: prayer.key,
      });
      if (leadMs > 0) {
        events.push({
          id: `${dateKey}:prayer_lead:${prayer.key}:${prefs.prayerLeadMinutes}`,
          category: 'prayer_lead',
          titleAr: `يقترب أذان ${label} بعد ${prefs.prayerLeadMinutes} دقائق`,
          bodyAr: 'تهيأ للوضوء والذكر بهدوء قبل دخول الوقت.',
          triggerAt: prayer.timestamp - leadMs,
          prayerKey: prayer.key,
        });
      }
    }
  }

  if (prefs.timeLinkedDhikrEnabled) {
    const fajrPrayer = prayers.find((p) => p.key === 'fajr');
    const maghribPrayer = prayers.find((p) => p.key === 'maghrib');
    if (fajrPrayer) {
      events.push({
        id: `${dateKey}:time_dhikr:morning`,
        category: 'time_dhikr',
        titleAr: 'أذكار الصباح وطمأنينة البداية',
        bodyAr: 'وقت طيب لأذكار الصباح وذكر الله.',
        triggerAt: fajrPrayer.timestamp + 15 * 60 * 1000,
      });
    }
    if (maghribPrayer) {
      events.push({
        id: `${dateKey}:time_dhikr:evening`,
        category: 'time_dhikr',
        titleAr: 'أذكار المساء وسكينة الختام',
        bodyAr: 'ابدأ مساءك بأذكار المساء والاستغفار.',
        triggerAt: maghribPrayer.timestamp + 10 * 60 * 1000,
      });
    }
  }

  if (prefs.lastThirdEnabled) {
    const fajrPrayer = prayers.find((p) => p.key === 'fajr');
    if (fajrPrayer) {
      events.push({
        id: `${dateKey}:last_third`,
        category: 'last_third',
        titleAr: 'الثلث الأخير من الليل',
        bodyAr: 'ساعة صفاء ودعاء واستغفار قبل الفجر.',
        triggerAt: fajrPrayer.timestamp - 75 * 60 * 1000,
      });
    }
  }

  if (prefs.dailyHarvestReminderEnabled) {
    const harvestDate = new Date(nowTimestamp);
    harvestDate.setHours(prefs.harvestReminderHour, 0, 0, 0);
    events.push({
      id: `${dateKey}:harvest:${prefs.harvestReminderHour}`,
      category: 'harvest',
      titleAr: 'حصاد اليوم وتأمل نفسي',
      bodyAr: 'راجع وردك اليومي وتأمل ما أنجزته بهدوء.',
      triggerAt: harvestDate.getTime(),
    });
  }

  return events
    .filter((ev) => ev.triggerAt >= nowTimestamp - 90 * 1000)
    .sort((a, b) => a.triggerAt - b.triggerAt);
}

async function readFiredMap(): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(LAST_FIRED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeFiredMap(map: Record<string, number>): Promise<void> {
  try { await AsyncStorage.setItem(LAST_FIRED_KEY, JSON.stringify(map)); } catch {}
}

let notificationChannelConfigured = false;
let activeAdhanNotifId: string | null = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensureLocalNotificationChannel(): Promise<void> {
  if (notificationChannelConfigured || Platform.OS === 'web') return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL_ID, {
        name: 'تنبيهات نفسي الهادئة',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 120, 120, 120],
        lightColor: '#2C7A7B',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        sound: null,
      });
      await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ID, {
        name: 'تنبيهات الأذان وقفل الشاشة',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 240, 140, 240],
        enableVibrate: true,
        lightColor: '#F5C451',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        showBadge: true,
        sound: null,
      });
    }
    await Notifications.setNotificationCategoryAsync(ADHAN_CATEGORY_ID, [
      {
        identifier: STOP_ADHAN_ACTION_ID,
        buttonTitle: 'إيقاف الأذان',
        options: { opensAppToForeground: false, isDestructive: true },
      },
    ]);
    notificationChannelConfigured = true;
  } catch {}
}

export async function requestLocalNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await ensureLocalNotificationChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(requested.granted || requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL);
  } catch {
    return false;
  }
}

export async function dismissActiveAdhanBanner(): Promise<void> {
  if (!activeAdhanNotifId || Platform.OS === 'web') {
    activeAdhanNotifId = null;
    return;
  }
  const currentId = activeAdhanNotifId;
  activeAdhanNotifId = null;
  try { await Notifications.dismissNotificationAsync(currentId); } catch {}
}

export function stopAdhanAndDismissBanner(): void {
  stopActiveAdhanPlayback();
  void dismissActiveAdhanBanner();
}

export async function presentNonIntrusiveAdhanAlert(
  titleAr: string,
  bodyAr: string,
  volumeLevel: number = 0.7,
  muezzinId: MuezzinOptionId = 'raad_kurdi',
  options?: { forcePreview?: boolean }
): Promise<void> {
  await playGentleAdhanTone(volumeLevel, muezzinId, { forcePreview: options?.forcePreview });
  if (Platform.OS === 'web') return;
  try {
    const granted = await requestLocalNotificationPermission();
    if (!granted) return;
    await ensureLocalNotificationChannel();
    await dismissActiveAdhanBanner();
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: titleAr,
        body: `${bodyAr} — اضغط «إيقاف الأذان» للإيقاف الفوري`,
        sound: false,
        sticky: false,
        autoDismiss: true,
        categoryIdentifier: ADHAN_CATEGORY_ID,
        data: { type: 'adhan' },
        priority: Notifications.AndroidNotificationPriority.HIGH,
        ...(Platform.OS === 'android' ? { channelId: ADHAN_CHANNEL_ID } : {}),
      },
      trigger: null,
    });
    activeAdhanNotifId = id;
  } catch {}
}

export function registerAdhanNotificationListeners(): () => void {
  if (Platform.OS === 'web') return () => undefined;
  void ensureLocalNotificationChannel();

  const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
    const actionId = response.actionIdentifier;
    const content = response.notification.request.content;
    const isAdhanNotif =
      actionId === STOP_ADHAN_ACTION_ID ||
      content.categoryIdentifier === ADHAN_CATEGORY_ID ||
      (content.data && (content.data as Record<string, unknown>).type === 'adhan');
    if (isAdhanNotif) stopAdhanAndDismissBanner();
  });

  const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
    const data = notification.request.content.data as Record<string, unknown> | undefined;
    if (data?.type === 'scheduled_prayer' && !isAdhanPlayingNow()) {
      void (async () => {
        const [prefs, audioPrefs, custom] = await Promise.all([
          syncAdhanAndAlertState(),
          loadAudioHapticsPrefs(),
          loadAdhanCustomization(),
        ]);
        if (prefs.prayersEnabled && audioPrefs.soundEnabled) {
          await playGentleAdhanTone(custom.adhanVolume, custom.muezzinId);
        }
      })();
    }
  });

  return () => {
    responseSub.remove();
    receivedSub.remove();
  };
}

export async function evaluateDueAdhanAndAlerts(
  prayers: PrayerScheduleItem[],
  nowTimestamp: number = Date.now()
): Promise<ScheduledAlertEvent | null> {
  const [prefs, audioPrefs, custom] = await Promise.all([
    syncAdhanAndAlertState(),
    loadAudioHapticsPrefs(),
    loadAdhanCustomization(),
  ]);
  const schedule = buildUpcomingAlertSchedule(prayers, nowTimestamp, prefs);
  const due = schedule.find((ev) => nowTimestamp >= ev.triggerAt && nowTimestamp - ev.triggerAt <= 2 * 60 * 1000);
  if (!due) return null;

  const firedMap = await readFiredMap();
  if (firedMap[due.id] && nowTimestamp - firedMap[due.id] < 12 * 60 * 60 * 1000) return null;

  const pruned: Record<string, number> = {};
  for (const [k, ts] of Object.entries(firedMap)) {
    if (nowTimestamp - ts < 48 * 60 * 60 * 1000) pruned[k] = ts;
  }
  pruned[due.id] = nowTimestamp;
  await writeFiredMap(pruned);

  if (due.category === 'prayer') {
    await presentNonIntrusiveAdhanAlert(due.titleAr, due.bodyAr, custom.adhanVolume, custom.muezzinId);
    if (audioPrefs.hapticsEnabled && Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
  } else if (due.category === 'prayer_lead' || due.category === 'last_third') {
    await triggerNafsiSoundAndHaptic('alert', 'night');
  } else if (due.category === 'time_dhikr') {
    await triggerNafsiSoundAndHaptic('alert', 'morning');
  } else {
    await triggerNafsiSoundAndHaptic('alert', 'journey');
  }
  return due;
}

export async function syncLocalSystemNotifications(
  prayers: PrayerScheduleItem[],
  nowTimestamp: number = Date.now(),
  prefsOverride?: NotificationPreferences
): Promise<number> {
  if (Platform.OS === 'web') return 0;
  try {
    const prefs = await syncAdhanAndAlertState(prefsOverride);
    const hasPermission = await requestLocalNotificationPermission();
    if (!hasPermission) return 0;

    await ensureLocalNotificationChannel();
    const upcoming = buildUpcomingAlertSchedule(prayers, nowTimestamp, prefs).filter(
      (ev) => ev.triggerAt > nowTimestamp + 2000
    );

    let previousMap: Record<string, string> = {};
    try {
      const raw = await AsyncStorage.getItem(SCHEDULED_IDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') previousMap = parsed;
      }
    } catch { previousMap = {}; }

    for (const oldId of Object.values(previousMap)) {
      try { await Notifications.cancelScheduledNotificationAsync(oldId); } catch {}
    }

    const nextMap: Record<string, string> = {};
    for (const ev of upcoming.slice(0, 24)) {
      const isPrayerAlert = ev.category === 'prayer';
      try {
        const systemId = await Notifications.scheduleNotificationAsync({
          content: {
            title: ev.titleAr,
            body: isPrayerAlert ? `${ev.bodyAr} — اضغط «إيقاف الأذان» عند الرغبة` : ev.bodyAr,
            sound: false,
            categoryIdentifier: isPrayerAlert ? ADHAN_CATEGORY_ID : undefined,
            data: { type: isPrayerAlert ? 'scheduled_prayer' : ev.category, prayerKey: ev.prayerKey },
            priority: isPrayerAlert ? Notifications.AndroidNotificationPriority.HIGH : Notifications.AndroidNotificationPriority.DEFAULT,
            ...(Platform.OS === 'android' ? { channelId: isPrayerAlert ? ADHAN_CHANNEL_ID : REMINDERS_CHANNEL_ID } : {}),
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(ev.triggerAt) },
        });
        nextMap[ev.id] = systemId;
      } catch {}
    }

    try { await AsyncStorage.setItem(SCHEDULED_IDS_KEY, JSON.stringify(nextMap)); } catch {}
    return Object.keys(nextMap).length;
  } catch {
    return 0;
  }
}

export async function loadAdhanCustomization(): Promise<AdhanAudioCustomization> {
  try {
    const raw = await AsyncStorage.getItem(ADHAN_EXTRAS_KEY);
    if (!raw) {
      cachedAdhanCustomization = DEFAULT_ADHAN_CUSTOMIZATION;
      return DEFAULT_ADHAN_CUSTOMIZATION;
    }
    const parsed = JSON.parse(raw) as Partial<AdhanAudioCustomization>;
    const validMuezzins = ['haram_calm', 'fajr_sakin', 'madinah_soft', 'tasbih_gentle'] as const;
    const loaded: AdhanAudioCustomization = {
      adhanVolume: typeof parsed.adhanVolume === 'number' ? Math.max(0.1, Math.min(1, parsed.adhanVolume)) : DEFAULT_ADHAN_CUSTOMIZATION.adhanVolume,
      muezzinId: parsed.muezzinId && (validMuezzins as readonly string[]).includes(parsed.muezzinId) ? parsed.muezzinId : DEFAULT_ADHAN_CUSTOMIZATION.muezzinId,
      stopOnVolumeDown: typeof parsed.stopOnVolumeDown === 'boolean' ? parsed.stopOnVolumeDown : DEFAULT_ADHAN_CUSTOMIZATION.stopOnVolumeDown,
    };
    cachedAdhanCustomization = loaded;
    return loaded;
  } catch {
    cachedAdhanCustomization = DEFAULT_ADHAN_CUSTOMIZATION;
    return DEFAULT_ADHAN_CUSTOMIZATION;
  }
}

export async function saveAdhanCustomization(next: AdhanAudioCustomization): Promise<void> {
  const normalized: AdhanAudioCustomization = {
    adhanVolume: Math.max(0.1, Math.min(1, Number(next.adhanVolume.toFixed(2)))),
    muezzinId: next.muezzinId,
    stopOnVolumeDown: next.stopOnVolumeDown,
  };
  cachedAdhanCustomization = normalized;
  try { await AsyncStorage.setItem(ADHAN_EXTRAS_KEY, JSON.stringify(normalized)); } catch {}
}

export function startVolumeDownAdhanWatcher(onStopAdhan: () => void): () => void {
  void loadAdhanCustomization();
  const stopBecauseVolumeDown = (): void => {
    if (!isAdhanPlayingNow() || !cachedAdhanCustomization.stopOnVolumeDown) return;
    stopAdhanAndDismissBanner();
    onStopAdhan();
  };

  let lastObservedNativeVol: number | null = null;
  const nativeEventNames = ['onVolumeDown', 'VolumeDown', 'hardwareVolumeDown', 'volume_down', 'VolumeChanged'];
  const nativeSubs = nativeEventNames.map((eventName) =>
    DeviceEventEmitter.addListener(eventName, (payload?: { volume?: number; direction?: string }) => {
      if (!isAdhanPlayingNow() || !cachedAdhanCustomization.stopOnVolumeDown) {
        lastObservedNativeVol = null;
        return;
      }
      if (eventName === 'VolumeChanged') {
        if (payload?.direction === 'down') { stopBecauseVolumeDown(); return; }
        if (typeof payload?.volume === 'number') {
          if (lastObservedNativeVol !== null && payload.volume < lastObservedNativeVol) {
            lastObservedNativeVol = payload.volume;
            stopBecauseVolumeDown();
          } else {
            lastObservedNativeVol = payload.volume;
          }
        }
        return;
      }
      stopBecauseVolumeDown();
    })
  );

  let webKeyListener: ((e: KeyboardEvent) => void) | null = null;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    webKeyListener = (e: KeyboardEvent) => {
      if (e.key === 'AudioVolumeDown' || e.key === 'VolumeDown') stopBecauseVolumeDown();
    };
    window.addEventListener('keydown', webKeyListener);
  }

  let lastGlobalVol: number | null = null;
  const globalVolTimer = setInterval(() => {
    if (!isAdhanPlayingNow() || !cachedAdhanCustomization.stopOnVolumeDown) {
      lastGlobalVol = null;
      lastObservedNativeVol = null;
      return;
    }
    if (typeof globalThis !== 'undefined') {
      const g = globalThis as unknown as { __nafsiCurrentVol?: number };
      if (typeof g.__nafsiCurrentVol === 'number') {
        if (lastGlobalVol !== null && g.__nafsiCurrentVol < lastGlobalVol) {
          lastGlobalVol = g.__nafsiCurrentVol;
          stopBecauseVolumeDown();
        } else {
          lastGlobalVol = g.__nafsiCurrentVol;
        }
      }
    }
  }, 250);

  return () => {
    clearInterval(globalVolTimer);
    for (const sub of nativeSubs) sub.remove();
    if (webKeyListener && Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('keydown', webKeyListener);
    }
  };
}
