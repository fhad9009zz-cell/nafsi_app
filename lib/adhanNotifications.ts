import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { computePropheticDaySnapshot } from '@/lib/propheticTimeEngine';
import type { MuezzinChoice } from '@/store/useAppPrefsStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const MUEZZIN_CHANNEL_MAP: Record<
  MuezzinChoice,
  { channelId: string; soundFile: string; labelAr: string }
> = {
  makkah: {
    channelId: 'nafsi_adhan_makkah_v2',
    soundFile: 'adhan_makkah_haram.mp3',
    labelAr: 'أذان الحرم المكي (علي ملا)',
  },
  madinah: {
    channelId: 'nafsi_adhan_madinah_v2',
    soundFile: 'adhan_madinah_haram.mp3',
    labelAr: 'أذان المسجد النبوي',
  },
  dosari: {
    channelId: 'nafsi_adhan_dosari_v2',
    soundFile: 'adhan_yasser_dosari.mp3',
    labelAr: 'أذان ياسر الدوسري',
  },
  zahrani: {
    channelId: 'nafsi_adhan_zahrani_v2',
    soundFile: 'adhan_mansour_zahrani.mp3',
    labelAr: 'أذان منصور الزهراني',
  },
  raad: {
    channelId: 'nafsi_adhan_raad_v2',
    soundFile: 'adhan_raad_kurdi.mp3',
    labelAr: 'أذان رعد الكردي',
  },
  marwan: {
    channelId: 'nafsi_adhan_marwan_v2',
    soundFile: 'adhan_muhammad_marwan.mp3',
    labelAr: 'أذان محمد مروان',
  },
  chime: {
    channelId: 'nafsi_adhan_chime_v2',
    soundFile: 'nafsi_adhan_chime.wav',
    labelAr: 'تنبيه هادئ للصلاة',
  },
};

async function createAndroidChannel(choice: MuezzinChoice): Promise<void> {
  if (Platform.OS !== 'android') return;
  const meta = MUEZZIN_CHANNEL_MAP[choice];
  await Notifications.setNotificationChannelAsync(meta.channelId, {
    name: meta.labelAr,
    importance: Notifications.AndroidImportance.HIGH,
    sound: meta.soundFile,
    vibrationPattern: [0, 300, 200, 300],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    enableVibrate: true,
  });
}

export async function ensureAdhanPermissionsAndChannel(
  muezzin: MuezzinChoice
): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    await createAndroidChannel(muezzin);
    if (muezzin !== 'chime') {
      await createAndroidChannel('chime');
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function rescheduleAdhanNotifications(params: {
  cityId: string;
  muezzin: MuezzinChoice;
  adhanEnabled: boolean;
  preReminderEnabled: boolean;
}): Promise<number> {
  if (Platform.OS === 'web') return 0;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    return 0;
  }

  if (!params.adhanEnabled) return 0;

  const allowed = await ensureAdhanPermissionsAndChannel(params.muezzin);
  if (!allowed) return 0;

  const meta = MUEZZIN_CHANNEL_MAP[params.muezzin];
  const nowMs = Date.now();
  let scheduledCount = 0;

  for (let dayOffset = 0; dayOffset <= 1; dayOffset++) {
    const targetDay = new Date(nowMs + dayOffset * 86_400_000);
    const snap = computePropheticDaySnapshot(params.cityId, targetDay);
    const prayers: { name: string; time: Date }[] = [
      { name: 'الفجر', time: snap.prayerTimes.fajr },
      { name: 'الظهر', time: snap.prayerTimes.dhuhr },
      { name: 'العصر', time: snap.prayerTimes.asr },
      { name: 'المغرب', time: snap.prayerTimes.maghrib },
      { name: 'العشاء', time: snap.prayerTimes.isha },
    ];

    for (const p of prayers) {
      if (p.time.getTime() > nowMs + 10_000) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `حان الآن موعد صلاة ${p.name}`,
            body: 'حيّ على الصلاة — افتح تطبيق نفسي لمتابعة وردك وأذكارك.',
            sound: meta.soundFile,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: p.time,
            channelId: meta.channelId,
          },
        });
        scheduledCount += 1;
      }

      if (params.preReminderEnabled) {
        const preTime = new Date(p.time.getTime() - 5 * 60_000);
        if (preTime.getTime() > nowMs + 10_000) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `تبقى 5 دقائق على صلاة ${p.name}`,
              body: 'تهيأ للوضوء والاستعداد للصلاة في وقتها.',
              sound: MUEZZIN_CHANNEL_MAP.chime.soundFile,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: preTime,
              channelId: MUEZZIN_CHANNEL_MAP.chime.channelId,
            },
          });
          scheduledCount += 1;
        }
      }
    }
  }

  return scheduledCount;
}

export async function triggerTestAdhanNotification(
  muezzin: MuezzinChoice
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const allowed = await ensureAdhanPermissionsAndChannel(muezzin);
  if (!allowed) return false;
  const meta = MUEZZIN_CHANNEL_MAP[muezzin];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `تجربة ${meta.labelAr} — نفسي`,
      body: 'سيعمل صوت الأذان في الخلفية عند بناء APK وتثبيته على جهازك.',
      sound: meta.soundFile,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId: meta.channelId,
    },
  });
  return true;
}
