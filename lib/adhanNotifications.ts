import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ensureAdhanPermissionsAndChannel, IQAMAH_CHANNEL_ID, MUEZZIN_CHANNEL_MAP, NAFILAH_CHANNEL_ID, PRE_REMINDER_CHANNEL_ID, QA_CHANNEL_ID } from '@/lib/adhanChannelMeta';
import { MAJALIS_QUESTIONS_BANK } from '@/data/majalisQuestionBank';
import { computePropheticDaySnapshot, getUmmAlQuraHijriParts, type PropheticTimeOverrides } from '@/lib/propheticTimeEngine';
import {
  cancelAllNativeAdhanAlarmsAsync, getNativeAdhanDiagnosticsAsync,
  isNativeAdhanModuleAvailable, scheduleNativeAdhanAlarmsAsync, triggerNativeTestAdhanAsync,
  setDefaultNativeAdhanVolumeAsync,
  showNativeCountdownBannerAsync, showTaskCountdownBannerAsync,
  type NativeAdhanAlarmItem,
} from '@/modules/nafsi-adhan-alarm';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import type { PropheticWindowId } from '@/types/phase2';
import type { MuezzinChoice } from '@/types/settings';

export { MUEZZIN_CHANNEL_MAP, ensureAdhanPermissionsAndChannel };

type MuezzinMeta = (typeof MUEZZIN_CHANNEL_MAP)[MuezzinChoice];

interface PendingSecondaryNotif {
  id: string;
  title: string;
  body: string;
  date: Date;
  sound: string;
  channelId: string;
  data?: Record<string, unknown>;
  priorityRank: number;
}

const IOS_LEGACY_MAX_SLOTS = 58;
const IOS_LEGACY_ADHAN_PRIORITY_SLOTS = 50;

function replaceAudioStem(fileName: string, targetStem: string): string {
  const dotIdx = fileName.lastIndexOf('.');
  return dotIdx > 0 ? `${targetStem}${fileName.slice(dotIdx)}` : targetStem;
}

function getFajrOverrideStem(muezzin: MuezzinChoice, meta: MuezzinMeta): 'makkah_fajr' | 'madinah_fajr' | null {
  const choiceKey = String(muezzin).toLowerCase();
  const rawName = String(meta.rawName ?? '').toLowerCase();
  const label = String(meta.labelAr ?? '');
  if (choiceKey.includes('makkah') || choiceKey.includes('mecca') || rawName.includes('makkah') || label.includes('المكي')) {
    return 'makkah_fajr';
  }
  if (choiceKey.includes('madinah') || choiceKey.includes('medina') || rawName.includes('madinah') || label.includes('النبوي')) {
    return 'madinah_fajr';
  }
  return null;
}

