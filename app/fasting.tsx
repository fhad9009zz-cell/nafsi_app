import { useRouter } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { I18nManager, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExcuseAndFiqhCard } from '@/components/fasting/ExcuseAndFiqhCard';
import { useNafsiTheme } from '@/constants/theme';
import { formatGregorianDateKey, getUmmAlQuraHijriParts } from '@/lib/propheticTimeEngine';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useFastingStore } from '@/store/useFastingStore';
import { shiftPrayerDateKey, usePrayerStreakStore } from '@/store/usePrayerStreakStore';

const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const;
const HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'] as const;

interface FastingTopicPoint {
  heading: string;
  detail: string;
  reference: string;
}

interface FastingEtiquetteTopic {
  id: string;
  title: string;
  subtitle: string;
  tone: 'sage' | 'gold';
  points: readonly FastingTopicPoint[];
}

const FASTING_ETIQUETTE_TOPICS: readonly FastingEtiquetteTopic[] = [
  {
    id: 'sunan',
    title: 'سنن الصيام وذكر الفطر الصحيح',
    subtitle: 'السحور، تعجيل الفطر، والدعاء المأثور',
    tone: 'sage',
    points: [
      {
        heading: 'السحور وتأخيره',
        detail: 'في السحور بركة عظيمة وإعانة على الطاعة، ويُسن تأخيره إلى قبيل أذان الفجر ما لم يخشَ طلوع الفجر.',
        reference: 'قال ﷺ: «تَسَحَّرُوا فَإِنَّ فِي السَّحُورِ بَرَكَةً» (متفق عليه).',
      },
      {
        heading: 'تعجيل الفطر بعد التحقق من الغروب',
        detail: 'يُستحب المبادرة بالإفطار فور غروب الشمس على رطب، فإن لم يجد فعلى تمر، فإن لم يجد فعلى الماء.',
        reference: 'قال ﷺ: «لَا يَزَالُ النَّاسُ بِخَيْرٍ مَا عَجَّلُوا الْفِطْرَ» (متفق عليه).',
      },
      {
        heading: 'ذكر الفطر الثابت في السنة',
        detail: 'يقول الصائم عند إفطاره الذكر النبوي الصحيح الثابت، ويدعو الله بما شاء من خيري الدنيا والآخرة.',
        reference: '«ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللَّهُ» (رواه أبو داود وحسنه الألباني).',
      },
    ],
  },
  {
    id: 'contemporary',
    title: 'أحكام المفطرات المعاصرة',
    subtitle: 'وفق فتاوى الشيخين ابن باز وابن عثيمين واللجنة الدائمة',
    tone: 'gold',
    points: [
      {
        heading: 'بخاخ الربو',
        detail: 'لا يفطر الصائم؛ لأنه غاز مضغوط يصل إلى الرئة لتوسيع الشعب الهوائية وليس طعاماً ولا شراباً ولا في معناهما.',
        reference: 'فتوى الشيخ ابن باز والشيخ ابن عثيمين واللجنة الدائمة.',
      },
      {
        heading: 'قطرات العين والأذن',
        detail: 'لا تفطر الصائم على القول الراجح؛ لأن العين والأذن ليستا منفذاً معتاداً للطعام والشراب إلى المعدة. أما قطرة الأنف فيُحذر من وصولها إلى الحلق.',
        reference: 'فتاوى ابن باز وابن عثيمين؛ لحديث: «وَبَالِغْ فِي الِاسْتِنْشَاقِ إِلَّا أَنْ تَكُونَ صَائِماً» (صححه الألباني).',
      },
      {
        heading: 'سحب الدم للتحليل والإبر',
        detail: 'سحب الدم اليسير للتحليل لا يفطر، وكذلك الإبر العلاجية غير المغذية بالعضل أو الوريد. أما الإبر والمحاليل المغذية فتفطر لأنها تقوم مقام الأكل والشرب.',
        reference: 'فتاوى الشيخ ابن باز والشيخ ابن عثيمين واللجنة الدائمة.',
      },
    ],
  },
  {
    id: 'etiquette',
    title: 'صون الصيام عن اللغو والرفث',
    subtitle: 'حفظ اللسان والجوارح وتحقيق مقصود التقوى',
    tone: 'sage',
    points: [
      {
        heading: 'ترك قول الزور والجهل',
        detail: 'ليست حقيقة الصيام مجرد الإمساك عن الطعام والشراب، بل صون اللسان عن الكذب والغيبة والنميمة والشتم والفحش.',
        reference: 'قال ﷺ: «مَنْ لَمْ يَدَعْ قَوْلَ الزُّورِ وَالْعَمَلَ بِهِ وَالْجَهْلَ، فَلَيْسَ لِلَّهِ حَاجَةٌ فِي أَنْ يَدَعَ طَعَامَهُ وَشَرَابَهُ» (رواه البخاري).',
      },
      {
        heading: 'الحلم وكظم الغيظ عند الأذى',
        detail: 'إذا تعرّض الصائم لإساءة أو استفزاز فلا يقابل السيئة بمثلها، بل يذكر نفسه والآخر بعظمة العبادة.',
        reference: 'قال ﷺ: «وَإِذَا كَانَ يَوْمُ صَوْمِ أَحَدِكُمْ فَلَا يَرْفُثْ وَلَا يَصْخَبْ، فَإِنْ سَابَّهُ أَحَدٌ أَوْ قَاتَلَهُ فَلْيَقُلْ: إِنِّي امْرُؤٌ صَائِمٌ» (متفق عليه).',
      },
    ],
  },
];

