import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { MuezzinChoice } from '@/types/settings';

export const CHANNEL_GENERATION = 'v5';
export const PRE_REMINDER_CHANNEL_ID = `nafsi_pre_reminder_${CHANNEL_GENERATION}`;
export const IQAMAH_CHANNEL_ID = `nafsi_iqamah_${CHANNEL_GENERATION}`;
export const NAFILAH_CHANNEL_ID = `nafsi_nafilah_${CHANNEL_GENERATION}`;
export const QA_CHANNEL_ID = `nafsi_smart_qa_${CHANNEL_GENERATION}`;

export const MUEZZIN_CHANNEL_MAP: Record<MuezzinChoice, {
  channelId: string; soundFile: string; rawName: string; iosSoundFile: string; labelAr: string;
}> = {
  makkah: { channelId: `nafsi_adhan_makkah_${CHANNEL_GENERATION}`, soundFile: 'adhan_makkah_haram.mp3', rawName: 'adhan_makkah_haram', iosSoundFile: 'adhan_makkah_haram_ios.caf', labelAr: 'أذان الحرم المكي (علي ملا)' },
  madinah: { channelId: `nafsi_adhan_madinah_${CHANNEL_GENERATION}`, soundFile: 'adhan_madinah_haram.mp3', rawName: 'adhan_madinah_haram', iosSoundFile: 'adhan_madinah_haram_ios.caf', labelAr: 'أذان المسجد النبوي' },
  dosari: { channelId: `nafsi_adhan_dosari_${CHANNEL_GENERATION}`, soundFile: 'adhan_yasser_dosari.mp3', rawName: 'adhan_yasser_dosari', iosSoundFile: 'adhan_yasser_dosari_ios.caf', labelAr: 'أذان ياسر الدوسري' },
  zahrani: { channelId: `nafsi_adhan_zahrani_${CHANNEL_GENERATION}`, soundFile: 'adhan_mansour_zahrani.mp3', rawName: 'adhan_mansour_zahrani', iosSoundFile: 'adhan_mansour_zahrani_ios.caf', labelAr: 'أذان منصور الزهراني' },
  raad: { channelId: `nafsi_adhan_raad_${CHANNEL_GENERATION}`, soundFile: 'adhan_raad_kurdi.mp3', rawName: 'adhan_raad_kurdi', iosSoundFile: 'adhan_raad_kurdi_ios.caf', labelAr: 'أذان رعد الكردي' },
  marwan: { channelId: `nafsi_adhan_marwan_${CHANNEL_GENERATION}`, soundFile: 'adhan_muhammad_marwan.mp3', rawName: 'adhan_muhammad_marwan', iosSoundFile: 'adhan_muhammad_marwan_ios.caf', labelAr: 'أذان محمد مروان' },
  alafasy: { channelId: `nafsi_adhan_alafasy_${CHANNEL_GENERATION}`, soundFile: 'adhan_alafasy.mp3', rawName: 'adhan_alafasy', iosSoundFile: 'adhan_alafasy_ios.caf', labelAr: 'أذان مشاري العفاسي' },
  makkah_fajr: { channelId: `nafsi_adhan_makkah_fajr_${CHANNEL_GENERATION}`, soundFile: 'adhan_makkah_fajr.mp3', rawName: 'adhan_makkah_fajr', iosSoundFile: 'adhan_makkah_fajr_ios.caf', labelAr: 'أذان الفجر — الحرم المكي' },
  madinah_fajr: { channelId: `nafsi_adhan_madinah_fajr_${CHANNEL_GENERATION}`, soundFile: 'adhan_madinah_fajr.mp3', rawName: 'adhan_madinah_fajr', iosSoundFile: 'adhan_madinah_fajr_ios.caf', labelAr: 'أذان الفجر — الحرم المدني' },
  chime: { channelId: `nafsi_adhan_chime_${CHANNEL_GENERATION}`, soundFile: 'nafsi_adhan_chime.wav', rawName: 'nafsi_adhan_chime', iosSoundFile: 'nafsi_adhan_chime.wav', labelAr: 'تنبيه هادئ للصلاة' },
};

export async function ensureAdhanPermissionsAndChannel(muezzin: MuezzinChoice, promptIfNeeded = true): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      try {
        const meta = MUEZZIN_CHANNEL_MAP[muezzin];
        const chime = MUEZZIN_CHANNEL_MAP.chime.soundFile;
        await Notifications.setNotificationChannelAsync(meta.channelId, {
          name: meta.labelAr, importance: Notifications.AndroidImportance.MAX, sound: meta.soundFile,
          vibrationPattern: [0, 300, 200, 300], lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC, enableVibrate: true,
          audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM, contentType: Notifications.AndroidAudioContentType.SONIFICATION },
        });
        const alarmAttrs = { usage: Notifications.AndroidAudioUsage.ALARM, contentType: Notifications.AndroidAudioContentType.SONIFICATION };
      await Notifications.setNotificationChannelAsync(PRE_REMINDER_CHANNEL_ID, { name: 'تذكير ما قبل الصلاة', importance: Notifications.AndroidImportance.HIGH, sound: chime, lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC, enableVibrate: true, audioAttributes: alarmAttrs });
        await Notifications.setNotificationChannelAsync(IQAMAH_CHANNEL_ID, { name: 'تنبيه الإقامة', importance: Notifications.AndroidImportance.HIGH, sound: chime, lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC, enableVibrate: true, audioAttributes: alarmAttrs });
        await Notifications.setNotificationChannelAsync(QA_CHANNEL_ID, { name: 'تحدي السؤال الذكي مع الصلوات', importance: Notifications.AndroidImportance.HIGH, sound: chime, vibrationPattern: [0, 180, 120, 180], lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC, enableVibrate: true, audioAttributes: alarmAttrs });
        await Notifications.setNotificationChannelAsync(NAFILAH_CHANNEL_ID, { name: 'تذكير المهام والنوافل والأذكار', importance: Notifications.AndroidImportance.HIGH, sound: chime, vibrationPattern: [0, 220, 140, 220], lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC, enableVibrate: true, audioAttributes: alarmAttrs });
      } catch {}
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    if (!promptIfNeeded) return false;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch { return false; }
}
