import { FlashList, useRecyclingState } from '@shopify/flash-list';
import {
  BookOpen,
  Bookmark,
  Compass,
  Search,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { QuranWaqfTabContent } from '@/components/quran/QuranWaqfTabContent';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import {
  getAllSurahsMeta,
  getJuzStartPages,
  getSurahMeta,
  searchQuranOffline,
} from '@/lib/quranDb';
import { filterSurahsSmart, toWesternDigits } from '@/lib/quranSmartSearch';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranSearchHit, QuranSurahMeta } from '@/types/quran';

const SurahNavRow = memo(function SurahNavRow({
  s,
  theme,
  onSelect,
}: {
  s: QuranSurahMeta;
  theme: ReturnType<typeof useNafsiTheme>;
  onSelect: (target: QuranNavigationTarget) => void;
}) {
  const [tapped, setTapped] = useRecyclingState(false, [s.number]);
  return (
    <Pressable
      onPress={() => { setTapped(true); onSelect({ page: s.startPage, surah: s.number, ayah: 1 }); }}
      style={{ backgroundColor: tapped ? theme.sageSoftBg : theme.surfaceElevated, borderColor: tapped ? theme.sage : theme.border }}
      className="flex-row items-center justify-between rounded-2xl border px-4 py-3 mb-2"
    >
      <Text style={{ color: theme.sage }} className="text-xs font-bold">ص {s.startPage} • {s.ayahCount} آية</Text>
      <View className="flex-row items-center gap-2.5">
        <View className="items-end">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">{s.name}</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px]">{s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}</Text>
        </View>
        <View style={{ backgroundColor: theme.goldSoftBg }} className="w-8 h-8 rounded-full items-center justify-center">
          <Text style={{ color: theme.gold }} className="text-xs font-bold">{s.number}</Text>
        </View>
      </View>
    </Pressable>
  );
});

