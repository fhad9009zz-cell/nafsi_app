import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  Check,
  Hand,
  HandHeart,
  Search,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AsmaSectionView } from '@/components/duas/AsmaSectionView';
import {
  AdhkarDailySection,
  DuasEncyclopediaSection,
  WarningRadarSection,
} from '@/components/duas/DuasAndAdhkarSections';
import { PropheticDuaBuilder } from '@/components/duas/PropheticDuaBuilder';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { EvidenceModal, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { useNafsiTheme } from '@/constants/theme';
import { ADHKAR_DAILY_ENTRIES } from '@/data/adhkarDaily';
import { ASMA_ALLAH_99 } from '@/data/asmaAllah';
import { ALL_DUAS_ENCYCLOPEDIA } from '@/data/duasEncyclopedia';
import { PROPHETIC_SUNAN_BANK } from '@/data/propheticSunan';
import { WARNING_OBSERVER_ITEMS } from '@/data/warningObserver';
import { getEncyclopediaGradeMeta, normalizeArabicForSearch } from '@/lib/arabicNormalize';
import { searchEncyclopediaOffline } from '@/lib/encyclopediaDb';
import {
  getCachedResolvedQuranDhikr,
  identifyQuranicDhikr,
  resolveQuranicDhikrBatchAsync,
  type QuranDhikrInput,
  type ResolvedQuranDhikr,
} from '@/lib/quranAdhkarResolver';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import type { EncyclopediaSearchHit } from '@/types/adhkar';
import type { PropheticSunnahItem } from '@/types/phase2';

type StorePortalTabId = 'asma' | 'builder' | 'duas' | 'adhkar' | 'radar';
type PortalTabId = StorePortalTabId | 'sunan';

const PORTAL_TABS: readonly { id: PortalTabId; label: string }[] = [
  { id: 'asma', label: 'الأسماء الحسنى (99)' },
  { id: 'builder', label: 'مُنشئ الدعاء' },
  { id: 'duas', label: 'موسوعة الأدعية' },
  { id: 'adhkar', label: 'الأذكار اليومية' },
  { id: 'sunan', label: 'السنن المهجورة' },
  { id: 'radar', label: 'مرصد التحذير' },
];

function runMemoryFallbackSearch(raw: string): EncyclopediaSearchHit[] {
  const q = normalizeArabicForSearch(raw);
  if (!q) return [];
  const hits: EncyclopediaSearchHit[] = [];

  for (const a of ASMA_ALLAH_99) {
    if (
      a.namePlain.includes(q) ||
      normalizeArabicForSearch(a.simpleMeaning).includes(q)
    ) {
      hits.push({
        entityType: 'ASMA',
        entityId: a.id,
        title: a.nameDiacritized,
        subtitle: a.simpleMeaning,
        grade: a.disputeNote ? 'HASAN_OR_DISPUTED' : 'SAHIH_THABIT',
        quranRef: a.quranRef,
      });
    }
  }
  for (const d of ALL_DUAS_ENCYCLOPEDIA) {
    if (
      normalizeArabicForSearch(d.title).includes(q) ||
      d.textPlain.includes(q)
    ) {
      hits.push({
        entityType: 'DUA',
        entityId: d.id,
        title: d.title,
        subtitle: d.textDiacritized,
        grade: d.grade,
        quranRef: d.quranRef,
      });
    }
  }
  for (const z of ADHKAR_DAILY_ENTRIES) {
    if (
      normalizeArabicForSearch(z.title).includes(q) ||
      z.textPlain.includes(q)
    ) {
      hits.push({
        entityType: 'DHIKR',
        entityId: z.id,
        title: z.title,
        subtitle: z.textDiacritized,
        grade: z.grade,
        quranRef: z.quranRef,
      });
    }
  }
  for (const w of WARNING_OBSERVER_ITEMS) {
    if (
      normalizeArabicForSearch(w.misconceptionTitle).includes(q) ||
      normalizeArabicForSearch(w.authenticAlternativeText).includes(q)
    ) {
      hits.push({
        entityType: 'WARNING',
        entityId: w.id,
        title: w.misconceptionTitle,
        subtitle: w.authenticAlternativeText,
        grade: w.grade,
        quranRef: w.alternativeQuranRef,
      });
    }
  }
  return hits.slice(0, 35);
}

function buildSearchHitInput(item: EncyclopediaSearchHit): QuranDhikrInput {
  return {
    id: item.entityId,
    title: item.title,
    text: item.subtitle,
    entityType: item.entityType,
    quranRef: item.quranRef,
  };
}

function buildSunnahInput(item: PropheticSunnahItem): QuranDhikrInput {
  return {
    id: item.id,
    title: item.titleAr,
    text: item.shortActionAr,
    sourceRef: item.sourceCitation,
    entityType: 'SUNNAH',
  };
}

export default function DuasEncyclopediaPortalScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; q?: string }>();

  const hydrateDb = useEncyclopediaStore((s) => s.hydrateEncyclopediaDb);
  const isDbReady = useEncyclopediaStore((s) => s.isDbReady);

  const storeActiveTab = useEncyclopediaStore((s) => s.activePortalTab);
  const setStoreActiveTab = useEncyclopediaStore((s) => s.setActivePortalTab);
  const setQuranReturnContext = useEncyclopediaStore((s) => s.setQuranReturnContext);
  const selectedAdhkarGroupId = useEncyclopediaStore((s) => s.selectedAdhkarGroupId);

  const [isSunanTab, setIsSunanTab] = useState(false);
  const [selectedSunanCategory, setSelectedSunanCategory] = useState<string>('الكل');
  const [appliedSunanIds, setAppliedSunanIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<EncyclopediaSearchHit[]>([]);
  const [evidencePayload, setEvidencePayload] = useState<EvidencePayload | null>(null);
  const [resolvedQuranMap, setResolvedQuranMap] = useState<Record<string, ResolvedQuranDhikr>>({});
  const [expandedQuranMap, setExpandedQuranMap] = useState<Record<string, boolean>>({});

  const activeTab: PortalTabId = isSunanTab ? 'sunan' : storeActiveTab;

  const setActiveTab = (tab: PortalTabId) => {
    if (tab === 'sunan') {
      setIsSunanTab(true);
    } else {
      setIsSunanTab(false);
      setStoreActiveTab(tab);
    }
  };

  useEffect(() => {
    void hydrateDb();
  }, [hydrateDb]);

  useEffect(() => {
    if (params.tab === 'sunan') {
      setIsSunanTab(true);
    } else if (
      params.tab === 'asma' ||
      params.tab === 'builder' ||
      params.tab === 'duas' ||
      params.tab === 'adhkar' ||
      params.tab === 'radar'
    ) {
      setIsSunanTab(false);
      setStoreActiveTab(params.tab);
    }
    if (typeof params.q === 'string' && params.q.trim().length > 0) {
      setSearchQuery(params.q.trim());
    }
  }, [params.tab, params.q, setStoreActiveTab]);

  useEffect(() => {
    let active = true;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchHits([]);
      return;
    }

    const memHits = runMemoryFallbackSearch(trimmed);
    setSearchHits(memHits);

    if (isDbReady) {
      void searchEncyclopediaOffline(trimmed, 35)
        .then((dbHits) => {
          if (!active) return;
          if (dbHits.length > 0) setSearchHits(dbHits);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [searchQuery, isDbReady]);

  const isSearching = useMemo(() => searchQuery.trim().length > 0, [searchQuery]);

  const sunanSearchHits = useMemo<PropheticSunnahItem[]>(() => {
    const q = normalizeArabicForSearch(searchQuery);
    if (!q) return [];
    return PROPHETIC_SUNAN_BANK.filter(
      (item) =>
        normalizeArabicForSearch(item.titleAr).includes(q) ||
        normalizeArabicForSearch(item.authenticText).includes(q) ||
        normalizeArabicForSearch(item.shortActionAr).includes(q) ||
        normalizeArabicForSearch(item.categoryLabel).includes(q)
    ).slice(0, 20);
  }, [searchQuery]);

  const sunanCategories = useMemo<string[]>(() => {
    const unique = new Set<string>();
    for (const item of PROPHETIC_SUNAN_BANK) {
      if (item.categoryLabel) unique.add(item.categoryLabel);
    }
    return ['الكل', ...Array.from(unique)];
  }, []);

  const filteredSunan = useMemo<readonly PropheticSunnahItem[]>(() => {
    if (selectedSunanCategory === 'الكل') return PROPHETIC_SUNAN_BANK;
    return PROPHETIC_SUNAN_BANK.filter(
      (item) => item.categoryLabel === selectedSunanCategory
    );
  }, [selectedSunanCategory]);

  useEffect(() => {
    let active = true;
    const entries: { cacheId: string; input: QuranDhikrInput }[] = [];

    if (isSearching) {
      for (const hit of searchHits) {
        entries.push({
          cacheId: `hit:${hit.entityType}:${hit.entityId}`,
          input: buildSearchHitInput(hit),
        });
      }
      for (const sunnah of sunanSearchHits) {
        entries.push({
          cacheId: `sunnah:${sunnah.id}`,
          input: buildSunnahInput(sunnah),
        });
      }
    } else if (activeTab === 'sunan') {
      for (const sunnah of filteredSunan) {
        entries.push({
          cacheId: `sunnah:${sunnah.id}`,
          input: buildSunnahInput(sunnah),
        });
      }
    }

    if (entries.length === 0) return;

    void resolveQuranicDhikrBatchAsync(entries)
      .then((resolved) => {
        if (!active) return;
        setResolvedQuranMap((prev) => ({ ...prev, ...resolved }));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isSearching, activeTab, searchHits, sunanSearchHits, filteredSunan]);

  const appliedSunanCount = useMemo(
    () => Object.values(appliedSunanIds).filter(Boolean).length,
    [appliedSunanIds]
  );

  const toggleSunanApplied = (id: string) => {
    setAppliedSunanIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleQuranExpanded = (key: string) => {
    setExpandedQuranMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openQuranReference = (titleAr: string, surah: number, ayah: number) => {
    setQuranReturnContext({
      titleAr,
      sourceRoute: '/duas',
      surah,
      ayah,
      useRouterBack: true,
    });
    router.push({
      pathname: '/quran',
      params: {
        surah: String(surah),
        ayah: String(ayah),
      },
    });
  };

  const entityTypeBadgeLabel = (t: EncyclopediaSearchHit['entityType']): string => {
    if (t === 'ASMA') return 'اسم حسنى';
    if (t === 'DUA') return 'دعاء';
    if (t === 'DHIKR') return 'ذكر يومي';
    return 'مرصد التحذير';
  };

  const jumpTabForHit = (t: EncyclopediaSearchHit['entityType']) => {
    setSearchQuery('');
    if (t === 'ASMA') setActiveTab('asma');
    else if (t === 'DUA') setActiveTab('duas');
    else if (t === 'DHIKR') setActiveTab('adhkar');
    else setActiveTab('radar');
  };

  const jumpToSunnahHit = (item: PropheticSunnahItem) => {
    setSearchQuery('');
    setSelectedSunanCategory(item.categoryLabel || 'الكل');
    setActiveTab('sunan');
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View
        style={{ borderBottomColor: theme.border }}
        className="px-4 py-3 border-b gap-2.5"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Pressable
              onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)' as never); }}
              style={{ backgroundColor: theme.surfaceElevated }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <ArrowRight size={18} color={theme.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => { setQuranReturnContext({ titleAr: selectedAdhkarGroupId ? 'قسم الأذكار' : 'موسوعة الدعاء والأذكار', sourceRoute: '/duas', surah: 1, ayah: 1, useRouterBack: true }); router.push('/quran'); }}
              style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
              className="rounded-xl border px-2.5 py-1.5 flex-row-reverse items-center gap-1"
            >
              <BookOpen size={13} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                المصحف
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/tasbih')}
              style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
              className="rounded-xl border px-2.5 py-1.5 flex-row-reverse items-center gap-1"
            >
              <Hand size={13} color={theme.gold} />
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
                الأنامل
              </Text>
            </Pressable>
          </View>

          <View className="flex-row items-center gap-1.5">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">
              موسوعة الدعاء والأسماء
            </Text>
            <HandHeart size={17} color={theme.gold} />
          </View>
        </View>

        <View
          style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
          className="rounded-2xl border px-3 py-2 flex-row-reverse items-center gap-2"
        >
          <Search size={15} color={theme.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="ابحث بدون تشكيل في الأسماء الـ 99 والأدعية والأذكار والسنن..."
            placeholderTextColor={theme.textMuted}
            maxFontSizeMultiplier={1.3}
            style={{ color: theme.textPrimary, textAlign: 'right', minHeight: 40, paddingVertical: 6, fontSize: 13, lineHeight: 20, textAlignVertical: 'center' }}
            className="flex-1"
          />
          {isSearching ? (
            <Pressable onPress={() => setSearchQuery('')} className="p-1">
              <X size={15} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {!isSearching ? (
          <View className="flex-row-reverse flex-wrap gap-1.5">
            {PORTAL_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={{
                    backgroundColor: active ? theme.sage : theme.surface,
                    borderColor: active ? theme.sage : theme.border,
                  }}
                  className="rounded-2xl border px-3.5 py-2"
                >
                  <Text
                    maxFontSizeMultiplier={1.25} style={{ color: active ? '#FFFFFF' : theme.textPrimary, lineHeight: 19 }}
                    className="text-xs font-bold"
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {isSearching ? (
        <FlatList
          data={searchHits}
          keyExtractor={(item) => `${item.entityType}:${item.entityId}`}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          ListEmptyComponent={
            sunanSearchHits.length === 0 ? (
              <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-6 items-center">
                <Text style={{ color: theme.textMuted }} className="text-xs text-center">
                  لا توجد نتائج مطابقة لعبارة «{searchQuery}» في الموسوعة.
                </Text>
              </View>
            ) : undefined
          }
          ListFooterComponent={
            sunanSearchHits.length > 0 ? (
              <View className="gap-3 mt-1">
                {sunanSearchHits.map((sunnah) => {
                  const isWeak = sunnah.grade === 'weak_rejected';
                  const sunnahKey = `sunnah:${sunnah.id}`;
                  const sunnahInput = buildSunnahInput(sunnah);
                  const identifiedQuran = identifyQuranicDhikr(sunnahInput);
                  const resolvedQuran =
                    resolvedQuranMap[sunnahKey] ?? getCachedResolvedQuranDhikr(sunnahInput);
                  const isExpanded = Boolean(expandedQuranMap[sunnahKey]);
                  const targetSurah = resolvedQuran?.surah ?? identifiedQuran?.surah;
                  const targetAyah = resolvedQuran?.ayah ?? identifiedQuran?.ayah;

                  return (
                    <Pressable
                      key={sunnah.id}
                      onPress={() => jumpToSunnahHit(sunnah)}
                      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                      className="rounded-3xl border p-4 gap-2"
                    >
                      <View className="flex-row items-center justify-between gap-2">
                        <View className="flex-row items-center gap-1.5">
                          <View style={{ backgroundColor: isWeak ? theme.goldSoftBg : theme.sageSoftBg }} className="rounded-xl px-2 py-0.5">
                            <Text style={{ color: isWeak ? theme.gold : theme.sage }} className="text-[10px] font-bold">
                              {isWeak ? 'تنبيه حديثي' : 'سنة ثابتة'}
                            </Text>
                          </View>
                          <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2 py-0.5">
                            <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">
                              سنة مهجورة
                            </Text>
                          </View>
                        </View>
                        <Text style={{ color: theme.gold }} className="text-xs font-bold text-right flex-1">
                          {sunnah.titleAr}
                        </Text>
                      </View>

                      <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right">
                        {sunnah.shortActionAr}
                      </Text>

                      {resolvedQuran?.isQuranText ? (
                        <View
                          style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }}
                          className="rounded-2xl border p-3 gap-1.5"
                        >
                          <Text style={{ color: theme.gold }} className="text-[10px] font-bold text-right">
                            النص القرآني بالرسم العثماني ({resolvedQuran.labelAr}):
                          </Text>
                          <Text
                            style={{
                              color: theme.textPrimary,
                              fontFamily: 'UthmanicHafs',
                              fontSize: 19,
                              lineHeight: 36,
                              textAlign: 'right',
                              writingDirection: 'rtl',
                            }}
                          >
                            {resolvedQuran.ayahCount <= 6 || isExpanded
                              ? resolvedQuran.uthmaniText
                              : resolvedQuran.previewUthmaniText}
                          </Text>
                          {resolvedQuran.ayahCount > 6 ? (
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                toggleQuranExpanded(sunnahKey);
                              }}
                              style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                              className="self-end rounded-xl border px-2.5 py-1"
                            >
                              <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                                {isExpanded
                                  ? 'عرض المختصر ▴'
                                  : `عرض النص العثماني كاملاً (${resolvedQuran.ayahCount} آية) ▾`}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : null}

                      {typeof targetSurah === 'number' && typeof targetAyah === 'number' ? (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            openQuranReference(sunnah.titleAr, targetSurah, targetAyah);
                          }}
                          style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                          className="self-end rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5 mt-0.5"
                        >
                          <BookOpen size={12} color={theme.sage} />
                          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                            افتحها في المصحف 📖
                          </Text>
                        </Pressable>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const badge = getEncyclopediaGradeMeta(item.grade);
            const hitKey = `hit:${item.entityType}:${item.entityId}`;
            const hitInput = buildSearchHitInput(item);
            const identifiedQuran = identifyQuranicDhikr(hitInput);
            const resolvedQuran =
              resolvedQuranMap[hitKey] ?? getCachedResolvedQuranDhikr(hitInput);
            const isQuranBody =
              (item.entityType === 'DHIKR' || item.entityType === 'DUA') &&
              Boolean(resolvedQuran?.isQuranText);
            const isExpanded = Boolean(expandedQuranMap[hitKey]);
            const targetSurah =
              resolvedQuran?.surah ?? identifiedQuran?.surah ?? item.quranRef?.surah;
            const targetAyah =
              resolvedQuran?.ayah ?? identifiedQuran?.ayah ?? item.quranRef?.ayah;

            return (
              <Pressable
                onPress={() => jumpTabForHit(item.entityType)}
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-3xl border p-4 mb-3 gap-2"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-1.5">
                    <View style={{ backgroundColor: badge.bg }} className="rounded-xl px-2 py-0.5">
                      <Text style={{ color: badge.color }} className="text-[10px] font-bold">
                        {badge.shortLabelAr}
                      </Text>
                    </View>
                    <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2 py-0.5">
                      <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">
                        {entityTypeBadgeLabel(item.entityType)}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: theme.gold }} className="text-xs font-bold text-right flex-1">
                    {item.title}
                  </Text>
                </View>

                {isQuranBody && resolvedQuran ? (
                  <View className="gap-1.5">
                    <Text
                      style={{
                        color: theme.textPrimary,
                        fontFamily: 'UthmanicHafs',
                        fontSize: 19,
                        lineHeight: 36,
                        textAlign: 'right',
                        writingDirection: 'rtl',
                      }}
                    >
                      {resolvedQuran.ayahCount <= 8 || isExpanded
                        ? resolvedQuran.uthmaniText
                        : resolvedQuran.previewUthmaniText}
                    </Text>
                    {resolvedQuran.ayahCount > 8 ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleQuranExpanded(hitKey);
                        }}
                        style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                        className="self-end rounded-xl border px-2.5 py-1"
                      >
                        <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                          {isExpanded
                            ? 'عرض المختصر ▴'
                            : `عرض النص العثماني كاملاً (${resolvedQuran.ayahCount} آية) ▾`}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : (item.entityType === 'DHIKR' || item.entityType === 'DUA') &&
                  identifiedQuran?.forceQuranText &&
                  !resolvedQuran ? (
                  <Text style={{ color: theme.textMuted }} className="text-xs leading-6 text-right">
                    جارٍ جلب النص العثماني الموثق من المصحف...
                  </Text>
                ) : (
                  <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right">
                    {item.subtitle}
                  </Text>
                )}

                {typeof targetSurah === 'number' && typeof targetAyah === 'number' ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      openQuranReference(item.title, targetSurah, targetAyah);
                    }}
                    style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                    className="self-end rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5 mt-0.5"
                  >
                    <BookOpen size={12} color={theme.sage} />
                    <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                      افتحها في المصحف 📖
                    </Text>
                  </Pressable>
                ) : null}
              </Pressable>
            );
          }}
        />
      ) : activeTab === 'asma' ? (
        <AsmaSectionView onOpenEvidence={setEvidencePayload} />
      ) : activeTab === 'builder' ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        >
          <PropheticDuaBuilder />
        </ScrollView>
      ) : activeTab === 'duas' ? (
        <DuasEncyclopediaSection onOpenEvidence={setEvidencePayload} />
      ) : activeTab === 'adhkar' ? (
        <AdhkarDailySection onOpenEvidence={setEvidencePayload} />
      ) : activeTab === 'sunan' ? (
        <FlatList
          data={filteredSunan}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          ListHeaderComponent={
            <View className="gap-3 mb-3">
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-3xl border p-4 gap-2"
              >
                <View className="flex-row-reverse items-center justify-between gap-2">
                  <View className="flex-row-reverse items-center gap-1.5">
                    <Sparkles size={16} color={theme.gold} />
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">
                      دليل السنن النبوية المهجورة
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                    className="rounded-xl border px-2.5 py-1"
                  >
                    <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                      طبّقت اليوم: {appliedSunanCount} / {PROPHETIC_SUNAN_BANK.length}
                    </Text>
                  </View>
                </View>

                <Text style={{ color: theme.textMuted }} className="text-xs leading-5 text-right">
                  مرتبة حسب أوقات اليوم السبعة والمواقف اليومية مع الشرح المبسط والضوابط الفقهية الموثقة.
                </Text>

                {appliedSunanCount > 0 ? (
                  <Pressable
                    onPress={() => setAppliedSunanIds({})}
                    style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                    className="self-end rounded-xl border px-3 py-1"
                  >
                    <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">
                      تصفير متابعة اليوم
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <View className="flex-row-reverse flex-wrap gap-1.5">
                {sunanCategories.map((category) => {
                  const active = selectedSunanCategory === category;
                  return (
                    <Pressable
                      key={category}
                      onPress={() => setSelectedSunanCategory(category)}
                      style={{
                        backgroundColor: active ? theme.sage : theme.surface,
                        borderColor: active ? theme.sage : theme.border,
                      }}
                      className="rounded-2xl border px-3 py-1.5"
                    >
                      <Text
                        maxFontSizeMultiplier={1.2}
                        style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                        className="text-[11px] font-bold"
                      >
                        {category === 'الكل'
                          ? `الكل (${PROPHETIC_SUNAN_BANK.length})`
                          : category}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          }
          ListEmptyComponent={
            <View
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="rounded-3xl border p-6 items-center"
            >
              <Text style={{ color: theme.textMuted }} className="text-xs text-center">
                لا توجد سنن ضمن هذا التصنيف حالياً.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isApplied = Boolean(appliedSunanIds[item.id]);
            const isWeakAlert = item.grade === 'weak_rejected';
            const sunnahKey = `sunnah:${item.id}`;
            const sunnahInput = buildSunnahInput(item);
            const identifiedQuran = identifyQuranicDhikr(sunnahInput);
            const resolvedQuran =
              resolvedQuranMap[sunnahKey] ?? getCachedResolvedQuranDhikr(sunnahInput);
            const isExpanded = Boolean(expandedQuranMap[sunnahKey]);
            const targetSurah = resolvedQuran?.surah ?? identifiedQuran?.surah;
            const targetAyah = resolvedQuran?.ayah ?? identifiedQuran?.ayah;

            return (
              <View
                style={{
                  backgroundColor: theme.surface,
                  borderColor: isApplied ? theme.sage : theme.border,
                }}
                className="rounded-3xl border p-4 mb-3 gap-2.5"
              >
                <View className="flex-row-reverse items-start justify-between gap-2">
                  <View className="flex-1 items-end gap-1">
                    <Text style={{ color: theme.gold }} className="text-sm font-bold text-right">
                      {item.titleAr}
                    </Text>
                    <View
                      style={{ backgroundColor: theme.surfaceElevated }}
                      className="rounded-xl px-2.5 py-0.5"
                    >
                      <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">
                        {item.categoryLabel}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      backgroundColor: isWeakAlert ? theme.goldSoftBg : theme.sageSoftBg,
                    }}
                    className="rounded-xl px-2.5 py-1"
                  >
                    <Text
                      style={{ color: isWeakAlert ? theme.gold : theme.sage }}
                      className="text-[10px] font-bold"
                    >
                      {isWeakAlert ? 'مرصد التنقية' : 'سنة صحيحة'}
                    </Text>
                  </View>
                </View>

                <View
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="rounded-2xl p-3 gap-1.5"
                >
                  <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold text-right">
                    النص النبوي الثابت:
                  </Text>
                  <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right">
                    {item.authenticText}
                  </Text>
                  <Text style={{ color: theme.textMuted }} className="text-[11px] leading-5 text-right">
                    المصدر: {item.sourceCitation}
                  </Text>
                </View>

                {resolvedQuran?.isQuranText ? (
                  <View
                    style={{ backgroundColor: theme.background, borderColor: theme.gold }}
                    className="rounded-2xl border p-3.5 gap-2"
                  >
                    <View className="flex-row-reverse items-center justify-between gap-2">
                      <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">
                        النص القرآني بالرسم العثماني ({resolvedQuran.labelAr}):
                      </Text>
                      <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">
                        {resolvedQuran.ayahCount} آية
                      </Text>
                    </View>

                    <Text
                      style={{
                        color: theme.textPrimary,
                        fontFamily: 'UthmanicHafs',
                        fontSize: 19,
                        lineHeight: 36,
                        textAlign: 'right',
                        writingDirection: 'rtl',
                      }}
                    >
                      {resolvedQuran.ayahCount <= 8 || isExpanded
                        ? resolvedQuran.uthmaniText
                        : resolvedQuran.previewUthmaniText}
                    </Text>

                    <View className="flex-row-reverse flex-wrap items-center gap-2 pt-0.5">
                      {resolvedQuran.ayahCount > 8 ? (
                        <Pressable
                          onPress={() => toggleQuranExpanded(sunnahKey)}
                          style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                          className="rounded-xl border px-3 py-1"
                        >
                          <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
                            {isExpanded
                              ? 'عرض المختصر ▴'
                              : `عرض النص العثماني كاملاً (${resolvedQuran.ayahCount} آية) ▾`}
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() =>
                          openQuranReference(item.titleAr, resolvedQuran.surah, resolvedQuran.ayah)
                        }
                        style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                        className="rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5"
                      >
                        <BookOpen size={12} color={theme.sage} />
                        <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                          افتحها في المصحف 📖
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : identifiedQuran?.forceQuranText &&
                  typeof targetSurah === 'number' &&
                  typeof targetAyah === 'number' ? (
                  <View
                    style={{ backgroundColor: theme.background, borderColor: theme.gold }}
                    className="rounded-2xl border p-3.5 gap-2"
                  >
                    <Text style={{ color: theme.textMuted }} className="text-xs leading-6 text-right">
                      جارٍ جلب النص العثماني الموثق من المصحف...
                    </Text>
                    <Pressable
                      onPress={() => openQuranReference(item.titleAr, targetSurah, targetAyah)}
                      style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                      className="self-end rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5"
                    >
                      <BookOpen size={12} color={theme.sage} />
                      <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                        افتحها في المصحف 📖
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                <View
                  style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                  className="rounded-2xl border p-3 gap-1"
                >
                  <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">
                    ببساطة ووش تسوي اليوم:
                  </Text>
                  <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right">
                    {item.shortActionAr}
                  </Text>
                </View>

                <View className="gap-1 px-0.5">
                  <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">
                    الفائدة والضوابط الفقهية:
                  </Text>
                  <Text style={{ color: theme.textMuted }} className="text-xs leading-6 text-right">
                    {item.whyEvidenceAr}
                  </Text>
                </View>

                {item.disputeNote ? (
                  <View
                    style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                    className="rounded-2xl border p-3 gap-1"
                  >
                    <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">
                      تنبيه الخلاف والتحقيق:
                    </Text>
                    <Text style={{ color: theme.textPrimary }} className="text-xs leading-5 text-right">
                      {item.disputeNote}
                    </Text>
                  </View>
                ) : null}

                <Pressable
                  onPress={() => toggleSunanApplied(item.id)}
                  style={{
                    backgroundColor: isApplied ? theme.sage : theme.surfaceElevated,
                    borderColor: isApplied ? theme.sage : theme.border,
                  }}
                  className="rounded-2xl border px-4 py-2.5 flex-row-reverse items-center justify-center gap-1.5 mt-0.5"
                >
                  <Check size={15} color={isApplied ? '#FFFFFF' : theme.sage} />
                  <Text
                    style={{ color: isApplied ? '#FFFFFF' : theme.textPrimary }}
                    className="text-xs font-bold"
                  >
                    {isApplied ? 'طبّقتُها اليوم ✓ (مكتملة)' : 'طبّقتُها اليوم ✓'}
                  </Text>
                </Pressable>
              </View>
            );
          }}
        />
      ) : (
        <WarningRadarSection />
      )}

      <View className="px-3 pb-1.5">
        <SectionLinksStrip
          titleAr="شبكة الربط بالأقسام"
          links={[
            { labelAr: 'الأنبياء والمتون', pathname: '/prophets', params: { tab: 'timeline' }, tone: 'sky' },
            { labelAr: 'التسبيح بالأنامل', pathname: '/tasbih', tone: 'sage' },
            { labelAr: 'آداب الرؤيا', pathname: '/dreams', params: { tab: 'emergency' }, tone: 'violet' },
            { labelAr: 'السحر والرقية', pathname: '/ruqyah', params: { tab: 'ruqyah' }, tone: 'coral' },
            { labelAr: 'غض البصر', pathname: '/gaze', params: { tab: 'covenant' }, tone: 'sage' },
            { labelAr: 'المصحف الشريف', pathname: '/quran', tone: 'gold' },
          ]}
        />
      </View>
      <EvidenceModal
        visible={Boolean(evidencePayload)}
        payload={evidencePayload}
        onClose={() => setEvidencePayload(null)}
      />
    </SafeAreaView>
  );
}