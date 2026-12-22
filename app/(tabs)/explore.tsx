import { useFocusEffect, useRouter } from 'expo-router';
import {
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  HandHeart,
  Headphones,
  Heart,
  Mail,
  Navigation,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  I18nManager,
  LayoutAnimation,
  Linking,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExploreEssentialCards } from '@/components/discovery/ExploreEssentialCards';
import { ExploreSearchResultsList } from '@/components/discovery/ExploreSearchResultsList';
import { ExploreShieldCards } from '@/components/discovery/ExploreShieldCards';
import { QuickWirdPickerModal } from '@/components/nafsi/QuickWirdPickerModal';
import { useNafsiTheme } from '@/constants/theme';
import {
  searchAllExploreSections,
  type ExploreScope,
  type ExploreSearchResult,
} from '@/lib/exploreUniversalSearch';
import { shareAppReferralAsync } from '@/lib/externalShare';
import { getSurahMeta } from '@/lib/quranDb';
import {
  completeTodayWirdManuallyAsync,
  getWirdDailySummaryAsync,
  type WirdDailySummary,
} from '@/lib/quranPlannerDb';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useQuranStore } from '@/store/useQuranStore';

const OFFICIAL_PRIVACY_WEB_URL = 'https://fhad9009zz-cell.github.io/nafsi_app/privacy.html';
const OFFICIAL_SUPPORT_WEB_URL = 'https://fhad9009zz-cell.github.io/nafsi_app/support.html';
const OFFICIAL_CONTACT_MAILTO = 'mailto:nafsicloud1@gmail.com?subject=استفسار%20من%20تطبيق%20صحبة%20القرآن';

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

type ExploreGroupTab = 'all' | 'quran_dhikr' | 'fiqh_worship' | 'knowledge_seerah';

const EXPLORE_GROUP_TABS: readonly { id: ExploreGroupTab; label: string }[] = [
  { id: 'all', label: 'جميع الأقسام' },
  { id: 'quran_dhikr', label: 'القرآن والذكر' },
  { id: 'fiqh_worship', label: 'الفقه والعبادات' },
  { id: 'knowledge_seerah', label: 'المعرفة والسيرة' },
];

