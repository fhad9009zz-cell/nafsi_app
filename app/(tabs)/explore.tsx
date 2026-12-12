import { useFocusEffect, useRouter } from 'expo-router';
import {
  BookOpen,
  Compass,
  HandHeart,
  HelpCircle,
  Moon,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExploreSearchResultsList } from '@/components/discovery/ExploreSearchResultsList';
import { QuickWirdPickerModal } from '@/components/nafsi/QuickWirdPickerModal';
import { ExploreEssentialCards } from '@/components/discovery/ExploreEssentialCards';
import { PrayerStreakBadge } from '@/components/nafsi/PrayerStreakBadge';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import { TravelStatusBanner } from '@/components/nafsi/TravelStatusBanner';
import { ExploreShieldCards } from '@/components/discovery/ExploreShieldCards';
import { useNafsiTheme } from '@/constants/theme';
import {
  searchAllExploreSections,
  type ExploreScope,
  type ExploreSearchResult,
} from '@/lib/exploreUniversalSearch';
import { shareAppReferralAsync } from '@/lib/externalShare';
import { getSurahMeta } from '@/lib/quranDb';
import { computePropheticDaySnapshot } from '@/lib/propheticTimeEngine';
import { completeTodayWirdManuallyAsync, getWirdDailySummaryAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { evaluateTravelStatus } from '@/lib/travelFiqh';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useFastingStore } from '@/store/useFastingStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { useTravelStore } from '@/store/useTravelStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useQuranStore } from '@/store/useQuranStore';

const SCOPE_LABELS: { id: ExploreScope; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'quran', label: 'القرآن' },
  { id: 'verify', label: 'اسأل وتحقق والفقه' },
  { id: 'asma_dua', label: 'الأسماء والدعاء' },
  { id: 'adhkar_tasbih', label: 'الأذكار والتسبيح' },
  { id: 'radar_modesty', label: 'العفة والستر والرقية' },
  { id: 'dreams', label: 'الرؤى والأحلام' },
  { id: 'prophets', label: 'الأنبياء والمتون' },
];