const SearchHitRow = memo(function SearchHitRow({
  hit,
  theme,
  onSelect,
}: {
  hit: QuranSearchHit;
  theme: ReturnType<typeof useNafsiTheme>;
  onSelect: (target: QuranNavigationTarget) => void;
}) {
  return (
    <Pressable
      onPress={() => onSelect({ page: hit.page, surah: hit.surah, ayah: hit.ayah, isolateSurah: false })}
      style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
      className="rounded-2xl border p-3.5 mb-2.5"
    >
      <View className="flex-row items-center justify-between mb-1.5">
        <View className="flex-row items-center gap-1.5">
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">ص {hit.page}</Text>
          {hit.matchHintAr ? <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-lg px-2 py-0.5"><Text style={{ color: theme.sage }} className="text-[9px] font-bold">{hit.matchHintAr}</Text></View> : null}
        </View>
        <Text style={{ color: theme.gold }} className="text-xs font-bold">{hit.surahName} • آية {hit.ayah}</Text>
      </View>
      <Text style={{ color: theme.textPrimary, fontFamily: 'UthmanicHafs', fontSize: 18, lineHeight: 31 }} className="text-right">{hit.uthmaniText}</Text>
    </Pressable>
  );
});

type NavTab = 'surahs' | 'juz' | 'search' | 'bookmarks' | 'waqf';

export interface QuranNavigationTarget {
  page: number;
  surah?: number;
  ayah?: number;
  isolateSurah?: boolean;
}

interface QuranNavigatorModalProps {
  visible: boolean;
  currentPage: number;
  bookmarks: number[];
  initialTab?: NavTab;
  onJumpToPage?: (page: number) => void;
  onJumpToTarget?: (target: QuranNavigationTarget) => void;
  onClose: () => void;
}

const QUICK_SEARCH_SUGGESTIONS = [
  'آية الكرسي',
  'أواخر البقرة',
  'البقرة 255',
  'آية النور',
  'دعاء يونس',
  'قل هو الله أحد',
];

const NAV_TABS: { id: NavTab; label: string }[] = [
  { id: 'surahs', label: 'السور (114)' },
  { id: 'juz', label: 'الأجزاء (30)' },
  { id: 'search', label: 'بحث ذكي' },
  { id: 'bookmarks', label: 'صفحة / حفظ' },
  { id: 'waqf', label: 'الوقف والسكت' },
];

const EMPTY_AYAH_BOOKMARKS: never[] = [];

export function QuranNavigatorModal(props: QuranNavigatorModalProps) {
  if (!props.visible) return null;
  return <QuranNavigatorModalBody {...props} />;
}

function QuranNavigatorModalBody({
  currentPage,
  bookmarks,
  initialTab = 'surahs',
  onJumpToPage,
  onJumpToTarget,
  onClose,
}: QuranNavigatorModalProps) {
  const theme = useNafsiTheme();
  const ayahBookmarks = useQuranStore((s) => s.ayahBookmarks ?? EMPTY_AYAH_BOOKMARKS);
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [surahFilter, setSurahFilter] = useState('');
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [ayahQuery, setAyahQuery] = useState('');
  const [searchResults, setSearchResults] = useState<QuranSearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const navigateTo = useCallback(
    (target: QuranNavigationTarget) => {
      if (onJumpToTarget) onJumpToTarget(target);
      else if (onJumpToPage) onJumpToPage(target.page);
      onClose();
    },
    [onJumpToTarget, onJumpToPage, onClose]
  );

  useEffect(() => {
    setActiveTab(initialTab);
    setPageInput(String(currentPage));
  }, [initialTab, currentPage]);

  const allSurahs = useMemo(() => getAllSurahsMeta(), []);
  const allJuz = useMemo(
    () => (activeTab === 'juz' ? getJuzStartPages() : []),
    [activeTab]
  );

  const filteredSurahs = useMemo(
    () => filterSurahsSmart(allSurahs, surahFilter),
    [allSurahs, surahFilter]
  );

  useEffect(() => {
    let active = true;
    const trimmed = ayahQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(() => {
      void searchQuranOffline(trimmed, 40).then((hits) => {
        if (active) {
          setSearchResults(hits);
          setIsSearching(false);
        }
      });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ayahQuery]);

  const handleGoPage = () => {
    const parsed = parseInt(toWesternDigits(pageInput), 10);
    if (!Number.isNaN(parsed)) {
      navigateTo({ page: Math.max(1, Math.min(604, parsed)) });
    }
  };

  const renderSurahItem = useCallback(
    ({ item: s }: { item: QuranSurahMeta }) => <SurahNavRow s={s} theme={theme} onSelect={navigateTo} />,
    [navigateTo, theme]
  );
  const renderSearchHit = useCallback(
    ({ item: hit }: { item: QuranSearchHit }) => <SearchHitRow hit={hit} theme={theme} onSelect={navigateTo} />,
    [navigateTo, theme]
  );
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/55 justify-end pt-12">
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
          }}
          className="flex-1 rounded-t-3xl border-t overflow-hidden"
        >
          <View
            style={{ borderBottomColor: theme.border }}
            className="flex-row items-center justify-between px-4 py-3.5 border-b"
          >
            <Pressable
              onPress={onClose}
              style={{ backgroundColor: theme.surfaceElevated }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <X size={18} color={theme.textPrimary} />
            </Pressable>

            <View className="flex-row items-center justify-center gap-2 flex-1">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                فهرس المصحف والبحث الذكي
              </Text>
              <BookOpen size={18} color={theme.sage} />
            </View>

            <View className="w-9 h-9" />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 10,
              gap: 8,
              alignItems: 'center',
            }}
          >
            {NAV_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={{
                    backgroundColor: selected ? theme.sage : theme.surfaceElevated,
                    borderColor: selected ? theme.sage : theme.border,
                    minHeight: 40,
                  }}
                  className="rounded-full border px-4 py-2 justify-center items-center"
                >
                  <Text
                    style={{
                      color: selected ? '#FFFFFF' : theme.textPrimary,
                      lineHeight: 18,
                    }}
                    className="text-xs font-bold"
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View className="flex-1 px-4 pb-6">
            {activeTab === 'surahs' ? (
              <View className="flex-1">
                <TextInput
                  value={surahFilter}
                  onChangeText={setSurahFilter}
                  placeholder="ابحث باسم السورة بدون تشكيل أو رقمها (مثل: الفاتحة أو 18)..."
                  placeholderTextColor={theme.textMuted}
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                  className="rounded-2xl border px-4 py-2.5 text-xs text-right mb-3"
                />
                <View style={{ flex: 1 }}>
                  <FlashList
                    data={filteredSurahs}
                    renderItem={renderSurahItem}
                    keyExtractor={(item) => String(item.number)}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 24 }}
                  />
                </View>
              </View>
            ) : null}

            {activeTab === 'juz' ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="gap-2 pb-6">
                  {allJuz.map((j) => (
                    <Pressable
                      key={j.juz}
                      onPress={() => navigateTo({ page: j.page })}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                      }}
                      className="flex-row items-center justify-between rounded-2xl border px-4 py-3.5"
                    >
                      <Text style={{ color: theme.sage }} className="text-xs font-bold">
                        صفحة {j.page}
                      </Text>
                      <View className="flex-row items-center gap-2">
                        <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">
                          الجزء {j.juz} ({j.surahName})
                        </Text>
                        <Compass size={15} color={theme.gold} />
                      </View>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            ) : null}

            {activeTab === 'search' ? (
              <View className="flex-1">
                <View
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  }}
                  className="flex-row items-center rounded-2xl border px-3.5 py-2 gap-2 mb-2.5"
                >
                  <Search size={16} color={theme.textMuted} />
                  <TextInput
                    value={ayahQuery}
                    onChangeText={setAyahQuery}
                    placeholder="ابحث ولو بخطأ إملائي، أو اكتب البقرة 255 / 2:255..."
                    placeholderTextColor={theme.textMuted}
                    style={{ color: theme.textPrimary }}
                    className="flex-1 text-xs text-right"
                  />
                  {ayahQuery.length > 0 ? (
                    <Pressable onPress={() => setAyahQuery('')}>
                      <X size={14} color={theme.textMuted} />
                    </Pressable>
                  ) : null}
                </View>

                {ayahQuery.trim().length < 2 ? (
                  <View className="mt-2">
                    <Text style={{ color: theme.textMuted }} className="text-xs text-right mb-2.5">
                      جرّب البحث الذكي (يتجاوز اختلاف الهمزات والأخطاء الإملائية
                      والتقريب الصوتي):
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                      {QUICK_SEARCH_SUGGESTIONS.map((s) => (
                        <Pressable
                          key={s}
                          onPress={() => setAyahQuery(s)}
                          style={{
                            backgroundColor: theme.sageSoftBg,
                            borderColor: theme.sage,
                          }}
                          className="rounded-xl border px-3 py-2 flex-row items-center gap-1"
                        >
                          <Sparkles size={11} color={theme.sage} />
                          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                            {s}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : isSearching ? (
                  <Text style={{ color: theme.textMuted }} className="text-xs text-center mt-8">
                    جارٍ البحث الذكي في الآيات والتفسير...
                  </Text>
                ) : searchResults.length === 0 ? (
                  <Text style={{ color: theme.textMuted }} className="text-xs text-center mt-8">
                    لم يُعثر على نتائج مطابقة، يُرجى كتابة كلمتين من الآية.
                  </Text>
                ) : (
                  <View style={{ flex: 1 }}>
                    <FlashList
                      data={searchResults}
                      renderItem={renderSearchHit}
                      keyExtractor={(item) => `${item.surah}-${item.ayah}`}
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={{ paddingBottom: 24 }}
                    />
                  </View>
                )}
              </View>
            ) : null}

            {activeTab === 'bookmarks' ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  }}
                  className="rounded-2xl border p-4 mb-4"
                >
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">
                    الانتقال المباشر لصفحة (من 1 إلى 604)
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={handleGoPage}
                      style={{ backgroundColor: theme.sage }}
                      className="rounded-xl px-4 py-2.5"
                    >
                      <Text className="text-white text-xs font-bold">انتقال</Text>
                    </Pressable>
                    <TextInput
                      value={pageInput}
                      onChangeText={setPageInput}
                      keyboardType="number-pad"
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      }}
                      className="flex-1 rounded-xl border px-3 py-2 text-center text-sm font-bold"
                    />
                  </View>
                </View>

                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">
                  الآيات المحفوظة ({ayahBookmarks.length})
                </Text>
                {ayahBookmarks.length === 0 ? (
                  <Text style={{ color: theme.textMuted }} className="text-xs text-right mb-4">
                    يمكنك حفظ أي آية بعينها من نافذة التفسير.
                  </Text>
                ) : (
                  <View className="gap-2 mb-4">
                    {ayahBookmarks.map((ab) => (
                      <Pressable
                        key={`${ab.surah}-${ab.ayah}`}
                        onPress={() =>
                          navigateTo({
                            page: ab.page,
                            surah: ab.surah,
                            ayah: ab.ayah,
                            isolateSurah: false,
                          })
                        }
                        style={{
                          backgroundColor: theme.surfaceElevated,
                          borderColor: theme.border,
                        }}
                        className="flex-row items-center justify-between rounded-2xl border px-4 py-3"
                      >
                        <Text style={{ color: theme.sage }} className="text-xs font-bold">
                          ص {ab.page} • فتح وتظليل
                        </Text>
                        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                          {getSurahMeta(ab.surah).name} • آية {ab.ayah}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">
                  الصفحات المحفوظة ({bookmarks.length})
                </Text>
                {bookmarks.length === 0 ? (
                  <Text style={{ color: theme.textMuted }} className="text-xs text-center mt-4">
                    لا توجد إشارات مرجعية محفوظة حتى الآن.
                  </Text>
                ) : (
                  <View className="gap-2 pb-6">
                    {bookmarks.map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => navigateTo({ page: p })}
                        style={{
                          backgroundColor: theme.surfaceElevated,
                          borderColor: theme.border,
                        }}
                        className="flex-row items-center justify-between rounded-2xl border px-4 py-3"
                      >
                        <Text style={{ color: theme.sage }} className="text-xs font-bold">
                          فتح الصفحة
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">
                            صفحة {p}
                          </Text>
                          <Bookmark size={15} color={theme.gold} />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}
              </ScrollView>
            ) : null}

            {activeTab === 'waqf' ? (
              <QuranWaqfTabContent onSelectTarget={navigateTo} />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