export default function ExploreTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const rowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';

  const lastPage = useQuranStore((s) => s.lastPage);
  const lastSurah = useQuranStore((s) => s.lastSurah);
  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const leftForAllahCount = useDhikrStore((s) => s.leftForAllahCount);

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<ExploreScope>('all');
  const [results, setResults] = useState<ExploreSearchResult[]>([]);
  const [visibleCount, setVisibleCount] = useState(24);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wirdSummary, setWirdSummary] = useState<WirdDailySummary | null>(null);
  const [wirdPickerOpen, setWirdPickerOpen] = useState(false);
  const [activeGroupTab, setActiveGroupTab] = useState<ExploreGroupTab>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<Exclude<ExploreGroupTab, 'all'>, boolean>>({
    quran_dhikr: false,
    fiqh_worship: false,
    knowledge_seerah: false,
  });

  const refreshWird = useCallback(() => {
    void getWirdDailySummaryAsync().then(setWirdSummary).catch(() => {});
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshWird();
    }, [refreshWird]),
  );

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

  useEffect(() => {
    setVisibleCount(24);
  }, [query, scope]);

  const scopedResults = useMemo(
    () => (scope === 'all' ? results : results.filter((r) => r.scope === scope)),
    [results, scope],
  );
  const filteredResults = useMemo(
    () => scopedResults.slice(0, visibleCount),
    [scopedResults, visibleCount],
  );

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
      router.push({
        pathname: '/prophets',
        params: item.target.tab ? { tab: item.target.tab } : undefined,
      } as never);
      return;
    }
    if (item.target.kind === 'dreams') {
      router.push({
        pathname: '/dreams',
        params: item.target.tab
          ? { tab: item.target.tab, ...(item.target.emergency ? { emergency: '1' } : {}) }
          : undefined,
      } as never);
      return;
    }
    if (item.target.kind === 'verify') {
      router.push({
        pathname: '/verify',
        params: {
          ...(item.target.cat ? { cat: item.target.cat } : {}),
          ...(item.target.q ? { q: item.target.q } : {}),
        },
      } as never);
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

  const toggleGroupCollapsed = (group: Exclude<ExploreGroupTab, 'all'>) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const selectGroupTab = (tab: ExploreGroupTab) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveGroupTab(tab);
    if (tab !== 'all') {
      setCollapsedGroups((prev) => ({ ...prev, [tab]: false }));
    }
  };

  const showGroup1 = activeGroupTab === 'all' || activeGroupTab === 'quran_dhikr';
  const showGroup2 = activeGroupTab === 'all' || activeGroupTab === 'fiqh_worship';
  const showGroup3 = activeGroupTab === 'all' || activeGroupTab === 'knowledge_seerah';

  const group1Expanded = activeGroupTab === 'quran_dhikr' || !collapsedGroups.quran_dhikr;
  const group2Expanded = activeGroupTab === 'fiqh_worship' || !collapsedGroups.fiqh_worship;
  const group3Expanded = activeGroupTab === 'knowledge_seerah' || !collapsedGroups.knowledge_seerah;

  const lastSurahMeta = getSurahMeta(lastSurah);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={{
          padding: 18,
          paddingBottom: 36,
          width: '100%',
          maxWidth: 720,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{ flexDirection: rowDirection }}
          className="items-center justify-between gap-2 mb-3.5"
        >
          <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">
            الاكتشاف
          </Text>
          <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
            <View
              style={{ backgroundColor: theme.sageSoftBg, flexDirection: rowDirection }}
              className="items-center gap-1 rounded-full px-3 py-1.5"
            >
              <Sparkles size={14} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-xs font-bold">
                دون إنترنت
              </Text>
            </View>
            <Pressable
              onPress={() => setSearchOpen((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel="بحث شامل في التطبيق"
              style={{
                backgroundColor: searchOpen ? theme.sage : theme.surface,
                borderColor: searchOpen ? theme.sage : theme.border,
              }}
              className="w-10 h-10 rounded-2xl border items-center justify-center"
            >
              <Search size={18} color={searchOpen ? '#FFF' : theme.textPrimary} />
            </Pressable>
          </View>
        </View>

        {searchOpen || query.length > 0 ? (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              flexDirection: rowDirection,
            }}
            className="items-center rounded-2xl border px-3.5 py-2.5 gap-2 mb-3"
          >
            <Search size={18} color={theme.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="ابحث في القرآن، الأذكار، الأسماء، الفقه..."
              placeholderTextColor={theme.textMuted}
              maxFontSizeMultiplier={1.3}
              style={{
                color: theme.textPrimary,
                minHeight: 44,
                paddingVertical: 8,
                paddingHorizontal: 4,
                fontSize: 14,
                lineHeight: 22,
                textAlignVertical: 'center',
              }}
              className="flex-1 text-right"
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => {
                  setQuery('');
                  setScope('all');
                  setSearchOpen(false);
                }}
                hitSlop={8}
              >
                <X size={16} color={theme.textMuted} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {query.trim().length >= 2 ? (
          <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-2 mb-3.5">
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

        {scopedResults.length > filteredResults.length ? (
          <Pressable
            onPress={() => setVisibleCount((v) => v + 24)}
            style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
            className="rounded-2xl border py-3 mb-4 items-center"
          >
            <Text style={{ color: theme.sage }} className="text-[13px] font-black">
              عرض المزيد من النتائج (+{scopedResults.length - filteredResults.length})
            </Text>
          </Pressable>
        ) : null}

        {/* شريط تصنيف المجموعات المنطقية الثلاث */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            flexDirection: rowDirection,
            gap: 8,
            paddingBottom: 14,
          }}
        >
          {EXPLORE_GROUP_TABS.map((tab) => {
            const active = activeGroupTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => selectGroupTab(tab.id)}
                style={{
                  backgroundColor: active ? theme.sage : theme.surface,
                  borderColor: active ? theme.sage : theme.border,
                  minHeight: 42,
                }}
                className="rounded-2xl border px-4 py-2 items-center justify-center"
              >
                <Text
                  style={{ color: active ? theme.onSage : theme.textPrimary }}
                  className="text-[13px] font-black"
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* ================================================================
            المجموعة الأولى: القرآن الكريم والذكر والدعاء
           ================================================================ */}
        {showGroup1 ? (
          <View className="mb-4">
            <Pressable
              onPress={() => {
                if (activeGroupTab === 'all') toggleGroupCollapsed('quran_dhikr');
              }}
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.gold,
                flexDirection: rowDirection,
              }}
              className="rounded-2xl border px-4 py-3 mb-3 items-center justify-between gap-2"
            >
              <View style={{ flexDirection: rowDirection }} className="items-center gap-2 flex-1">
                <BookOpen size={18} color={theme.gold} />
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                  ١. القرآن الكريم والذكر والدعاء
                </Text>
              </View>
              {activeGroupTab === 'all' ? (
                group1Expanded ? (
                  <ChevronUp size={18} color={theme.gold} />
                ) : (
                  <ChevronDown size={18} color={theme.gold} />
                )
              ) : null}
            </Pressable>

            {group1Expanded ? (
              <View className="gap-3">
                <Pressable
                  onPress={() => router.push('/quran')}
                  style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
                  className="rounded-3xl border p-5 active:opacity-90"
                >
                  <View
                    style={{ flexDirection: rowDirection }}
                    className="items-center justify-between gap-2 mb-2.5"
                  >
                    <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
                      <BookOpen size={20} color={theme.gold} />
                      <Text style={{ color: theme.textPrimary }} className="text-lg font-black">
                        القرآن الكريم
                      </Text>
                    </View>
                    <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-3 py-1">
                      <Text style={{ color: theme.gold }} className="text-xs font-bold">
                        604 صفحات كاملة
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={{ color: theme.textSecondary }}
                    className="text-[13px] text-right leading-6 mb-3.5"
                  >
                    نص عثماني مضبوط برواية حفص وبخط مجمع الملك فهد، مع التفسير الميسر والسعدي وابن كثير، 16 قارئاً نقياً آية بآية، وأحكام التجويد والوقف.
                  </Text>
                  <View
                    style={{ flexDirection: rowDirection }}
                    className="items-center justify-between gap-2 mb-3"
                  >
                    <Text style={{ color: theme.textPrimary }} className="text-[13px] font-bold text-right">
                      آخر موضع: {lastSurahMeta.name}
                    </Text>
                    <View style={{ backgroundColor: theme.sage }} className="rounded-2xl px-4 py-2">
                      <Text className="text-white text-xs font-bold">متابعة من ص {lastPage}</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-2">
                    {[
                      { label: 'سورة الفاتحة', surah: '1' },
                      { label: 'سورة الكهف', surah: '18' },
                      { label: 'سورة الملك', surah: '67' },
                      { label: 'سورة يس', surah: '36' },
                    ].map((quick) => (
                      <Pressable
                        key={quick.surah}
                        onPress={(e) => {
                          e.stopPropagation();
                          router.push({ pathname: '/quran', params: { surah: quick.surah } });
                        }}
                        style={{ backgroundColor: theme.surfaceElevated }}
                        className="rounded-xl px-3.5 py-2"
                      >
                        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                          {quick.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </Pressable>

                {wirdSummary ? (
                  <View
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: wirdSummary.isCompletedToday ? theme.sage : theme.gold,
                    }}
                    className="rounded-3xl border p-4 gap-2.5"
                  >
                    <View
                      style={{ flexDirection: rowDirection }}
                      className="items-center justify-between gap-2"
                    >
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-sm font-black text-right flex-1"
                      >
                        الأوراد والختمة: {wirdSummary.presetTitleAr}
                      </Text>
                      <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-3 py-1">
                        <Text style={{ color: theme.gold }} className="text-xs font-black">
                          المنجز: {wirdSummary.completedWirdsCount}
                        </Text>
                      </View>
                    </View>
                    <View
                      style={{ flexDirection: rowDirection }}
                      className="items-center justify-between flex-wrap gap-1"
                    >
                      <Text style={{ color: theme.textSecondary }} className="text-xs font-bold">
                        نطاق اليوم: ص {wirdSummary.startPage}–{wirdSummary.targetEndPage}
                      </Text>
                      <Text
                        style={{ color: wirdSummary.isCompletedToday ? theme.sage : theme.gold }}
                        className="text-xs font-black"
                      >
                        {wirdSummary.isCompletedToday
                          ? '✓ أُنجز ورد اليوم'
                          : `المقروء ${wirdSummary.readPagesToday} ص (${wirdSummary.progressPct}%) • المتبقي ${wirdSummary.remainingPages} ص`}
                      </Text>
                    </View>
                    <View
                      style={{ backgroundColor: theme.surfaceElevated }}
                      className="h-2 w-full rounded-full overflow-hidden"
                    >
                      <View
                        style={{
                          width: `${wirdSummary.isCompletedToday ? 100 : wirdSummary.progressPct}%`,
                          backgroundColor: wirdSummary.isCompletedToday ? theme.sage : theme.gold,
                        }}
                        className="h-full rounded-full"
                      />
                    </View>
                    <View
                      style={{ flexDirection: rowDirection }}
                      className="flex-wrap items-center gap-2 pt-0.5"
                    >
                      {!wirdSummary.isCompletedToday ? (
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: '/quran',
                              params: {
                                page: String(wirdSummary.resumePage),
                                ...(wirdSummary.pausedSurah && wirdSummary.pausedAyah
                                  ? {
                                      surah: String(wirdSummary.pausedSurah),
                                      ayah: String(wirdSummary.pausedAyah),
                                    }
                                  : {}),
                                wirdMin: String(wirdSummary.startPage),
                                wirdMax: String(wirdSummary.targetEndPage),
                              },
                            })
                          }
                          style={{ backgroundColor: theme.gold }}
                          className="flex-1 rounded-2xl py-2.5 px-3 items-center"
                        >
                          <Text style={{ color: theme.onGold }} className="text-xs font-black">
                            اقرأ ص {wirdSummary.resumePage}
                          </Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        onPress={() => setWirdPickerOpen(true)}
                        style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                        className="rounded-2xl border px-3.5 py-2.5 items-center"
                      >
                        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                          تعديل الخطة
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => router.push({ pathname: '/quran', params: { modal: 'wird' } })}
                        style={{ backgroundColor: theme.goldSoftBg }}
                        className="rounded-2xl px-3.5 py-2.5 items-center"
                      >
                        <Text style={{ color: theme.gold }} className="text-xs font-bold">
                          التنبيه والحفظ
                        </Text>
                      </Pressable>
                      {!wirdSummary.isCompletedToday ? (
                        <Pressable
                          onPress={() => {
                            void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {});
                          }}
                          style={{ backgroundColor: theme.sage }}
                          className="rounded-2xl px-3.5 py-2.5 items-center"
                        >
                          <Text className="text-white text-xs font-black">إتمام</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ) : null}

                <Pressable
                  onPress={() => router.push('/tajweed' as never)}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    flexDirection: rowDirection,
                  }}
                  className="rounded-3xl border p-4 items-center justify-between gap-3 active:opacity-85"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                      رحلة القارئ المتقن (تعليم التجويد)
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                      12 محطة صوتية متدرجة لمخارج الحروف والأحكام والمدود في شاشة مستقلة
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                  >
                    <BookOpen size={22} color={theme.sage} />
                  </View>
                </Pressable>

                <View style={{ flexDirection: rowDirection }} className="flex-wrap justify-between gap-y-3">
                  <Pressable
                    onPress={() => router.push({ pathname: '/duas', params: { tab: 'adhkar' } })}
                    style={{ backgroundColor: theme.surface, borderColor: theme.sage, width: '48.5%' }}
                    className="rounded-3xl border p-4 gap-2 active:opacity-85"
                  >
                    <View style={{ flexDirection: rowDirection }} className="items-center justify-between">
                      <View
                        style={{ backgroundColor: theme.sageSoftBg }}
                        className="w-10 h-10 rounded-2xl items-center justify-center"
                      >
                        <Compass size={20} color={theme.sage} />
                      </View>
                      <Text style={{ color: theme.sage }} className="text-xs font-black">
                        15 قسماً
                      </Text>
                    </View>
                    <Text style={{ color: theme.textPrimary }} className="text-[13px] font-black text-right">
                      الأذكار اليومية والسنن
                    </Text>
                    <Text
                      style={{ color: theme.textMuted }}
                      className="text-xs text-right leading-5"
                      numberOfLines={2}
                    >
                      15 قسماً: الصباح والمساء والصلاة والنوم والسفر
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => router.push('/tasbih')}
                    style={{ backgroundColor: theme.surface, borderColor: theme.border, width: '48.5%' }}
                    className="rounded-3xl border p-4 gap-2 active:opacity-85"
                  >
                    <View style={{ flexDirection: rowDirection }} className="items-center justify-between">
                      <View
                        style={{ backgroundColor: theme.sageSoftBg }}
                        className="w-10 h-10 rounded-2xl items-center justify-center"
                      >
                        <Sparkles size={20} color={theme.sage} />
                      </View>
                      <Text style={{ color: theme.sage }} className="text-xs font-bold">
                        {totalTasbeehCount} تسبيحة
                      </Text>
                    </View>
                    <Text style={{ color: theme.textPrimary }} className="text-[13px] font-black text-right">
                      التسبيح بالأنامل
                    </Text>
                    <Text
                      style={{ color: theme.textMuted }}
                      className="text-xs text-right leading-5"
                      numberOfLines={2}
                    >
                      عقد الأنامل الـ 12 والمشاهد الكونية
                    </Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => router.push('/duas')}
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
                >
                  <View
                    style={{ flexDirection: rowDirection }}
                    className="items-center justify-between gap-3"
                  >
                    <View className="flex-1">
                      <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                        موسوعة الدعاء والأسماء الحسنى الـ 99
                      </Text>
                      <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                        99 اسماً من كلام السعدي وابن عثيمين والبدر مع أدعيتها، ومُنشئ الدعاء، والقرآن والأنبياء والصحابة، ومرصد التحذير
                      </Text>
                    </View>
                    <View
                      style={{ backgroundColor: theme.goldSoftBg }}
                      className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                    >
                      <HandHeart size={22} color={theme.gold} />
                    </View>
                  </View>
                  <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-2">
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        router.push({ pathname: '/duas', params: { tab: 'asma' } });
                      }}
                      style={{ backgroundColor: theme.goldSoftBg }}
                      className="rounded-xl px-3.5 py-2"
                    >
                      <Text style={{ color: theme.gold }} className="text-xs font-bold">
                        تدبر الأسماء الـ 99
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        router.push({ pathname: '/duas', params: { tab: 'builder' } });
                      }}
                      style={{ backgroundColor: theme.sageSoftBg }}
                      className="rounded-xl px-3.5 py-2"
                    >
                      <Text style={{ color: theme.sage }} className="text-xs font-bold">
                        مُنشئ الدعاء
                      </Text>
                    </Pressable>
                  </View>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* ================================================================
            المجموعة الثانية: الفقه والعبادات والزكاة والقبلة
           ================================================================ */}
        {showGroup2 ? (
          <View className="mb-4">
            <Pressable
              onPress={() => {
                if (activeGroupTab === 'all') toggleGroupCollapsed('fiqh_worship');
              }}
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.sage,
                flexDirection: rowDirection,
              }}
              className="rounded-2xl border px-4 py-3 mb-3 items-center justify-between gap-2"
            >
              <View style={{ flexDirection: rowDirection }} className="items-center gap-2 flex-1">
                <Compass size={18} color={theme.sage} />
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                  ٢. الفقه والعبادات والقبلة والزكاة
                </Text>
              </View>
              {activeGroupTab === 'all' ? (
                group2Expanded ? (
                  <ChevronUp size={18} color={theme.sage} />
                ) : (
                  <ChevronDown size={18} color={theme.sage} />
                )
              ) : null}
            </Pressable>

            {group2Expanded ? (
              <View className="gap-3">
                <View style={{ flexDirection: rowDirection }} className="flex-wrap justify-between gap-y-3">
                  <Pressable
                    onPress={() => router.push('/qibla' as never)}
                    style={{ backgroundColor: theme.surface, borderColor: theme.sage, width: '48.5%' }}
                    className="rounded-3xl border p-4 gap-2 active:opacity-85"
                  >
                    <View style={{ flexDirection: rowDirection }} className="items-center justify-between">
                      <View
                        style={{ backgroundColor: theme.sageSoftBg }}
                        className="w-10 h-10 rounded-2xl items-center justify-center"
                      >
                        <Navigation size={20} color={theme.sage} />
                      </View>
                      <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-2.5 py-0.5">
                        <Text style={{ color: theme.sage }} className="text-xs font-black">
                          اتجاه الكعبة
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: theme.textPrimary }} className="text-[13px] font-black text-right">
                      بوصلة القبلة الدقيقة
                    </Text>
                    <Text
                      style={{ color: theme.textMuted }}
                      className="text-xs text-right leading-5"
                      numberOfLines={2}
                    >
                      تحديد اتجاه القبلة الحي والمسافة أوفلاين
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => router.push('/zakah' as never)}
                    style={{ backgroundColor: theme.surface, borderColor: theme.gold, width: '48.5%' }}
                    className="rounded-3xl border p-4 gap-2 active:opacity-85"
                  >
                    <View style={{ flexDirection: rowDirection }} className="items-center justify-between">
                      <View
                        style={{ backgroundColor: theme.goldSoftBg }}
                        className="w-10 h-10 rounded-2xl items-center justify-center"
                      >
                        <Calculator size={20} color={theme.gold} />
                      </View>
                      <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-2.5 py-0.5">
                        <Text style={{ color: theme.gold }} className="text-xs font-black">
                          المال والفطر
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: theme.textPrimary }} className="text-[13px] font-black text-right">
                      حاسبة الزكاة وزكاة الفطر
                    </Text>
                    <Text
                      style={{ color: theme.textMuted }}
                      className="text-xs text-right leading-5"
                      numberOfLines={2}
                    >
                      حساب النصاب والزكاة وفق الفتاوى المعتمدة
                    </Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => router.push('/salah-guide' as never)}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.gold,
                    flexDirection: rowDirection,
                  }}
                  className="rounded-3xl border p-4 items-center justify-between gap-3 active:opacity-85"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                      صفة الصلاة وقيام الليل والوتر
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                      شرح عملي خطوة بخطوة لصفة صلاة النبي ﷺ، الوتر، قيام الليل، وسجود السهو مع الدليل والشرح المبسط
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.goldSoftBg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                  >
                    <BookOpen size={22} color={theme.gold} />
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/fasting' as never)}
                  style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
                  className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
                >
                  <View
                    style={{ flexDirection: rowDirection }}
                    className="items-center justify-between gap-3"
                  >
                    <View className="flex-1">
                      <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                        موسوعة رمضان والاعتكاف وزكاة الفطر
                      </Text>
                      <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                        العد التنازلي لرمضان، أحكام الصيام والطائرة وكفارة التأخير، فقه الاعتكاف وليلة القدر، زكاة الفطر، ووضع العذر والقضاء
                      </Text>
                    </View>
                    <View
                      style={{ backgroundColor: theme.goldSoftBg }}
                      className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                    >
                      <Sparkles size={22} color={theme.gold} />
                    </View>
                  </View>
                  <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-2">
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        router.push('/fasting' as never);
                      }}
                      style={{ backgroundColor: theme.goldSoftBg }}
                      className="rounded-xl px-3.5 py-2"
                    >
                      <Text style={{ color: theme.gold }} className="text-xs font-bold">
                        موسوعة رمضان والقضاء
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        router.push({ pathname: '/verify', params: { cat: 'fiqh_worship' } } as never);
                      }}
                      style={{ backgroundColor: theme.sageSoftBg }}
                      className="rounded-xl px-3.5 py-2"
                    >
                      <Text style={{ color: theme.sage }} className="text-xs font-bold">
                        اسأل وتحقق الفقهي
                      </Text>
                    </Pressable>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/sadaqah' as never)}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.sage,
                    flexDirection: rowDirection,
                  }}
                  className="rounded-3xl border p-4 items-center justify-between gap-3 active:opacity-85"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                      أبواب الصدقات والعطاء اليومي
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                      الصدقة الجارية، الصدقات اليومية بلا مال، وبيان درجات الروايات المتداولة بتوثيق علمي
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                  >
                    <HandHeart size={22} color={theme.sage} />
                  </View>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* ================================================================
            المجموعة الثالثة: المعرفة والسيرة والتزكية والتحصين
           ================================================================ */}
        {showGroup3 ? (
          <View className="mb-2">
            <Pressable
              onPress={() => {
                if (activeGroupTab === 'all') toggleGroupCollapsed('knowledge_seerah');
              }}
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.gold,
                flexDirection: rowDirection,
              }}
              className="rounded-2xl border px-4 py-3 mb-3 items-center justify-between gap-2"
            >
              <View style={{ flexDirection: rowDirection }} className="items-center gap-2 flex-1">
                <Heart size={18} color={theme.gold} />
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                  ٣. المعرفة والسيرة والتزكية والتحصين
                </Text>
              </View>
              {activeGroupTab === 'all' ? (
                group3Expanded ? (
                  <ChevronUp size={18} color={theme.gold} />
                ) : (
                  <ChevronDown size={18} color={theme.gold} />
                )
              ) : null}
            </Pressable>

            {group3Expanded ? (
              <View className="gap-3">
                <Pressable
                  onPress={() => router.push('/new-muslim' as never)}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.sage,
                    flexDirection: rowDirection,
                  }}
                  className="rounded-3xl border p-4 items-center justify-between gap-3 active:opacity-85"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                      رحلة المسلم الجديد والمبتدئ
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                      تأخذ بيدك خطوة بخطوة من الشهادتين والوضوء إلى إتقان الصلاة
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                  >
                    <Compass size={22} color={theme.sage} />
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/tazkiyah' as never)}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.gold,
                    flexDirection: rowDirection,
                  }}
                  className="rounded-3xl border p-4 items-center justify-between gap-3 active:opacity-85"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                      أعمال القلوب وتزكية النفس
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                      مفاتيح الخشوع، أمهات أعمال القلوب، وعلاج أمراض القلوب
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.goldSoftBg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                  >
                    <Heart size={22} color={theme.gold} />
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/birr' as never)}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.gold,
                    flexDirection: rowDirection,
                  }}
                  className="rounded-3xl border p-4 items-center justify-between gap-3 active:opacity-85"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                      بر الوالدين وصلة الرحم
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                      آداب الإحسان إلى الوالدين وحقوق الأرحام، وفضائل البر والصلة والدعاء لهما في الحياة وبعد الممات
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.goldSoftBg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                  >
                    <Heart size={22} color={theme.gold} />
                  </View>
                </Pressable>

                <ExploreEssentialCards />
                <ExploreShieldCards leftForAllahCount={leftForAllahCount} />

                <Pressable
                  onPress={() => {
                    void shareAppReferralAsync();
                  }}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.gold,
                    flexDirection: rowDirection,
                  }}
                  className="rounded-3xl border p-4 items-center justify-between gap-3 active:opacity-85"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-1">
                      الدال على الخير كفاعله — شارك التطبيق
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
                      أرسل رابط «صحبة القرآن» لمن تحب واجعله صدقة جاريةً لك في الخير
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.goldSoftBg }}
                    className="w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                  >
                    <Share2 size={20} color={theme.gold} />
                  </View>
                </Pressable>

                {/* بطاقة الخصوصية وخدمة العملاء والتواصل المباشر */}
                <View
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  className="rounded-3xl border p-4 gap-3"
                >
                  <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
                    <ShieldCheck size={18} color={theme.sage} />
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                      الخصوصية وخدمة العملاء والتواصل
                    </Text>
                  </View>
                  <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-2">
                    <Pressable
                      onPress={() => router.push('/privacy' as never)}
                      style={{
                        backgroundColor: theme.sageSoftBg,
                        borderColor: theme.sage,
                        flexDirection: rowDirection,
                      }}
                      className="flex-1 min-w-[140px] rounded-2xl border px-3 py-2.5 items-center justify-center gap-1.5"
                    >
                      <ShieldCheck size={14} color={theme.sage} />
                      <Text style={{ color: theme.sage }} className="text-xs font-bold">
                        سياسة الخصوصية
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => router.push('/support' as never)}
                      style={{
                        backgroundColor: theme.goldSoftBg,
                        borderColor: theme.gold,
                        flexDirection: rowDirection,
                      }}
                      className="flex-1 min-w-[140px] rounded-2xl border px-3 py-2.5 items-center justify-center gap-1.5"
                    >
                      <Headphones size={14} color={theme.gold} />
                      <Text style={{ color: theme.gold }} className="text-xs font-bold">
                        خدمة العملاء
                      </Text>
                    </Pressable>
                  </View>
                  <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-2">
                    <Pressable
                      onPress={() => {
                        void Linking.openURL(OFFICIAL_PRIVACY_WEB_URL).catch(() => {});
                      }}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                        flexDirection: rowDirection,
                      }}
                      className="flex-1 min-w-[130px] rounded-xl border px-3 py-2 items-center justify-center gap-1.5"
                    >
                      <ExternalLink size={13} color={theme.textSecondary} />
                      <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                        الخصوصية على الويب
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        void Linking.openURL(OFFICIAL_SUPPORT_WEB_URL).catch(() => {});
                      }}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                        flexDirection: rowDirection,
                      }}
                      className="flex-1 min-w-[130px] rounded-xl border px-3 py-2 items-center justify-center gap-1.5"
                    >
                      <ExternalLink size={13} color={theme.textSecondary} />
                      <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                        الدعم على الويب
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        void Linking.openURL(OFFICIAL_CONTACT_MAILTO).catch(() => {});
                      }}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                        flexDirection: rowDirection,
                      }}
                      className="w-full rounded-xl border px-3 py-2 items-center justify-center gap-1.5"
                    >
                      <Mail size={13} color={theme.sage} />
                      <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                        مراسلة الإدارة: nafsicloud1@gmail.com
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <QuickWirdPickerModal
        visible={wirdPickerOpen}
        currentPages={wirdSummary?.dailyPages ?? 4}
        onUpdated={setWirdSummary}
        onClose={() => setWirdPickerOpen(false)}
      />
    </SafeAreaView>
  );
}