export default function ExploreTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const lastPage = useQuranStore((s) => s.lastPage);
  const lastSurah = useQuranStore((s) => s.lastSurah);
  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const leftForAllahCount = useDhikrStore((s) => s.leftForAllahCount);

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<ExploreScope>('all');
  const [results, setResults] = useState<ExploreSearchResult[]>([]);
  const [wirdSummary, setWirdSummary] = useState<WirdDailySummary | null>(null);
  const [wirdPickerOpen, setWirdPickerOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customCoords = useAppPrefsStore((s) => s.customCoords);
  const calculationMethod = useAppPrefsStore((s) => s.calculationMethod);
  const asrJuristic = useAppPrefsStore((s) => s.asrJuristic);
  const manualMinuteOffsets = useAppPrefsStore((s) => s.manualMinuteOffsets);
  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const excuseModeActive = useFastingStore((s) => s.excuseModeActive);
  const travelDist = useTravelStore((s) => s.lastDistanceKm);
  const travelIntent = useTravelStore((s) => s.stayIntent);
  const travelEval = useMemo(() => evaluateTravelStatus(travelDist, travelIntent), [travelDist, travelIntent]);
  const homeSnapshot = useMemo(() => computePropheticDaySnapshot(selectedCityId, new Date(nowTick), { customCoords: locationMode === 'auto_once' ? customCoords : null, calculationMethod, asrJuristic, manualMinuteOffsets, hijriDayOffset, isTraveler: travelEval.canShortenAndJoin, isExcuseMode: excuseModeActive }), [selectedCityId, nowTick, locationMode, customCoords, calculationMethod, asrJuristic, manualMinuteOffsets, hijriDayOffset, travelEval.canShortenAndJoin, excuseModeActive]);

  const refreshWird = useCallback(() => {
    void getWirdDailySummaryAsync().then(setWirdSummary).catch(() => {});
  }, []);

  useFocusEffect(useCallback(() => {
    setNowTick(Date.now()); refreshWird();
  }, [refreshWird]));

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      void searchAllExploreSections(trimmed).then((res) => {
        if (active) setResults(res);
      });
    }, 160);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const filteredResults = useMemo(() => {
    if (scope === 'all') return results.slice(0, 36);
    return results.filter((r) => r.scope === scope).slice(0, 36);
  }, [results, scope]);

  const scopeCounts = useMemo(() => {
    const map: Record<ExploreScope, number> = {
      all: results.length,
      quran: 0,
      verify: 0,
      asma_dua: 0,
      adhkar_tasbih: 0,
      radar_modesty: 0,
      dreams: 0,
      prophets: 0,
    };
    for (const r of results) map[r.scope] += 1;
    return map;
  }, [results]);

  const navigateResult = (item: ExploreSearchResult) => {
    if (item.target.kind === 'quran') {
      router.push({
        pathname: '/quran',
        params: {
          page: String(item.target.page),
          surah: String(item.target.surah),
          ayah: String(item.target.ayah),
        },
      });
      return;
    }
    if (item.target.kind === 'duas') {
      router.push({
        pathname: '/duas',
        params: { tab: item.target.tab, q: item.target.q },
      });
      return;
    }
    if (item.target.kind === 'sadaqah') {
      router.push('/sadaqah' as never);
      return;
    }
    if (item.target.kind === 'tasbih') {
      router.push('/tasbih');
      return;
    }
    if (item.target.kind === 'gaze') {
      router.push({
        pathname: '/gaze',
        params: item.target.tab ? { tab: item.target.tab } : undefined,
      } as never);
      return;
    }
    if (item.target.kind === 'prophets') {
      router.push({ pathname: '/prophets', params: item.target.tab ? { tab: item.target.tab } : undefined } as never);
      return;
    }
    if (item.target.kind === 'dreams') {
      router.push({ pathname: '/dreams', params: item.target.tab ? { tab: item.target.tab, ...(item.target.emergency ? { emergency: '1' } : {}) } : undefined } as never);
      return;
    }
    if (item.target.kind === 'verify') {
      router.push({ pathname: '/verify', params: { ...(item.target.cat ? { cat: item.target.cat } : {}), ...(item.target.q ? { q: item.target.q } : {}) } } as never);
      return;
    }
    if (item.target.kind === 'ruqyah') {
      router.push({
        pathname: '/ruqyah',
        params: item.target.tab ? { tab: item.target.tab } : undefined,
      } as never);
      return;
    }
    router.push({
      pathname: '/modesty',
      params: item.target.tab ? { tab: item.target.tab } : undefined,
    });
  };

  const lastSurahMeta = getSurahMeta(lastSurah);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between gap-2 mb-4">
          <Text
            style={{ color: theme.textPrimary }}
            className="text-2xl font-black text-right"
          >
            الاكتشاف
          </Text>
          <View
            style={{ backgroundColor: theme.sageSoftBg }}
            className="flex-row items-center gap-1 rounded-full px-3 py-1"
          >
            <Sparkles size={13} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
              أوفلاين بالكامل
            </Text>
          </View>
        </View>

        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2 mb-3"
        >
          <Search size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث في القرآن، الأذكار، الأسماء، الفقه..."
            placeholderTextColor={theme.textMuted}
            maxFontSizeMultiplier={1.3}
            style={{ color: theme.textPrimary, minHeight: 44, paddingVertical: 8, paddingHorizontal: 4, fontSize: 14, lineHeight: 22, textAlignVertical: 'center' }}
            className="flex-1 text-right"
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => {
                setQuery('');
                setScope('all');
              }}
            >
              <X size={15} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {query.trim().length >= 2 ? (
          <View className="flex-row flex-wrap gap-2 mb-3.5">
            {SCOPE_LABELS.map((s) => {
              const active = scope === s.id;
              const count = scopeCounts[s.id];
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setScope(s.id)}
                  style={{
                    backgroundColor: active ? theme.sage : theme.surface,
                    borderColor: active ? theme.sage : theme.border,
                    minHeight: 40,
                  }}
                  className="rounded-xl border px-3.5 py-2 justify-center"
                >
                  <Text
                    maxFontSizeMultiplier={1.25}
                    style={{ color: active ? '#FFFFFF' : theme.textPrimary, lineHeight: 20 }}
                    className="text-xs font-bold"
                  >
                    {s.label} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <ExploreSearchResultsList
          query={query}
          filteredResults={filteredResults}
          onSelectResult={navigateResult}
        />

        <View className="gap-3 mb-3">
          <TravelStatusBanner />
          <PrayerStripCard snapshot={homeSnapshot} />
          <PrayerStreakBadge dateKey={homeSnapshot.gregorianDateKey} />
          <View className="flex-row-reverse gap-2.5">
            <Pressable onPress={() => router.push('/(tabs)/majalis')} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="flex-1 rounded-2xl border p-3 flex-row-reverse items-center gap-2"><HelpCircle size={17} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xs font-black">سؤال وجواب</Text></Pressable>
            <Pressable onPress={() => router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never)} style={{ backgroundColor: theme.surface, borderColor: theme.coral }} className="flex-1 rounded-2xl border p-3 flex-row-reverse items-center gap-2"><Moon size={17} color={theme.coral} /><Text style={{ color: theme.textPrimary }} className="text-xs font-black">أفزعتني رؤيا</Text></Pressable>
          </View>
        </View>

        <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1 mb-2.5">
          أولوية يومك: القرآن والعبادات
        </Text>

        <Pressable onPress={() => router.push('/quran')} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 mb-3.5 active:opacity-90">
          <View className="flex-row items-center justify-between gap-2 mb-2.5">
            <View className="flex-row items-center gap-2"><BookOpen size={20} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-lg font-black">القرآن الكريم</Text></View>
            <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-3 py-1"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">604 صفحات كاملة</Text></View>
          </View>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5 mb-3.5">
            نص عثماني مضبوط برواية حفص وبخط مجمع الملك فهد، مع التفسير الميسر والسعدي وابن كثير، 16 قارئاً نقياً آية بآية، وأحكام التجويد والوقف.
          </Text>
          <View className="flex-row items-center justify-between gap-2 mb-3">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">آخر موضع: {lastSurahMeta.name}</Text>
            <View style={{ backgroundColor: theme.sage }} className="rounded-2xl px-4 py-2"><Text className="text-white text-xs font-bold">متابعة من ص {lastPage}</Text></View>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {[{ label: 'سورة الفاتحة', surah: '1' }, { label: 'سورة الكهف', surah: '18' }, { label: 'سورة الملك', surah: '67' }, { label: 'سورة يس', surah: '36' }].map((quick) => (
              <Pressable key={quick.surah} onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/quran', params: { surah: quick.surah } }); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-3 py-1.5">
                <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">{quick.label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>

        {wirdSummary ? (
          <View style={{ backgroundColor: theme.surface, borderColor: wirdSummary.isCompletedToday ? theme.sage : theme.gold }} className="rounded-3xl border p-4 mb-3.5 gap-2.5">
            <View className="flex-row-reverse items-center justify-between gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">خطة الختمة والورد: {wirdSummary.presetTitleAr}</Text>
              <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-2.5 py-0.5">
                <Text style={{ color: theme.gold }} className="text-[10px] font-black">الأوراد المنجزة: {wirdSummary.completedWirdsCount}</Text>
              </View>
            </View>
            <View className="flex-row-reverse items-center justify-between">
              <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">نطاق اليوم: ص {wirdSummary.startPage}–{wirdSummary.targetEndPage}</Text>
              <Text style={{ color: wirdSummary.isCompletedToday ? theme.sage : theme.gold }} className="text-[11px] font-black">
                {wirdSummary.isCompletedToday ? '✓ أُنجز ورد اليوم' : 'المنجز ' + wirdSummary.readPagesToday + ' ص (' + wirdSummary.progressPct + '%) • المتبقي ' + wirdSummary.remainingPages + ' ص'}
              </Text>
            </View>
            <View style={{ backgroundColor: theme.surfaceElevated }} className="h-2 w-full rounded-full overflow-hidden">
              <View style={{ width: (wirdSummary.isCompletedToday ? 100 : wirdSummary.progressPct) + '%', backgroundColor: wirdSummary.isCompletedToday ? theme.sage : theme.gold }} className="h-full rounded-full" />
            </View>
            <View className="flex-row-reverse items-center gap-2">
              {!wirdSummary.isCompletedToday ? (
                <Pressable onPress={() => router.push({ pathname: '/quran', params: { page: String(wirdSummary.resumePage), ...(wirdSummary.pausedSurah && wirdSummary.pausedAyah ? { surah: String(wirdSummary.pausedSurah), ayah: String(wirdSummary.pausedAyah) } : {}), wirdMin: String(wirdSummary.startPage), wirdMax: String(wirdSummary.targetEndPage) } })} style={{ backgroundColor: theme.gold }} className="flex-1 rounded-2xl py-2 items-center">
                  <Text style={{ color: theme.onGold }} className="text-xs font-black">متابعة من ص {wirdSummary.resumePage}</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => setWirdPickerOpen(true)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3.5 py-2 items-center">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تعديل الخطة</Text>
              </Pressable>
              {!wirdSummary.isCompletedToday ? (
                <Pressable onPress={() => { void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {}); }} style={{ backgroundColor: theme.sage }} className="rounded-2xl px-3.5 py-2 items-center">
                  <Text className="text-white text-xs font-black">إتمام اليوم</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        <View className="flex-row-reverse flex-wrap justify-between gap-y-3 mb-3">
          <Pressable onPress={() => router.push({ pathname: '/duas', params: { tab: 'adhkar' } })} style={{ backgroundColor: theme.surface, borderColor: theme.sage, width: '48.5%' }} className="rounded-3xl border p-3.5 gap-2 active:opacity-85">
            <View className="flex-row-reverse items-center justify-between">
              <View style={{ backgroundColor: theme.sageSoftBg }} className="w-10 h-10 rounded-2xl items-center justify-center"><Compass size={20} color={theme.sage} /></View>
              <Text style={{ color: theme.sage }} className="text-[10px] font-black">16 قسماً</Text>
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">الأذكار اليومية والسنن</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4" numberOfLines={2}>الصباح والمساء والصلاة والنوم والسفر</Text>
          </Pressable>

          <Pressable onPress={() => router.push('/tasbih')} style={{ backgroundColor: theme.surface, borderColor: theme.border, width: '48.5%' }} className="rounded-3xl border p-3.5 gap-2 active:opacity-85">
            <View className="flex-row-reverse items-center justify-between">
              <View style={{ backgroundColor: theme.sageSoftBg }} className="w-10 h-10 rounded-2xl items-center justify-center"><Sparkles size={20} color={theme.sage} /></View>
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold">{totalTasbeehCount} تسبيحة</Text>
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">التسبيح بالأنامل</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4" numberOfLines={2}>عقد الأنامل الـ 12 والمشاهد الكونية</Text>
          </Pressable>
        </View>
        <View className="gap-3">

          <Pressable onPress={() => router.push('/duas')} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5 active:opacity-85">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right mb-0.5">موسوعة الدعاء والأسماء الحسنى الـ 99</Text>
                <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">99 اسماً من كلام السعدي وابن عثيمين والبدر مع أدعيتها، ومُنشئ الدعاء، والقرآن والأنبياء والصحابة، ومرصد التحذير</Text>
              </View>
              <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"><HandHeart size={22} color={theme.gold} /></View>
            </View>
            <View className="flex-row flex-wrap gap-2">
              <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/duas', params: { tab: 'asma' } }); }} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">تدبر الأسماء الـ 99</Text></Pressable>
              <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/duas', params: { tab: 'builder' } }); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">مُنشئ الدعاء</Text></Pressable>
            </View>
          </Pressable>

          <Pressable onPress={() => router.push('/tajweed' as never)} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 flex-row items-center justify-between gap-3 active:opacity-85">
            <View className="flex-1">
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">رحلة القارئ المتقن (تعليم التجويد)</Text>
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">6 محطات صوتية متدرجة لمخارج الحروف والأحكام والمدود في شاشة مستقلة</Text>
            </View>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"><BookOpen size={22} color={theme.sage} /></View>
          </Pressable>

          <Pressable onPress={() => router.push('/fasting' as never)} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2.5 active:opacity-85">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">موسوعة رمضان والاعتكاف وزكاة الفطر</Text>
                <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">العد التنازلي لرمضان، أحكام الصيام والطائرة وكفارة التأخير، فقه الاعتكاف وليلة القدر، زكاة الفطر، ووضع العذر والقضاء</Text>
              </View>
              <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"><Sparkles size={22} color={theme.gold} /></View>
            </View>
            <View className="flex-row-reverse flex-wrap gap-2">
              <Pressable onPress={(e) => { e.stopPropagation(); router.push('/fasting' as never); }} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">موسوعة رمضان والقضاء</Text></Pressable>
              <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/verify', params: { cat: 'fiqh_worship' } } as never); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">اسأل وتحقق الفقهي</Text></Pressable>
            </View>
          </Pressable>

          <Pressable onPress={() => router.push('/sadaqah' as never)} style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-3xl border p-4 flex-row items-center justify-between gap-3 active:opacity-85">
            <View className="flex-1">
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">أبواب الصدقات والعطاء اليومي</Text>
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">الصدقة الجارية، الصدقات اليومية بلا مال، وبيان درجات الروايات المتداولة بتوثيق علمي</Text>
            </View>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"><HandHeart size={22} color={theme.sage} /></View>
          </Pressable>

          <Pressable onPress={() => { void shareAppReferralAsync(); }} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 flex-row items-center justify-between gap-3 active:opacity-85">
            <View className="flex-1">
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">الدال على الخير كفاعله — شارك التطبيق</Text>
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">أرسل رابط تحميل «أفق التزكية» لمن تحب واجعله صدقة جاريةً لك في الخير</Text>
            </View>
            <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"><Share2 size={20} color={theme.gold} /></View>
          </Pressable>
          <ExploreEssentialCards />
          <ExploreShieldCards leftForAllahCount={leftForAllahCount} />
        </View>
      </ScrollView>
      <QuickWirdPickerModal visible={wirdPickerOpen} currentPages={wirdSummary?.dailyPages ?? 4} onUpdated={setWirdSummary} onClose={() => setWirdPickerOpen(false)} />
    </SafeAreaView>
  );
}
