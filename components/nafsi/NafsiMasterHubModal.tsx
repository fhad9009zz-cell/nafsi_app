import { useFocusEffect, useRouter } from 'expo-router';
import { BookOpen, Compass, Eye, HandHeart, Heart, Moon, ShieldCheck, Sparkles, Users, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { I18nManager, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AchievementDashboardModal } from '@/components/nafsi/AchievementDashboardModal';
import { EvidenceModal, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { NafsiQadaModalSection } from '@/components/nafsi/NafsiQadaModalSection';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import { ABANDONED_SUNAN_QUICK, CONTEXTUAL_DAILY_ADHKAR, ISTIKHARA_GUIDE_SPEC, PROPHETIC_12_STATIONS, SCARY_DREAM_PROTOCOL } from '@/components/nafsi/propheticDayData';
import type { NafsiThemePalette } from '@/constants/theme';
import { computePropheticDaySnapshot, formatTimeAr } from '@/lib/propheticTimeEngine';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useFastingStore } from '@/store/useFastingStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import {
  computePendingQadaPrayers,
  FIVE_PRAYER_KEYS,
  PRAYER_LABELS_AR,
  shiftPrayerDateKey,
  usePrayerStreakStore,
  type DailyPrayerKey,
} from '@/store/usePrayerStreakStore';
import type { PropheticDaySnapshot } from '@/types/phase2';

const MOTHER_HUB_NODES = [
  { label: 'القرآن الكريم', route: '/quran', icon: BookOpen, tone: 'gold' },
  { label: 'الأذكار والدعاء', route: '/duas', icon: Sparkles, tone: 'sage' },
  { label: 'الأنامل والتسبيح', route: '/tasbih', icon: HandHeart, tone: 'sage' },
  { label: 'الصيام والعذر', route: '/fasting', icon: Moon, tone: 'gold' },
  { label: 'الرقية الشرعية', route: '/ruqyah', icon: ShieldCheck, tone: 'sage' },
  { label: 'غض البصر والعفة', route: '/gaze', icon: Eye, tone: 'sky' },
  { label: 'العفة والستر', route: '/modesty', icon: Heart, tone: 'gold' },
  { label: 'الصدقات اليومية', route: '/sadaqah', icon: HandHeart, tone: 'sage' },
  { label: 'سؤال وجواب', route: '/(tabs)/majalis', icon: Users, tone: 'sky' },
  { label: 'اسأل وتحقق', route: '/verify', icon: Compass, tone: 'gold' },
] as const;