export default function FastingPlannerScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const rowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';

  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const {
    qadaOwedCount,
    qadaCompletedCount,
    fastedDates,
    excuseModeActive,
    excuseStartDateKey,
    adjustQadaOwed,
    logQadaDayFasted,
    toggleSunnahFastDay,
  } = useFastingStore();

  const excuseDates = usePrayerStreakStore((s) => s.excuseDates);
  const excuseEndTimestamp = usePrayerStreakStore((s) => s.excuseEndTimestamp);
  const setExcuseDay = usePrayerStreakStore((s) => s.setExcuseDay);
  const setExcuseEndTimestamp = usePrayerStreakStore((s) => s.setExcuseEndTimestamp);
  const recomputePrayerStreak = usePrayerStreakStore((s) => s.recomputePrayerStreak);
  const todayKey = formatGregorianDateKey(new Date());

  const [openTopicId, setOpenTopicId] = useState<string | null>('sunan');

  const prevExcuseActiveRef = useRef(excuseModeActive);
  const lastExcuseStartRef = useRef<string | null>(excuseStartDateKey);

  useEffect(() => {
    let changed = false;
    if (excuseModeActive) {
      const startKey = excuseStartDateKey ?? lastExcuseStartRef.current ?? todayKey;
      lastExcuseStartRef.current = startKey;
      if (excuseEndTimestamp !== undefined) {
        setExcuseEndTimestamp(undefined);
      }
      let cursor = startKey;
      for (let i = 0; i < 20 && cursor <= todayKey; i += 1) {
        if (!excuseDates[cursor]) {
          setExcuseDay(cursor, true);
          changed = true;
        }
        cursor = shiftPrayerDateKey(cursor, 1);
      }
      if (!excuseDates[todayKey]) {
        setExcuseDay(todayKey, true);
        changed = true;
      }
      if (changed) recomputePrayerStreak(todayKey, true);
    } else if (prevExcuseActiveRef.current) {
      const startKey = lastExcuseStartRef.current;
      if (startKey) {
        let cursor = startKey;
        for (let i = 0; i < 20 && cursor < todayKey; i += 1) {
          if (!excuseDates[cursor]) {
            setExcuseDay(cursor, true);
            changed = true;
          }
          cursor = shiftPrayerDateKey(cursor, 1);
        }
      }
      if (excuseDates[todayKey]) {
        setExcuseDay(todayKey, false);
        changed = true;
      }
      setExcuseEndTimestamp(Date.now());
      lastExcuseStartRef.current = null;
      recomputePrayerStreak(todayKey, false);
    }
    prevExcuseActiveRef.current = excuseModeActive;
  }, [
    excuseModeActive,
    excuseStartDateKey,
    todayKey,
    excuseDates,
    excuseEndTimestamp,
    setExcuseDay,
    setExcuseEndTimestamp,
    recomputePrayerStreak,
  ]);

  const ramadanInfo = useMemo(() => {
    const now = new Date();
    const todayHijri = getUmmAlQuraHijriParts(now, hijriDayOffset);
    if (todayHijri.monthNumber === 9) {
      return { inRamadan: true, dayNum: todayHijri.day, daysLeft: 0, year: todayHijri.year };
    }
    for (let i = 1; i <= 370; i += 1) {
      const probe = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const ph = getUmmAlQuraHijriParts(probe, hijriDayOffset);
      if (ph.monthNumber === 9) {
        return { inRamadan: false, dayNum: 0, daysLeft: i, year: ph.year };
      }
    }
    const targetYear = todayHijri.monthNumber > 9 ? todayHijri.year + 1 : todayHijri.year;
    return { inRamadan: false, dayNum: 0, daysLeft: 0, year: targetYear };
  }, [hijriDayOffset]);

  const upcomingDays = useMemo(() => {
    const out: { key: string; title: string; hijriLabel: string; tag: string }[] = [];
    const base = new Date();
    for (let i = 0; i < 35 && out.length < 8; i += 1) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      const h = getUmmAlQuraHijriParts(d, hijriDayOffset);
      const wd = d.getDay();
      const hd = h.day;
      const isWhite = hd === 13 || hd === 14 || hd === 15;
      const isMonThu = wd === 1 || wd === 4;
      if (!isWhite && !isMonThu) continue;
      const key = formatGregorianDateKey(d);
      const monthName = HIJRI_MONTHS[Math.max(0, Math.min(11, h.monthNumber - 1))] ?? '';
      const tag = isWhite ? 'الأيام البيض' : wd === 1 ? 'سنة الإثنين' : 'سنة الخميس';
      out.push({
        key,
        title: i === 0 ? `اليوم (${WEEKDAYS[wd]})` : WEEKDAYS[wd],
        hijriLabel: `${hd} ${monthName} ${h.year} هـ`,
        tag,
      });
    }
    return out;
  }, [hijriDayOffset]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View
        style={{ borderBottomColor: theme.border, flexDirection: rowDirection }}
        className="items-center justify-between px-4 py-3 border-b"
      >
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/explore');
          }}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-10 h-10 rounded-full items-center justify-center active:opacity-80"
        >
          <ArrowRight size={19} color={theme.textPrimary} />
        </Pressable>
        <View className="items-end flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">
            مفكرة الصيام والقضاء ورمضان
          </Text>
          <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">
            ضبط الفرض والقضاء وصيام السنة
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 32,
          gap: 14,
          width: '100%',
          maxWidth: 720,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-3xl border p-4 items-center gap-1.5">
          <Calendar size={22} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-xs font-black">
            {ramadanInfo.inRamadan
              ? `مبارك عليكم شهر رمضان ${ramadanInfo.year} هـ`
              : `العد التنازلي لشهر رمضان ${ramadanInfo.year} هـ`}
          </Text>
          <Text style={{ color: theme.textPrimary }} className="text-2xl font-black">
            {ramadanInfo.inRamadan ? `اليوم ${ramadanInfo.dayNum} من رمضان` : `متبقي ${ramadanInfo.daysLeft} يوماً`}
          </Text>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-center leading-5">
            «اللَّهُمَّ أَهِلَّهُ عَلَيْنَا بِالْيُمْنِ وَالإِيمَانِ، وَالسَّلامَةِ وَالإِسْلامِ، رَبِّي وَرَبُّكَ اللَّهُ» (رواه الترمذي وصححه الألباني)
          </Text>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-3">
          <View style={{ flexDirection: rowDirection }} className="items-center justify-between">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black">
              أيام القضاء المتبقية عليك
            </Text>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-3 py-1">
              <Text style={{ color: theme.sage }} className="text-xs font-bold">
                قضيت: {qadaCompletedCount} يوم
              </Text>
            </View>
          </View>
          <View className="flex-row items-center justify-center gap-5 py-1">
            <Pressable
              onPress={() => adjustQadaOwed(-1)}
              style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
              className="w-11 h-11 rounded-2xl border items-center justify-center active:opacity-80"
            >
              <Minus size={18} color={theme.textPrimary} />
            </Pressable>
            <View className="items-center">
              <Text style={{ color: qadaOwedCount > 0 ? theme.gold : theme.sage }} className="text-3xl font-black">
                {qadaOwedCount}
              </Text>
              <Text style={{ color: theme.textMuted }} className="text-xs">
                أيام متبقية
              </Text>
            </View>
            <Pressable
              onPress={() => adjustQadaOwed(1)}
              style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
              className="w-11 h-11 rounded-2xl border items-center justify-center active:opacity-80"
            >
              <Plus size={18} color={theme.textPrimary} />
            </Pressable>
          </View>
          {qadaOwedCount > 0 ? (
            <Pressable
              onPress={() => logQadaDayFasted(todayKey)}
              style={{ backgroundColor: theme.sage, flexDirection: rowDirection }}
              className="rounded-2xl py-2.5 items-center justify-center gap-1.5 active:opacity-85"
            >
              <Check size={15} color="#FFF" />
              <Text className="text-white text-xs font-black">صمتُ يوماً من القضاء اليوم (إنقاص 1)</Text>
            </Pressable>
          ) : (
            <View
              style={{ backgroundColor: theme.sageSoftBg, flexDirection: rowDirection }}
              className="rounded-2xl py-2 px-3 items-center justify-center gap-1.5"
            >
              <CheckCircle2 size={14} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-xs font-bold">
                لا توجد أيام قضاء مسجلة عليك حالياً
              </Text>
            </View>
          )}
          <View
            style={{ backgroundColor: theme.surfaceElevated, flexDirection: rowDirection }}
            className="rounded-2xl p-3 items-start gap-2"
          >
            <ShieldCheck size={15} color={theme.sage} />
            <Text style={{ color: theme.textSecondary }} className="flex-1 text-xs text-right leading-5">
              فتاوى ابن باز وابن عثيمين: يجب المبادرة بقضاء ما فات من رمضان قبل دخول رمضان التالي وتقديم الفرض على التطوع المطلق، ويجوز القضاء متتابعاً أو متفرقاً.
            </Text>
          </View>
        </View>

        <ExcuseAndFiqhCard todayKey={todayKey} inRamadan={ramadanInfo.inRamadan} />

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5">
          <View style={{ flexDirection: rowDirection }} className="items-center justify-between gap-2">
            <View style={{ flexDirection: rowDirection }} className="items-center gap-2 flex-1">
              <View style={{ backgroundColor: theme.sageSoftBg }} className="w-8 h-8 rounded-2xl items-center justify-center">
                <BookOpen size={16} color={theme.sage} />
              </View>
              <View className="items-end flex-1">
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
                  آداب الصيام وأحكام المفطرات المعاصرة
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-xs text-right">
                  اضغط على أي بطاقة لعرض الضوابط والأدلة الصحيحة
                </Text>
              </View>
            </View>
          </View>

          {FASTING_ETIQUETTE_TOPICS.map((topic) => {
            const expanded = openTopicId === topic.id;
            const accentColor = topic.tone === 'gold' ? theme.gold : theme.sage;
            const softBg = topic.tone === 'gold' ? theme.goldSoftBg : theme.sageSoftBg;

            return (
              <View
                key={topic.id}
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: expanded ? accentColor : theme.border,
                }}
                className="rounded-2xl border overflow-hidden"
              >
                <Pressable
                  onPress={() => setOpenTopicId((prev) => (prev === topic.id ? null : topic.id))}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  style={{ flexDirection: rowDirection }}
                  className="px-3.5 py-3 items-center justify-between gap-2"
                >
                  <View className="flex-1 items-end">
                    <Text style={{ color: expanded ? accentColor : theme.textPrimary }} className="text-[13px] font-black text-right">
                      {topic.title}
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-0.5">
                      {topic.subtitle}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: softBg }} className="w-7 h-7 rounded-xl items-center justify-center">
                    {expanded ? <ChevronUp size={15} color={accentColor} /> : <ChevronDown size={15} color={accentColor} />}
                  </View>
                </Pressable>

                {expanded ? (
                  <View style={{ borderTopColor: theme.border, backgroundColor: theme.surface }} className="border-t px-3.5 py-3 gap-2.5">
                    {topic.points.map((pt) => (
                      <View
                        key={pt.heading}
                        style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                        className="rounded-2xl border p-3 gap-1"
                      >
                        <Text style={{ color: accentColor }} className="text-xs font-black text-right">
                          {pt.heading}
                        </Text>
                        <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">
                          {pt.detail}
                        </Text>
                        <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5 font-semibold mt-0.5">
                          {pt.reference}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
            أقرب أيام صيام السنة القادمة
          </Text>
          {upcomingDays.map((item) => {
            const done = fastedDates[item.key] === 'sunnah';
            return (
              <Pressable
                key={item.key}
                onPress={() => toggleSunnahFastDay(item.key)}
                style={{
                  backgroundColor: done ? theme.sageSoftBg : theme.surfaceElevated,
                  borderColor: done ? theme.sage : theme.border,
                  flexDirection: rowDirection,
                }}
                className="rounded-2xl border px-3.5 py-2.5 items-center justify-between"
              >
                <View className="items-end flex-1">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
                    {item.title} • {item.tag}
                  </Text>
                  <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">
                    {item.hijriLabel}
                  </Text>
                </View>
                <View style={{ backgroundColor: done ? theme.sage : theme.surface }} className="rounded-xl px-3 py-1.5">
                  <Text style={{ color: done ? '#FFF' : theme.sage }} className="text-xs font-bold">
                    {done ? 'صمتُه ✓' : 'تعليم كصائم'}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}