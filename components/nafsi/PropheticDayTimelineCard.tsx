import { useRouter } from 'expo-router';
import { BellRing, Check, Clock, Moon, Sparkles, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import type { NafsiThemePalette } from '@/constants/theme';
import { formatTaskCountdownAr } from '@/lib/propheticTimeEngine';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useFastingStore } from '@/store/useFastingStore';
import { FIVE_PRAYER_KEYS, PRAYER_LABELS_AR, usePrayerStreakStore, type DailyPrayerKey } from '@/store/usePrayerStreakStore';
import type { PropheticDaySnapshot } from '@/types/phase2';

export interface TimelineSlot {
  id: string; startHour: number; endHour: number; title: string;
  actionSummary: string; adhanAndPrayerGuide: string; abandonedSunnah: string;
  hasTimer: boolean; timerLabel?: string;
}

export const PROPHETIC_DAY_FLOW: readonly TimelineSlot[] = [
  { id: 'sahar_tahajjud', startHour: 0, endHour: 5, title: 'الثلث الأخير من الليل والسحر', actionSummary: 'الوضوء، التهجد مثنى مثنى، الاستغفار، والوتر قبل الفجر.', adhanAndPrayerGuide: 'عند أذان الفجر: أجب المؤذن، وعند «الصلاة خير من النوم» قل مثلها، ثم ركعتي الفجر (الكافرون والإخلاص).', abandonedSunnah: 'أداء الوتر آخر الليل، وإن فاته قضاه في الضحى شفعاً.', hasTimer: true, timerLabel: 'ينتهي بأذان الفجر' },
  { id: 'fajr_morning', startHour: 5, endHour: 7, title: 'الفجر وأذكار الصباح', actionSummary: 'الاستغفار 3، اللهم أنت السلام، التسبيح 33 وختم المائة بالأصابع، آية الكرسي، المعوذات 3، وأذكار الصباح.', adhanAndPrayerGuide: 'بين الأذان والإقامة الدعاء لا يُرد؛ ودبر السلام من الفريضة تأتي الأذكار فوراً قبل أي نافلة.', abandonedSunnah: 'تقديم أذكار الفريضة على النافلة، وعقد التسبيح بالأصابع، والسواك.', hasTimer: true, timerLabel: 'نافذة الصباح قبل الشروق' },
  { id: 'duha_midday', startHour: 7, endHour: 12, title: 'الضحى والورد والذكر المطلق', actionSummary: 'صلاة الضحى (ركعتان فأكثر)، الورد القرآني، والذكر المطلق.', adhanAndPrayerGuide: 'اجتنب صلاة التطوع قبل الظهر بـ 15–20 دقيقة عند وقوف الشمس.', abandonedSunnah: 'التيامن في الشأن كله (التنعل والترجل والطهور والسواك) وبقاء الذكر المطلق بلا مؤقت.', hasTimer: true, timerLabel: 'ينتهي قبل الزوال' },
  { id: 'dhuhr_window', startHour: 12, endHour: 15, title: 'الظهر والسنن الرواتب', actionSummary: 'إجابة المؤذن، 4 قبل الظهر بتسليمتين، الفريضة والأذكار (المعوذات مرة)، وركعتان بعدها.', adhanAndPrayerGuide: 'عند الحيعلتين «لا حول ولا قوة إلا بالله»، ومع الشهادتين «رضيت بالله رباً...»، ثم الصلاة ودعاء الوسيلة.', abandonedSunnah: 'جلسة الاستراحة الخفيفة في الصلاة، وقضاء سنة الظهر القبلية الفائتة بعدها.', hasTimer: true, timerLabel: 'دخول وخروج الظهر' },
  { id: 'asr_evening', startHour: 15, endHour: 17, title: 'العصر وأذكار المساء', actionSummary: '4 قبل العصر بتسليمتين، الفريضة والأذكار، ثم ختم النهار بأذكار المساء قبل الغروب.', adhanAndPrayerGuide: 'في أذكار المساء: «بسم الله الذي لا يضر مع اسمه شيء...» ثلاثاً، و«رضيت بالله رباً...».', abandonedSunnah: 'صلاة 4 ركعات قبل العصر، وتحصين ختام النهار قبل الغروب.', hasTimer: true, timerLabel: 'الأفضل قبل الغروب' },
  { id: 'maghrib_isha', startHour: 17, endHour: 21, title: 'المغرب والعشاء وآيتا البقرة', actionSummary: 'ركعتان قبل إقامة المغرب، الفريضة والأذكار (المعوذات 3)، الراتبة، والعشاء وآيتا آخر البقرة.', adhanAndPrayerGuide: 'اقرأ الآيتين من آخر سورة البقرة ليلاً فإنهما تكفيانك، وقدّم الذكر على الراتبة.', abandonedSunnah: 'ركعتان خفيفتان بين أذان المغرب وإقامته، والسواك عند دخول المنزل.', hasTimer: true, timerLabel: 'وقتا المغرب والعشاء' },
  { id: 'sleep_shield', startHour: 21, endHour: 24, title: 'النوم والتحصين وإسعاف الرؤيا', actionSummary: 'الوضوء، آية الكرسي، المعوذات 3×، التسبيح 33/33/34، والاستغفار عند المضجع.', adhanAndPrayerGuide: 'إن أفزعتك رؤيا فطبّق البروتوكول النبوي الليلي، وإن خفت ألا تقوم فأوتر قبل النوم.', abandonedSunnah: 'أذكار الخلاء («اللهم إني أعوذ بك من الخبث والخبائث» و«غفرانك») والوضوء قبل المنام.', hasTimer: false },
];