export function NafsiMasterHubModal({ visible, initialSection = 'hub', theme, snapshot, onClose }: {
  visible: boolean; initialSection?: 'hub' | 'streak' | 'ahwal' | 'emergency';
  theme: NafsiThemePalette; snapshot: PropheticDaySnapshot; onClose: () => void;
}) {
  const router = useRouter();
  const rowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';
  const [dashOpen, setDashOpen] = useState(false);
  const [guidePayload, setGuidePayload] = useState<EvidencePayload | null>(null);
  const [hubSuspended, setHubSuspended] = useState(false);
  const [sec, setSec] = useState<'hub' | 'streak' | 'ahwal' | 'emergency'>(initialSection);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const mountedRef = useRef(true);
  const focusedRef = useRef(true);
  const modalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
      };
    }, []),
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setSec(initialSection);
      setNowMs(Date.now());
      const id = setInterval(() => {
        setNowMs(Date.now());
      }, 30_000);
      return () => clearInterval(id);
    }
    if (modalTimerRef.current) {
      clearTimeout(modalTimerRef.current);
      modalTimerRef.current = null;
    }
    setDashOpen(false);
    setGuidePayload(null);
    setHubSuspended(false);
    return undefined;
  }, [visible, initialSection]);

  const scheduleStep = (delayMs: number, fn: () => void) => {
    if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
    if (delayMs <= 0) {
      fn();
      return;
    }
    modalTimerRef.current = setTimeout(() => {
      modalTimerRef.current = null;
      if (mountedRef.current) fn();
    }, delayMs);
  };

  const handleOpenDash = () => {
    setHubSuspended(true);
    scheduleStep(Platform.OS === 'ios' ? 340 : 20, () => {
      setDashOpen(true);
    });
  };

  const handleCloseDash = () => {
    setDashOpen(false);
    scheduleStep(Platform.OS === 'ios' ? 340 : 20, () => {
      if (!focusedRef.current) {
        setHubSuspended(false);
        onClose();
        return;
      }
      setHubSuspended(false);
    });
  };

  const handleOpenGuide = (payload: EvidencePayload) => {
    setHubSuspended(true);
    scheduleStep(Platform.OS === 'ios' ? 340 : 20, () => {
      setGuidePayload(payload);
    });
  };

  const handleCloseGuide = () => {
    setGuidePayload(null);
    scheduleStep(Platform.OS === 'ios' ? 340 : 20, () => {
      if (!focusedRef.current) {
        setHubSuspended(false);
        onClose();
        return;
      }
      setHubSuspended(false);
    });
  };

  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customCoords = useAppPrefsStore((s) => s.customCoords);
  const calculationMethod = useAppPrefsStore((s) => s.calculationMethod);
  const asrJuristic = useAppPrefsStore((s) => s.asrJuristic);
  const highLatitudeRule = useAppPrefsStore((s) => s.highLatitudeRule);
  const manualMinuteOffsets = useAppPrefsStore((s) => s.manualMinuteOffsets);
  const hijriOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const setHijri = (v: number) => useAppPrefsStore.getState().updatePrefs({ hijriDayOffset: v });

  const isExcuseMode = useFastingStore((s) => s.excuseModeActive);
  const logsByDate = usePrayerStreakStore((s) => s.logsByDate);
  const excuseDates = usePrayerStreakStore((s) => s.excuseDates);
  const excuseEndTimestamp = usePrayerStreakStore((s) => s.excuseEndTimestamp);
  const trackingStartDateKey = usePrayerStreakStore((s) => s.trackingStartDateKey);
  const trackingStartAtMs = usePrayerStreakStore((s) => s.trackingStartAtMs);
  const preInstallSkippedPrayers = usePrayerStreakStore((s) => s.preInstallSkippedPrayers);
  const manualQadaQueue = usePrayerStreakStore((s) => s.manualQadaQueue);
  const currentStreak = usePrayerStreakStore((s) => s.currentStreakDays);
  const onTimeStreak = usePrayerStreakStore((s) => s.onTimeStreakDays);
  const longestStreak = usePrayerStreakStore((s) => s.longestStreakDays);
  const totalQadaDone = usePrayerStreakStore((s) => s.totalQadaDoneCount);
  const markPrayerLogged = usePrayerStreakStore((s) => s.markPrayerLogged);
  const markPrayerQadaCompleted = usePrayerStreakStore((s) => s.markPrayerQadaCompleted);

  const pt = snapshot.prayerTimes;
  const fajrMs = pt.fajr.getTime();
  const sunriseMs = pt.sunrise.getTime();
  const dhuhrMs = pt.dhuhr.getTime();
  const asrMs = pt.asr.getTime();
  const maghribMs = pt.maghrib.getTime();
  const ishaMs = pt.isha.getTime();

  // After midnight and before today's Fajr, active Isha belongs to yesterday's night
  const isBeforeTodayFajr = nowMs < fajrMs;
  const yesterdayKey = useMemo(
    () => shiftPrayerDateKey(snapshot.gregorianDateKey, -1),
    [snapshot.gregorianDateKey],
  );

  const yesterdayNightMeta = useMemo(() => {
    if (!isBeforeTodayFajr) return null;
    try {
      const prevDate = new Date(fajrMs - 12 * 3_600_000);
      const prevSnap = computePropheticDaySnapshot(selectedCityId, prevDate, {
        customCoords: locationMode === 'auto_once' ? customCoords : null,
        calculationMethod,
        asrJuristic,
        highLatitudeRule,
        manualMinuteOffsets,
        hijriDayOffset: hijriOffset,
      });
      return {
        ishaStartMs: prevSnap.prayerTimes.isha.getTime(),
        middleOfNightMs: prevSnap.prayerTimes.maghrib.getTime() + Math.round((fajrMs - prevSnap.prayerTimes.maghrib.getTime()) / 2),
      };
    } catch {
      return {
        ishaStartMs: ishaMs - 86_400_000,
        middleOfNightMs: ishaMs - 86_400_000 + Math.round((fajrMs - (ishaMs - 86_400_000)) / 2),
      };
    }
  }, [
    isBeforeTodayFajr,
    fajrMs,
    ishaMs,
    selectedCityId,
    locationMode,
    customCoords,
    calculationMethod,
    asrJuristic,
    highLatitudeRule,
    manualMinuteOffsets,
    hijriOffset,
  ]);

  const startMap: Record<DailyPrayerKey, number> = {
    fajr: fajrMs,
    dhuhr: dhuhrMs,
    asr: asrMs,
    maghrib: maghribMs,
    isha: isBeforeTodayFajr && yesterdayNightMeta ? yesterdayNightMeta.ishaStartMs : ishaMs,
  };

  const endMapForPendingQada: Record<DailyPrayerKey, number> = {
    fajr: sunriseMs,
    dhuhr: asrMs,
    asr: maghribMs,
    maghrib: ishaMs,
    isha: fajrMs + 86_400_000,
  };

  const rowEndMap: Record<DailyPrayerKey, number> = {
    fajr: sunriseMs,
    dhuhr: asrMs,
    asr: maghribMs,
    maghrib: ishaMs,
    isha: isBeforeTodayFajr ? fajrMs : fajrMs + 86_400_000,
  };

  const pendingQada = useMemo(
    () =>
      computePendingQadaPrayers({
        logsByDate,
        excuseDates,
        trackingStartDateKey,
        trackingStartAtMs,
        preInstallSkippedPrayers,
        manualQadaQueue,
        todayKey: snapshot.gregorianDateKey,
        prayerEndTimesMs: endMapForPendingQada,
        nowMs,
        isExcuseMode,
        todayFajrMs: fajrMs,
        excuseEndTimestamp,
      }),
    [
      logsByDate,
      excuseDates,
      trackingStartDateKey,
      trackingStartAtMs,
      preInstallSkippedPrayers,
      manualQadaQueue,
      snapshot.gregorianDateKey,
      sunriseMs,
      asrMs,
      maghribMs,
      ishaMs,
      fajrMs,
      nowMs,
      isExcuseMode,
      excuseEndTimestamp,
    ],
  );

  const todayRec = logsByDate[snapshot.gregorianDateKey];
  const yesterdayRec = logsByDate[yesterdayKey];

  return (
    <>
      <Modal visible={visible && !hubSuspended && !dashOpen && !guidePayload} transparent animationType="slide" onRequestClose={onClose}>
        <View className="flex-1 bg-black/70 justify-end items-center pt-10">
          <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
          <View
            style={{
              backgroundColor: theme.background,
              borderTopColor: theme.gold,
              borderColor: theme.gold,
              width: '100%',
              maxWidth: 680,
              alignSelf: 'center',
            }}
            className="max-h-[90%] rounded-t-3xl border-t border-x overflow-hidden"
          >
            <View style={{ borderBottomColor: theme.border, flexDirection: rowDirection }} className="items-center justify-between px-4 py-3 border-b">
              <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center">
                <X size={17} color={theme.textPrimary} />
              </Pressable>
              <View className="flex-row-reverse gap-1">
                {([{ id: 'hub', t: 'بوابة الأقسام' }, { id: 'streak', t: `الصلوات والقضاء (${pendingQada.length})` }, { id: 'ahwal', t: 'الأحوال والسنن' }, { id: 'emergency', t: 'أفزعتني رؤيا' }] as const).map((x) => (
                  <Pressable key={x.id} onPress={() => setSec(x.id)} style={{ backgroundColor: sec === x.id ? (x.id === 'emergency' ? theme.coral : theme.sage) : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5">
                    <Text style={{ color: sec === x.id ? '#FFF' : theme.textPrimary }} className="text-[10px] font-black">{x.t}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 38, gap: 12 }} showsVerticalScrollIndicator={false}>
              {sec === 'hub' ? (
                <>
                  <Pressable onPress={handleOpenDash} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 flex-row-reverse items-center justify-between">
                    <Text style={{ color: theme.gold }} className="text-xs font-black">فتح لوحة الأهداف وإحصائيات الإنجاز ↗</Text>
                  </Pressable>
                  <Text style={{ color: theme.gold }} className="text-xs font-black text-right">بوابة الأقسام — كل أقسام صحبة القرآن بين يديك</Text>
                  <View className="flex-row-reverse flex-wrap justify-between gap-y-2.5">
                    {MOTHER_HUB_NODES.map((n) => {
                      const Icon = n.icon;
                      const col = n.tone === 'gold' ? theme.gold : n.tone === 'sky' ? theme.sky : theme.sage;
                      return (
                        <Pressable
                          key={n.route}
                          onPress={() => {
                            onClose();
                            router.push(n.route as never);
                          }}
                          style={{ backgroundColor: theme.surface, borderColor: theme.border, width: '48.5%' }}
                          className="rounded-3xl border p-3.5 flex-row-reverse items-center gap-2.5"
                        >
                          <View style={{ backgroundColor: theme.surfaceElevated }} className="w-10 h-10 rounded-full items-center justify-center"><Icon size={17} color={col} /></View>
                          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{n.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : sec === 'streak' ? (
                <>
                  <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-3.5 flex-row-reverse justify-around">
                    <View className="items-center"><Text style={{ color: theme.gold }} className="text-base font-black">🔥 {currentStreak}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">تتابع حالي</Text></View>
                    <View className="items-center"><Text style={{ color: theme.sage }} className="text-base font-black">⏱️ {onTimeStreak}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">بالوقت</Text></View>
                    <View className="items-center"><Text style={{ color: theme.textPrimary }} className="text-base font-black">{longestStreak}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">الأطول</Text></View>
                    <View className="items-center"><Text style={{ color: theme.coral }} className="text-base font-black">{totalQadaDone}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">مقضية</Text></View>
                  </View>
                  <PrayerStripCard snapshot={snapshot} />
                  <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">سجل صلوات اليوم الـ ٥ (الأداء والقضاء)</Text>
                    {FIVE_PRAYER_KEYS.map((k) => {
                      const isNightIshaContinuation = k === 'isha' && isBeforeTodayFajr;
                      const targetDateKey = isNightIshaContinuation ? yesterdayKey : snapshot.gregorianDateKey;
                      const activeRec = isNightIshaContinuation ? yesterdayRec : todayRec;

                      const done = Boolean(activeRec?.prayers?.[k]);
                      const wasOnTime = activeRec?.onTime?.[k] !== false;
                      const started = nowMs >= startMap[k];
                      const ended = nowMs >= rowEndMap[k];
                      const pastMiddleNight =
                        isNightIshaContinuation &&
                        yesterdayNightMeta !== null &&
                        nowMs >= yesterdayNightMeta.middleOfNightMs;

                      const statusText = done
                        ? (wasOnTime ? 'أُدِّيت في وقتها ✓' : 'قُضيت بعد الوقت ✓')
                        : ended
                          ? 'خرج وقتها — في خانة القضاء'
                          : isNightIshaContinuation
                            ? (pastMiddleNight
                                ? 'عشاء الليلة ممتد للفجر (الوقت المختار مضى)'
                                : 'عشاء الليلة — وقتها المختار قبل منتصف الليل')
                            : started
                              ? 'وقتها الآن — هل صليت؟'
                              : 'لم يدخل وقتها بعد';

                      return (
                        <View
                          key={k}
                          style={{
                            backgroundColor: done ? theme.sageSoftBg : ended ? theme.coralSoftBg : theme.surfaceElevated,
                            borderColor: done ? theme.sage : ended ? theme.coral : theme.border,
                          }}
                          className="rounded-2xl border px-3 py-2.5 flex-row-reverse items-center justify-between gap-2"
                        >
                          <View className="items-end flex-1">
                            <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">
                              {PRAYER_LABELS_AR[k]}
                              {isNightIshaContinuation ? ' (ليلة أمس)' : ''} • {formatTimeAr(new Date(startMap[k]))}
                            </Text>
                            <Text style={{ color: done ? theme.sage : ended ? theme.coral : theme.textMuted }} className="text-[10px] font-bold text-right">
                              {statusText}
                            </Text>
                          </View>
                          {done ? (
                            <Pressable onPress={() => markPrayerLogged(targetDateKey, k, false, false)} className="px-2 py-1">
                              <Text style={{ color: theme.textMuted }} className="text-[10px]">تراجع</Text>
                            </Pressable>
                          ) : ended ? (
                            <Pressable onPress={() => markPrayerQadaCompleted(targetDateKey, k)} style={{ backgroundColor: theme.coral }} className="rounded-xl px-3 py-1.5">
                              <Text className="text-white text-[10px] font-black">قضيتُها ✓</Text>
                            </Pressable>
                          ) : started ? (
                            <Pressable onPress={() => markPrayerLogged(targetDateKey, k, true, true)} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1.5">
                              <Text className="text-white text-[10px] font-black">صليت ✓</Text>
                            </Pressable>
                          ) : (
                            <Text style={{ color: theme.textMuted }} className="text-[10px]">قادمة</Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                  <NafsiQadaModalSection theme={theme} pendingQada={pendingQada} onCloseParent={onClose} />
                  <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
                    <Text style={{ color: theme.gold }} className="text-xs font-black text-right">تعديل رؤية الهلال (±١ يوم)</Text>
                    <View className="flex-row-reverse gap-1.5">
                      {[-1, 0, 1].map((v) => (
                        <Pressable key={v} onPress={() => setHijri(v)} style={{ backgroundColor: hijriOffset === v ? theme.sage : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center">
                          <Text style={{ color: hijriOffset === v ? '#FFF' : theme.textPrimary }} className="text-xs font-bold">{v === 0 ? 'أم القرى' : v > 0 ? `+${v}` : `${v}`}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                </>
              ) : sec === 'ahwal' ? (
                <>
                  <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2.5">
                    <Text style={{ color: theme.gold }} className="text-xs font-black text-right">كيف صلّاها النبي ﷺ (شرح الصلوات والسنن)</Text>
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">اضغط على أي صلاة لمعرفة عدد الركعات، السور المأثورة، وأذكار الركوع والسجود والتسليم:</Text>
                    <View className="flex-row-reverse flex-wrap gap-1.5">
                      {PROPHETIC_12_STATIONS.filter((st) => st.howToStepsAr?.length && st.id !== 'wakeup' && st.id !== 'sleep').map((st) => (
                        <Pressable
                          key={st.id}
                          onPress={() => handleOpenGuide({ titleAr: st.titleAr, authenticText: st.evidenceTextAr, whyEvidenceAr: st.whyAr, sourceCitation: st.sourceCitationAr, grade: st.grade, disputeNote: st.disputeNoteAr, howToStepsAr: st.howToStepsAr })}
                          style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                          className="rounded-xl border px-3 py-1.5"
                        >
                          <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">{st.titleAr}</Text>
                        </Pressable>
                      ))}
                      <Pressable
                        onPress={() => handleOpenGuide(ISTIKHARA_GUIDE_SPEC)}
                        style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                        className="rounded-xl border px-3 py-1.5"
                      >
                        <Text style={{ color: theme.sage }} className="text-[11px] font-black">صلاة الاستخارة</Text>
                      </Pressable>
                    </View>
                  </View>
                  <Text style={{ color: theme.sage }} className="text-xs font-black text-right">أذكار الأحوال اليومية:</Text>
                  {CONTEXTUAL_DAILY_ADHKAR.map((c) => (
                    <View key={c.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-1">
                      <Text style={{ color: theme.gold }} className="text-xs font-black text-right">{c.titleAr}</Text>
                      <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{c.textAr}</Text>
                      <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{c.noteAr}</Text>
                    </View>
                  ))}
                  <Text style={{ color: theme.sage }} className="text-xs font-black text-right pt-1">السنن المهجورة:</Text>
                  {ABANDONED_SUNAN_QUICK.map((s) => (
                    <View key={s.title} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1">
                      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{s.title}</Text>
                      <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{s.body}</Text>
                    </View>
                  ))}
                </>
              ) : (
                <View style={{ backgroundColor: theme.surface, borderColor: theme.coral }} className="rounded-3xl border p-4 gap-3">
                  <Text style={{ color: theme.coral }} className="text-sm font-black text-right">{SCARY_DREAM_PROTOCOL.titleAr}</Text>
                  {SCARY_DREAM_PROTOCOL.steps.map((st) => <Text key={st} style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{st}</Text>)}
                  <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 gap-1">
                    <Text style={{ color: theme.sage }} className="text-[11px] font-black text-right">ذكر من تعارّ من الليل:</Text>
                    <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{SCARY_DREAM_PROTOCOL.taarNightDhikr}</Text>
                  </View>
                  <Pressable onPress={() => { onClose(); router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never); }} style={{ backgroundColor: theme.coral }} className="rounded-2xl py-3 items-center">
                    <Text className="text-white text-xs font-black">فتح قسم الرؤى والأحلام الكامل</Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <AchievementDashboardModal visible={dashOpen} onClose={handleCloseDash} />
      <EvidenceModal visible={Boolean(guidePayload)} payload={guidePayload} onClose={handleCloseGuide} />
    </>
  );
}