function resolvePrayerSoundMeta(muezzin: MuezzinChoice, meta: MuezzinMeta, prayerKey: string): MuezzinMeta {
  if (prayerKey !== 'fajr') return meta;
  const fajrStem = getFajrOverrideStem(muezzin, meta);
  if (!fajrStem) return meta;
  const channelMapRecord = MUEZZIN_CHANNEL_MAP as Record<string, MuezzinMeta | undefined>;
  const explicitEntry = channelMapRecord[fajrStem];
  if (explicitEntry) return explicitEntry;
  return {
    ...meta,
    rawName: fajrStem,
    soundFile: replaceAudioStem(meta.soundFile, fajrStem),
    iosSoundFile: replaceAudioStem(meta.iosSoundFile, fajrStem),
  };
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function rescheduleAdhanNotifications(params: { cityId: string; muezzin: MuezzinChoice; adhanEnabled: boolean; preReminderEnabled: boolean; promptIfNeeded?: boolean }): Promise<number> {
  if (Platform.OS === 'web') return 0;
  try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch {}
  const prefs = useAppPrefsStore.getState();
  if (!params.adhanEnabled && !Object.values(prefs.nafilahReminders).some(Boolean)) {
    await cancelAllNativeAdhanAlarmsAsync();
    return 0;
  }
  const hasPerm = await ensureAdhanPermissionsAndChannel(params.muezzin, params.promptIfNeeded ?? true);
  const meta = MUEZZIN_CHANNEL_MAP[params.muezzin];
  const fajrOverrideKey = params.adhanEnabled ? getFajrOverrideStem(params.muezzin, meta) : null;
  if (fajrOverrideKey && Object.prototype.hasOwnProperty.call(MUEZZIN_CHANNEL_MAP, fajrOverrideKey)) {
    await ensureAdhanPermissionsAndChannel(fajrOverrideKey as MuezzinChoice, false);
  }
  const diag = await getNativeAdhanDiagnosticsAsync();
  const useNativeAndroid = Platform.OS === 'android' && isNativeAdhanModuleAvailable();
  const useAlarmKit = Platform.OS === 'ios' && diag.alarmKitSupported && diag.alarmKitAuthorized;
  if (!hasPerm && !useNativeAndroid && !useAlarmKit) return 0;

  const isIosLegacyLimit = Platform.OS === 'ios' && !useAlarmKit;
  const chimeIos = MUEZZIN_CHANNEL_MAP.chime.iosSoundFile;
  const chimeAndroid = MUEZZIN_CHANNEL_MAP.chime.soundFile;
  const overrides: PropheticTimeOverrides = {
    customCoords: prefs.locationMode === 'auto_once' ? prefs.customCoords : null,
    calculationMethod: prefs.calculationMethod, asrJuristic: prefs.asrJuristic,
    highLatitudeRule: prefs.highLatitudeRule, manualMinuteOffsets: prefs.manualMinuteOffsets,
  };
  const preMins = params.preReminderEnabled ? (prefs.preReminderMinutes || 5) : 0;
  const iqamahMins = prefs.iqamahReminderMinutes;
  const nowMs = Date.now();
  const maxSlots = Platform.OS === 'ios' ? IOS_LEGACY_MAX_SLOTS : 260;
  // On legacy iOS (58 local cap without AlarmKit), prioritize 5 core Adhans for 10 days (up to 50 slots) first.
  const adhanMaxDay = isIosLegacyLimit ? 10 : 6;
  const dailyMaxDay = Platform.OS === 'android' ? 6 : (isIosLegacyLimit && !params.adhanEnabled ? 3 : 2);
  let notifCount = 0;

  const scheduleNotif = async (
    id: string,
    title: string,
    body: string,
    date: Date,
    sound: string,
    channelId: string,
    data?: Record<string, unknown>,
  ): Promise<boolean> => {
    const tMs = date.getTime();
    if (tMs <= nowMs + 10_000 || notifCount >= maxSlots || !hasPerm) return false;
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: id, content: { title, body, sound, ...(data ? { data } : {}) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, ...(Platform.OS === 'android' ? { channelId } : {}) },
      });
      notifCount += 1;
      return true;
    } catch {
      return false;
    }
  };

  // Phase 1: Highest priority — schedule the 5 core Adhan alerts first
  const nativeAlarms: NativeAdhanAlarmItem[] = [];
  let adhanLocalCount = 0;
  if (params.adhanEnabled) {
    for (let d = 0; d <= adhanMaxDay; d++) {
      if (isIosLegacyLimit && adhanLocalCount >= IOS_LEGACY_ADHAN_PRIORITY_SLOTS) break;
      const day = new Date(nowMs + d * 86_400_000);
      const snap = computePropheticDaySnapshot(params.cityId, day, overrides);
      const prayers = [
        { k: 'fajr', n: 'الفجر', t: snap.prayerTimes.fajr }, { k: 'dhuhr', n: 'الظهر', t: snap.prayerTimes.dhuhr },
        { k: 'asr', n: 'العصر', t: snap.prayerTimes.asr }, { k: 'maghrib', n: 'المغرب', t: snap.prayerTimes.maghrib }, { k: 'isha', n: 'العشاء', t: snap.prayerTimes.isha },
      ];
      for (const p of prayers) {
        if (isIosLegacyLimit && adhanLocalCount >= IOS_LEGACY_ADHAN_PRIORITY_SLOTS) break;
        if (p.t.getTime() <= nowMs + 10_000) continue;
        const prayerMeta = resolvePrayerSoundMeta(params.muezzin, meta, p.k);
        const title = `حان الآن موعد صلاة ${p.n}`;
        const body = 'حيّ على الصلاة — منبّه دخول الوقت (لا يغني الرجال عن المسجد).';
        if (useNativeAndroid || useAlarmKit) {
          nativeAlarms.push({ id: `adhan-${d}-${p.k}`, triggerAtMs: p.t.getTime(), title, body, soundName: prayerMeta.rawName, iosSoundName: prayerMeta.iosSoundFile, volume: prefs.adhanVolume });
        } else {
          const ok = await scheduleNotif(
            `adhan-${d}-${p.k}`,
            title,
            body,
            p.t,
            Platform.OS === 'ios' ? prayerMeta.iosSoundFile : prayerMeta.soundFile,
            prayerMeta.channelId,
            { kind: 'adhan', title, body, muezzinLabel: prayerMeta.labelAr },
          );
          if (ok) adhanLocalCount += 1;
        }
      }
    }
  }

  let nativeCount = 0;
  await setDefaultNativeAdhanVolumeAsync(prefs.adhanVolume);
  if (params.adhanEnabled && (useNativeAndroid || useAlarmKit)) {
    nativeCount = await scheduleNativeAdhanAlarmsAsync(nativeAlarms);
  } else {
    await cancelAllNativeAdhanAlarmsAsync();
  }

  // Phase 2: Fill remaining notification quota chronologically with pre/iqamah/nafilah/QA reminders
  const pendingSecondary: PendingSecondaryNotif[] = [];
  const enqueueSecondary = (
    id: string,
    title: string,
    body: string,
    date: Date,
    sound: string,
    channelId: string,
    priorityRank: number,
    data?: Record<string, unknown>,
  ) => {
    if (date.getTime() <= nowMs + 10_000) return;
    pendingSecondary.push({ id, title, body, date, sound, channelId, data, priorityRank });
  };

  for (let d = 0; d <= dailyMaxDay; d++) {
    const day = new Date(nowMs + d * 86_400_000);
    const snap = computePropheticDaySnapshot(params.cityId, day, overrides);
    const chime = Platform.OS === 'ios' ? chimeIos : chimeAndroid;
    if (params.adhanEnabled) {
      const ps = [
        { k: 'fajr', n: 'الفجر', t: snap.prayerTimes.fajr }, { k: 'dhuhr', n: 'الظهر', t: snap.prayerTimes.dhuhr },
        { k: 'asr', n: 'العصر', t: snap.prayerTimes.asr }, { k: 'maghrib', n: 'المغرب', t: snap.prayerTimes.maghrib }, { k: 'isha', n: 'العشاء', t: snap.prayerTimes.isha },
      ];
      for (const p of ps) {
        if (preMins > 0) enqueueSecondary(`pre-${d}-${p.k}`, `تبقى ${preMins} دقيقة على ${p.n}`, 'تهيأ للوضوء والاستعداد للصلاة.', new Date(p.t.getTime() - preMins * 60_000), chime, PRE_REMINDER_CHANNEL_ID, 1);
        if (iqamahMins > 0) enqueueSecondary(`iqamah-${d}-${p.k}`, `تنبيه إقامة صلاة ${p.n}`, 'الدعاء بين الأذان والإقامة لا يُرد.', new Date(p.t.getTime() + iqamahMins * 60_000), chime, IQAMAH_CHANNEL_ID, 1);
      }
    }
    const n = prefs.nafilahReminders;
    const daySeed = Math.floor(day.getTime() / 86_400_000);
    const hijri = getUmmAlQuraHijriParts(day, prefs.hijriDayOffset);
    const wd = day.getDay();
    const psAll = [
      { k: 'fajr', n: 'الفجر', t: snap.prayerTimes.fajr },
      { k: 'dhuhr', n: 'الظهر', t: snap.prayerTimes.dhuhr },
      { k: 'asr', n: 'العصر', t: snap.prayerTimes.asr },
      { k: 'maghrib', n: 'المغرب', t: snap.prayerTimes.maghrib },
      { k: 'isha', n: 'العشاء', t: snap.prayerTimes.isha },
    ];
    for (let idx = 0; idx < psAll.length; idx++) {
      const pr = psAll[idx];
      const q = MAJALIS_QUESTIONS_BANK[(daySeed * 5 + idx) % MAJALIS_QUESTIONS_BANK.length];
      enqueueSecondary(`qa-${d}-${pr.k}`, `سؤال ${pr.n} الذكي • ${q.levelLabelAr}`, q.promptAr, new Date(pr.t.getTime() + 12 * 60_000), chime, QA_CHANNEL_ID, 3, { kind: 'smart_qa', questionId: q.id, route: '/(tabs)/majalis' });
    }
    const v = (day.getDate() + d) % 3;
    const pick = (arr: readonly string[]) => arr[v % arr.length];
    enqueueSecondary(`naf-${d}-wake`, 'أذكار الاستيقاظ وسنن الفجر 🌅', 'الحمد لله الذي أحيانا... والسواك وركعتا الفجر خير من الدنيا وما فيها.', new Date(snap.prayerTimes.fajr.getTime() - 10 * 60_000), chime, NAFILAH_CHANNEL_ID, 2, { route: '/duas', params: { tab: 'adhkar' } });
    if (n.morningAdhkar) enqueueSecondary(`naf-${d}-morn`, pick(['إشراقة الصباح • أذكارك الحصن', 'أذكار الصباح الآن 🌤️', 'افتتح نهارك بسيد الاستغفار']), pick(['آية الكرسي والمعوذات وبسم الله الذي لا يضر تحفظ يومك كله.', 'تأمّل: من قال سيد الاستغفار موقناً فمات من يومه دخل الجنة.', 'حصّن قلبك ووقتك بأذكار الصباح الموثقة.']), new Date(snap.prayerTimes.fajr.getTime() + 20 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/duas', params: { tab: 'adhkar' } });
    if (n.duha) enqueueSecondary(`naf-${d}-duha`, pick(['صلاة الأوابين • الضحى ✨', 'صدقة ٣٦٠ مفصلاً بانتظارك', 'ركعتا الضحى الآن']), pick(['ركعتان خفيفتان تجزئان عن صدقة كل مفصل في جسدك.', 'أفضل أوقاتها حين ترمض الفصال وقبيل الزوال بـ 20 دقيقة.']), new Date(snap.prayerTimes.sunrise.getTime() + 25 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/tasbih' });
    enqueueSecondary(`naf-${d}-lunch`, pick(['آداب الغداء والطعام والشراب 🌿', 'تذكير السنة عند الوجبات', 'بركة الطعام والشكر']), pick(['سمِّ الله، وكل بيمينك ومما يليك، واجلس عند الشرب، واحمد الله بعد الفراغ.', 'قل بعد طعامك: الحمد لله الذي أطعمني هذا ورزقنيه من غير حول مني ولا قوة.']), new Date(snap.prayerTimes.dhuhr.getTime() + 55 * 60_000), chime, NAFILAH_CHANNEL_ID, 2);
    if (n.eveningAdhkar) enqueueSecondary(`naf-${d}-eve`, pick(['نسائم المساء • أذكار المساء 🌙', 'حصّن ليلتك قبل الغروب', 'أمسينا وأمسى الملك لله']), pick(['ثلاث مرات بسم الله الذي لا يضر، والمعوذات، وأعوذ بكلمات الله التامات.', 'اجعل مسائك مطمئناً بذكر الله وصيغة: وإليك المصير.']), new Date(snap.prayerTimes.asr.getTime() + 20 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/duas', params: { tab: 'adhkar' } });
    enqueueSecondary(`naf-${d}-wird`, pick(['وردك القرآني اليومي 📖', 'لا تهجر كتاب الله اليوم', 'موعدك الهادئ مع القرآن']), pick(['آيات قليلة بتدبر تفتح للقلب السكينة والنور — افتح وردك الآن.', 'أحب الأعمال إلى الله أدومها وإن قل — أتمّ صفحات اليوم.']), new Date(snap.prayerTimes.maghrib.getTime() + 25 * 60_000), chime, NAFILAH_CHANNEL_ID, 2, { route: '/quran' });
    enqueueSecondary(`naf-${d}-srs`, 'مراجعة الحفظ والتجويد 🔖', 'دقائق للمراجعة المتباعدة وتثبيت محفوظك.', new Date(snap.prayerTimes.asr.getTime() + 50 * 60_000), chime, NAFILAH_CHANNEL_ID, 2, { route: '/quran', params: { modal: 'wird' } });
    if (wd === 0 || wd === 3) enqueueSecondary(`naf-${d}-fast`, wd === 0 ? 'تذكير سحور صيام الإثنين 🌙' : 'تذكير سحور صيام الخميس 🌙', '«تُعرض الأعمال يوم الإثنين والخميس فأحب أن يُعرض عملي وأنا صائم».', new Date(snap.prayerTimes.isha.getTime() + 90 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/fasting' });
    if (hijri.day >= 12 && hijri.day <= 14) enqueueSecondary(`naf-${d}-white`, 'تذكير صيام الأيام البيض 🌕', 'الليلة توافق الأيام البيض (13-14-15 هـ) — اغتنم أجر الصيام.', new Date(snap.prayerTimes.isha.getTime() + 75 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/fasting' });
    if (wd === 5) enqueueSecondary(`naf-${d}-kahf`, 'نور الجمعة • سورة الكهف والصلاة على النبي ﷺ', 'اقرأ سورة الكهف وأكثر من الصلاة الإبراهيمية.', new Date(snap.prayerTimes.sunrise.getTime() + 60 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/quran', params: { surah: '18' } });
    if (n.sleepAdhkar) enqueueSecondary(`naf-${d}-sleep`, pick(['سكون المضجع • الملك والنوم ✨', 'نفض الفراش ٣ وسورة الملك', 'اختم ليلتك بأمان الله']), pick(['الوضوء، نفض الفراش ٣، آية الكرسي، آخر البقرة، سورة الملك، والمعوذات بالمسح.', 'لا تنسَ التسبيح 33/33/34 وقول: باسمك ربي وضعت جنبي.']), new Date(snap.prayerTimes.isha.getTime() + 60 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/quran', params: { surah: '67' } });
    if (n.lastThirdNight || n.witr) enqueueSecondary(`naf-${d}-night`, pick(['الثلث الأخير • نزولٌ يليق بجلال الله', 'ساعة الأسحار والاستغفار والمناجاة', 'موسم الإجابة والوتر قبل الفجر']), pick(['ينزل ربنا سبحانه نزولاً يليق بجلاله وعظمته بلا تكييفٍ ولا تشبيه: «هل من سائلٍ فأعطيه؟» — اغتنمها بركعتين ووتر.', 'في سكون السحر تصفو المناجاة وتُرفع الدعوات — قم وتوضأ واختم ليلتك بوترٍ واستغفار.']), snap.prayerTimes.lastThirdOfNight, chime, NAFILAH_CHANNEL_ID, 1, { route: '/duas', params: { tab: 'duas' } });
    if (n.fridayLastHour && day.getDay() === 5) enqueueSecondary(`naf-${d}-fri`, 'ساعة الإجابة المباركة يوم الجمعة', 'آخر ساعة قبل غروب الجمعة ساعةُ إجابةٍ مرجوّة — فأكثر الدعاء والصلاة على النبي ﷺ وقراءة الكهف.', new Date(snap.prayerTimes.maghrib.getTime() - 45 * 60_000), chime, NAFILAH_CHANNEL_ID, 1, { route: '/duas', params: { tab: 'duas' } });
  }

  pendingSecondary.sort((a, b) => a.date.getTime() - b.date.getTime() || a.priorityRank - b.priorityRank);
  for (const item of pendingSecondary) {
    if (notifCount >= maxSlots) break;
    await scheduleNotif(item.id, item.title, item.body, item.date, item.sound, item.channelId, item.data);
  }

  return nativeCount + notifCount;
}

export async function rescheduleIfPermittedSilentAsync(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const prefs = useAppPrefsStore.getState();
  return rescheduleAdhanNotifications({ cityId: useNafsiStore.getState().selectedCityId, muezzin: prefs.muezzin, adhanEnabled: prefs.adhanEnabled, preReminderEnabled: prefs.preReminderEnabled, promptIfNeeded: false });
}

export async function triggerTestAdhanNotification(muezzin: MuezzinChoice): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const meta = MUEZZIN_CHANNEL_MAP[muezzin];
  await setDefaultNativeAdhanVolumeAsync(useAppPrefsStore.getState().adhanVolume);
  setTimeout(() => { showAdhanOverlay({ title: `تجربة ${meta.labelAr}`, body: 'حيّ على الصلاة — اسحب يميناً أو يساراً أو اضغط للإخفاء.', muezzinLabel: meta.labelAr }); }, 5000);
  if (isNativeAdhanModuleAvailable()) {
    const ok = await triggerNativeTestAdhanAsync(5, `اختبار ${meta.labelAr}`, 'تحقق من الصوت ثم اسحب الإشعار أو اخفض الصوت للإيقاف.', meta.rawName, meta.iosSoundFile);
    if (ok) return true;
  }
  if (!(await ensureAdhanPermissionsAndChannel(muezzin, true))) return false;
  await Notifications.scheduleNotificationAsync({
    identifier: 'nafsi-adhan-test',
    content: { title: `تجربة ${meta.labelAr} — صحبة القرآن`, body: 'قناة الأذان تعمل بنقاء.', sound: Platform.OS === 'ios' ? meta.iosSoundFile : meta.soundFile },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, ...(Platform.OS === 'android' ? { channelId: meta.channelId } : {}) },
  });
  return true;
}

export const TASK_ACTION_CATEGORY_ID = 'nafsi_task_actions';
const DAILY_TASK_PROMPTS = [
  'أحب الأعمال إلى الله أدومها وإن قلّ — اغتنم وقتك الآن بالذكر والطاعة.',
  'جدّد نيتك واجعل هذه الدقائق نوراً في يومك ورفعةً لدرجتك.',
  'ألا بذكر الله تطمئن القلوب — بادر بوردك قبل انقضاء وقته.',
];

const handledNotifResponses = new Set<string>();
function dispatchNotifResponse(resp: Notifications.NotificationResponse) {
  const id = resp.notification.request.identifier;
  const data = (resp.notification.request.content.data ?? {}) as { kind?: string; questionId?: string; route?: string; params?: Record<string, string>; muezzinLabel?: string; windowId?: string; dateKey?: string; title?: string; body?: string };
  if (data.kind === 'adhan') showAdhanOverlay({ title: data.title ?? 'حان الآن موعد الصلاة', body: data.body ?? 'حيّ على الصلاة', muezzinLabel: data.muezzinLabel ?? 'صحبة القرآن' });
  if (!resp.actionIdentifier || resp.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
    if (data.kind === 'smart_qa' && data.questionId) navHandler?.('/(tabs)/majalis', { questionId: data.questionId });
    else if (data.route) navHandler?.(data.route, data.params);
  }
  if (resp.actionIdentifier === 'task_done') {
    if (data.windowId && data.dateKey) {
      const store = useNafsiStore.getState();
      const done = store.completedWindowsByDate[data.dateKey] ?? [];
      if (!done.includes(data.windowId as PropheticWindowId)) store.toggleWindowCompletion(data.dateKey, data.windowId as PropheticWindowId, data.title ?? 'مهمة اليوم النبوي');
    }
    void Notifications.dismissNotificationAsync(id).catch(() => {});
  } else if (resp.actionIdentifier === 'task_snooze') {
    void Notifications.dismissNotificationAsync(id).catch(() => {});
    void Notifications.scheduleNotificationAsync({ identifier: 'nafsi-task-snooze-' + Date.now(), content: { title: data.title ?? 'تذكير مهمتك اليومية', body: data.body ?? DAILY_TASK_PROMPTS[0], categoryIdentifier: TASK_ACTION_CATEGORY_ID, data }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 600, ...(Platform.OS === 'android' ? { channelId: NAFILAH_CHANNEL_ID } : {}) } }).catch(() => {});
  }
}

export function initInteractiveNotificationListener(): () => void {
  if (Platform.OS === 'web') return () => {};
  void Notifications.getLastNotificationResponseAsync().then((resp) => { if (resp) { const k = resp.notification.request.identifier + '|' + resp.actionIdentifier; if (!handledNotifResponses.has(k)) { handledNotifResponses.add(k); dispatchNotifResponse(resp); } } }).catch(() => {});
  const subRx = Notifications.addNotificationReceivedListener((notif) => {
    const d = (notif.request.content.data ?? {}) as { kind?: string; title?: string; body?: string; muezzinLabel?: string };
    if (d.kind === 'adhan') showAdhanOverlay({ title: d.title ?? 'حان الآن موعد الصلاة', body: d.body ?? 'حيّ على الصلاة', muezzinLabel: d.muezzinLabel ?? 'صحبة القرآن' });
  });
  const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
    const k = resp.notification.request.identifier + '|' + resp.actionIdentifier;
    if (!handledNotifResponses.has(k)) { handledNotifResponses.add(k); dispatchNotifResponse(resp); }
  });
  return () => { sub.remove(); subRx.remove(); };
}

export async function registerTaskInteractiveCategoriesAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.setNotificationCategoryAsync(TASK_ACTION_CATEGORY_ID, [
      { identifier: 'task_done', buttonTitle: 'تم الإنجاز ✓', options: { opensAppToForeground: false } },
      { identifier: 'task_snooze', buttonTitle: 'تأجيل 10 دقائق', options: { opensAppToForeground: false } },
    ]);
  } catch {}
}

export async function scheduleTaskCountdownBannerAsync(titleAr: string, bodyAr: string, durationSec = 300, windowId = 'daily_wird', dateKey = ''): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await registerTaskInteractiveCategoriesAsync();
  const safeBody = bodyAr.trim() || DAILY_TASK_PROMPTS[new Date().getDate() % DAILY_TASK_PROMPTS.length];
  if (Platform.OS === 'android' && isNativeAdhanModuleAvailable()) {
    const shown = await showTaskCountdownBannerAsync(titleAr, safeBody, durationSec, windowId, dateKey);
    if (shown) return true;
  }
  if (!(await ensureAdhanPermissionsAndChannel('chime', false))) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: 'nafsi-task-countdown',
      content: { title: titleAr, body: safeBody, categoryIdentifier: TASK_ACTION_CATEGORY_ID, data: { windowId, dateKey, title: titleAr, body: safeBody }, sound: Platform.OS === 'ios' ? MUEZZIN_CHANNEL_MAP.chime.iosSoundFile : MUEZZIN_CHANNEL_MAP.chime.soundFile, priority: Notifications.AndroidNotificationPriority.MAX },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1, ...(Platform.OS === 'android' ? { channelId: NAFILAH_CHANNEL_ID } : {}) },
    });
    return true;
  } catch { return false; }
}

type NavFn = (route: string, params?: Record<string, string>) => void;
let navHandler: NavFn | null = null;
export function setNotificationNavigationHandler(fn: NavFn | null): void { navHandler = fn; }
export interface AdhanOverlayPayload { title: string; body: string; muezzinLabel: string; }
type OverlayFn = (p: AdhanOverlayPayload | null) => void;
const overlaySubs = new Set<OverlayFn>();
export function subscribeAdhanOverlay(fn: OverlayFn): () => void { overlaySubs.add(fn); return () => { overlaySubs.delete(fn); }; }
export function showAdhanOverlay(p: AdhanOverlayPayload): void { overlaySubs.forEach((fn) => fn(p)); }
export function dismissAdhanOverlay(): void { overlaySubs.forEach((fn) => fn(null)); }