const WEEKDAYS_H = [
  'الأحد: بدء الخلق؛ يجوز صيامه ولا عبادة أسبوعية خاصة له.',
  'الإثنين: تُعرض الأعمال ويُستحب صيامه (أفضل أجراً من الاقتصار على البيض).',
  'الثلاثاء: البرنامج النبوي اليومي العام دون تخصيص عبادة مستقلة.',
  'الأربعاء: البرنامج النبوي اليومي العام كالثلاثاء.',
  'الخميس: تُعرض الأعمال ويُستحب صيامه، وبغروبه تبدأ ليلة الجمعة.',
  'الجمعة: الغسل والطيب والسواك والتبكير والكهف والصلاة ﷺ وساعة الإجابة، ويُنهى عن إفراده بالصوم.',
  'السبت: يجوز صيامه فرضاً أو تطوعاً (حديث النهي ضعيف شاذ عند ابن باز).',
];

function FadingPrayerPill({ label, theme, reduceMotion, onDone }: {
  label: string; theme: NafsiThemePalette; reduceMotion: boolean; onDone: () => void;
}) {
  const op = useSharedValue(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);
  const anim = useAnimatedStyle(() => ({ opacity: op.value }));
  const trigger = () => {
    if (reduceMotion) { onDone(); return; }
    if (timerRef.current) return;
    op.value = withTiming(0, { duration: 220 });
    timerRef.current = setTimeout(() => { timerRef.current = null; onDone(); }, 225);
  };
  return (
    <Animated.View layout={reduceMotion ? undefined : LinearTransition.duration(200)} style={anim}>
      <Pressable onPress={trigger} style={{ backgroundColor: theme.isDark ? 'rgba(14, 19, 25, 0.90)' : 'rgba(255, 255, 255, 0.92)', borderColor: theme.sage }} className="rounded-full border px-3 py-1.5 flex-row-reverse items-center gap-1">
        <Check size={12} color={theme.sage} />
        <Text style={{ color: theme.sage }} className="text-[11px] font-black">صليت {label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function PropheticDayTimelineCard({ snapshot, theme, upcomingFastPrep, onPraise, externalDetailsOpen, onCloseExternalDetails }: {
  snapshot: PropheticDaySnapshot; theme: NafsiThemePalette;
  upcomingFastPrep?: { titleAr: string; detailAr: string } | null;
  onPraise: (msg: string) => void;
  externalDetailsOpen?: boolean; onCloseExternalDetails?: () => void;
}) {
  const router = useRouter();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const dayLog = usePrayerStreakStore((s) => s.logsByDate[snapshot.gregorianDateKey]);
  const currentStreak = usePrayerStreakStore((s) => s.currentStreakDays);
  const togglePrayerLogged = usePrayerStreakStore((s) => s.togglePrayerLogged);
  const isExcuseLogged = usePrayerStreakStore((s) => Boolean(s.excuseDates[snapshot.gregorianDateKey]));
  const setExcuseDay = usePrayerStreakStore((s) => s.setExcuseDay);
  const excuseModeActive = useFastingStore((s) => s.excuseModeActive);
  useEffect(() => { if (excuseModeActive && !isExcuseLogged) setExcuseDay(snapshot.gregorianDateKey, true); }, [excuseModeActive, isExcuseLogged, snapshot.gregorianDateKey, setExcuseDay]);

  const hourNow = new Date().getHours();
  const liveSlot = useMemo(() => PROPHETIC_DAY_FLOW.find((s) => hourNow >= s.startHour && hourNow < s.endHour) ?? PROPHETIC_DAY_FLOW[0], [hourNow]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dismissedKeys, setDismissedKeys] = useState<Record<string, boolean>>({});
  const [detailsOpen, setDetailsOpen] = useState(false);

  const modalVisible = detailsOpen || Boolean(externalDetailsOpen);
  const closeModal = () => { setDetailsOpen(false); onCloseExternalDetails?.(); };
  const activeSlot = PROPHETIC_DAY_FLOW.find((s) => s.id === selectedId) ?? liveSlot;
  const remainingPrayers = FIVE_PRAYER_KEYS.filter((k) => !dayLog?.prayers?.[k]);
  const nextTimer = liveSlot.hasTimer ? (formatTaskCountdownAr(snapshot.nextPrayerTime.getTime()) ?? liveSlot.timerLabel) : null;
  const cardBg = theme.isDark ? 'rgba(14, 19, 25, 0.88)' : 'rgba(255, 255, 255, 0.90)';
  const slotDoneKey = `${snapshot.gregorianDateKey}:${liveSlot.id}`;
  const isSlotDismissed = Boolean(dismissedKeys[slotDoneKey]);
  const dayGuide = WEEKDAYS_H[new Date().getDay()] ?? WEEKDAYS_H[0];
  const alertTitle = snapshot.prohibitedPrayerWindow?.titleAr ?? snapshot.answerWindow?.titleAr ?? upcomingFastPrep?.titleAr ?? liveSlot.title;
  const alertBody = snapshot.prohibitedPrayerWindow?.guidanceAr ?? snapshot.answerWindow?.subtitleAr ?? upcomingFastPrep?.detailAr ?? liveSlot.actionSummary;

  const handleCompletePrayer = (k: DailyPrayerKey) => {
    const res = togglePrayerLogged(snapshot.gregorianDateKey, k, true);
    onPraise(res.isDayCompleteNow ? `تقبّل الله! أتممت الصلوات الخمس اليوم (تتابع ${res.currentStreakDays} يوم) ✓` : `تقبّل الله صلاة ${PRAYER_LABELS_AR[k]} ✓`);
  };

  return (
    <View className="gap-2">
      {!excuseModeActive && remainingPrayers.length > 0 ? (
        <View className="flex-row-reverse flex-wrap gap-1.5">
          {remainingPrayers.map((k) => <FadingPrayerPill key={k} label={PRAYER_LABELS_AR[k]} theme={theme} reduceMotion={reduceMotion} onDone={() => handleCompletePrayer(k)} />)}
        </View>
      ) : null}

      {!isSlotDismissed ? (
        <View style={{ backgroundColor: cardBg, borderColor: snapshot.prohibitedPrayerWindow ? theme.coral : theme.gold }} className="rounded-3xl border px-3.5 py-2.5 gap-1.5">
          <View className="flex-row-reverse items-center justify-between gap-2">
            <View className="flex-row-reverse items-center gap-1.5 flex-1">
              <BellRing size={14} color={snapshot.prohibitedPrayerWindow ? theme.coral : theme.gold} />
              <Text numberOfLines={1} style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{alertTitle}</Text>
            </View>
            {nextTimer ? (
              <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-2 py-0.5 flex-row-reverse items-center gap-1">
                <Clock size={10} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-black">{nextTimer}</Text>
              </View>
            ) : <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">بلا مؤقت</Text>}
          </View>
          <Text numberOfLines={2} style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-4">{alertBody}</Text>
          <View className="flex-row-reverse items-center justify-between gap-1.5 pt-0.5">
            <Pressable onPress={() => { setDismissedKeys((p) => ({ ...p, [slotDoneKey]: true })); onPraise(`أحسنت! بارك الله في وقتك (${liveSlot.title}) ✓`); }} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1 flex-row-reverse items-center gap-1">
              <Check size={11} color="#FFF" /><Text className="text-white text-[10px] font-black">أتممت</Text>
            </Pressable>
            <View className="flex-row-reverse items-center gap-1.5">
              {(liveSlot.id === 'sahar_tahajjud' || liveSlot.id === 'sleep_shield') ? (
                <Pressable onPress={() => router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never)} style={{ backgroundColor: theme.coralSoftBg }} className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1">
                  <Moon size={11} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-[10px] font-bold">أفزعتني رؤيا</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => setDetailsOpen(true)} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1">
                <Text style={{ color: theme.gold }} className="text-[10px] font-bold">التفاصيل والخريطة</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={closeModal}>
        <View className="flex-1 bg-black/60 justify-end pt-14">
          <View style={{ backgroundColor: theme.background, borderTopColor: theme.gold }} className="max-h-[86%] rounded-t-3xl border-t overflow-hidden">
            <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-5 py-3.5 border-b">
              <Pressable onPress={closeModal} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable>
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black">تفاصيل اليوم النبوي والمواقيت</Text>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }} showsVerticalScrollIndicator={false}>
              <PrayerStripCard snapshot={snapshot} />
              <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
                <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-black">سجل الصلوات اليوم</Text><Text style={{ color: theme.gold }} className="text-[11px] font-black">تتابع {currentStreak} يوم</Text></View>
                <View className="flex-row-reverse gap-1.5">{FIVE_PRAYER_KEYS.map((k) => { const d = Boolean(dayLog?.prayers?.[k]); return (<Pressable key={k} onPress={() => togglePrayerLogged(snapshot.gregorianDateKey, k, true)} style={{ backgroundColor: d ? theme.sageSoftBg : theme.surfaceElevated, borderColor: d ? theme.sage : theme.border }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: d ? theme.sage : theme.textSecondary }} className="text-[11px] font-bold">{PRAYER_LABELS_AR[k]} {d ? '✓' : ''}</Text></Pressable>); })}</View>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">فقه القضاء (ابن باز): من فاتته صلاة بنوم أو نسيان قضاها مرتبة، ويقدّم الحاضرة إذا ضاق وقتها.</Text>
              </View>
              <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2">
                <Text style={{ color: theme.gold }} className="text-xs font-black text-right">{activeSlot.title}</Text>
                <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">{activeSlot.actionSummary}</Text>
                <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">• الأذان والصلاة: {activeSlot.adhanAndPrayerGuide}</Text>
                <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right leading-5">• سنة مهجورة: {activeSlot.abandonedSunnah}</Text>
                <View className="flex-row-reverse flex-wrap gap-1.5 pt-1">{PROPHETIC_DAY_FLOW.map((sl) => (<Pressable key={sl.id} onPress={() => setSelectedId(sl.id)} style={{ backgroundColor: sl.id === activeSlot.id ? theme.gold : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1"><Text style={{ color: sl.id === activeSlot.id ? theme.onGold : theme.textPrimary }} className="text-[10px] font-bold">{sl.title.split(' ')[0]}</Text></Pressable>))}</View>
              </View>
              <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-1.5">
                <View className="flex-row-reverse items-center gap-1.5"><Sparkles size={14} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-black">هدي اليوم وأذكار الأحوال (بلا مؤقت)</Text></View>
                <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">{dayGuide}</Text>
                <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">• الخلاء: «بسم الله، اللهم إني أعوذ بك من الخبث والخبائث» و«غفرانك» • الوضوء: التسمية والشهادتان • المنزل والطعام: السواك و«سمّ الله وكل بيمينك وكل مما يليك».</Text>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">• الذكر المطلق (التسبيح، الاستغفار، الصلاة ﷺ) مشروع بكل وقت بلا مؤقت تنازلي.</Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
