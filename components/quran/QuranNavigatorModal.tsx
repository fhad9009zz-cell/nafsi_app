import { FlashList } from '@shopify/flash-list';
import {
  BookOpen,
  Bookmark,
  Compass,
  Info,
  Search,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import {
  LAA_OMISSION_EXPLANATION,
  OPTIONAL_WAQF_TYPES,
  SAKT_POSITIONS_HAFS,
  SPECIAL_MARKS_GLOSSARY,
  WAQF_GLOSSARY,
} from '@/data/waqfGlossary';
import {
  getAllSurahsMeta,
  getJuzStartPages,
  getSurahMeta,
  searchQuranOffline,
} from '@/lib/quranDb';
import { filterSurahsSmart, toWesternDigits } from '@/lib/quranSmartSearch';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranSearchHit, QuranSurahMeta } from '@/types/quran';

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

export function QuranNavigatorModal({
  visible,
  currentPage,
  bookmarks,
  initialTab = 'surahs',
  onJumpToPage,
  onJumpToTarget,
  onClose,
}: QuranNavigatorModalProps) {
  const theme = useNafsiTheme();
  const ayahBookmarks = useQuranStore((s) => s.ayahBookmarks ?? []);
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [surahFilter, setSurahFilter] = useState('');
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [ayahQuery, setAyahQuery] = useState('');
  const [searchResults, setSearchResults] = useState<QuranSearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const navigateTo = (target: QuranNavigationTarget) => {
    if (onJumpToTarget) {
      onJumpToTarget(target);
    } else if (onJumpToPage) {
      onJumpToPage(target.page);
    }
    onClose();
  };

  useEffect(() => {
    setActiveTab(initialTab);
    setPageInput(String(currentPage));
  }, [initialTab, currentPage, visible]);

  const allSurahs = useMemo(() => getAllSurahsMeta(), []);
  const allJuz = useMemo(() => getJuzStartPages(), []);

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

  const tabs: { id: NavTab; label: string }[] = [
    { id: 'surahs', label: 'السور (114)' },
    { id: 'juz', label: 'الأجزاء (30)' },
    { id: 'search', label: 'بحث ذكي' },
    { id: 'bookmarks', label: 'صفحة / حفظ' },
    { id: 'waqf', label: 'الوقف والسكت' },
  ];

  const renderSurahItem = ({ item: s }: { item: QuranSurahMeta }) => (
    <Pressable
      onPress={() =>
        navigateTo({ page: s.startPage, surah: s.number, ayah: 1 })
      }
      style={{
        backgroundColor: theme.surfaceElevated,
        borderColor: theme.border,
      }}
      className="flex-row items-center justify-between rounded-2xl border px-4 py-3 mb-2"
    >
      <Text style={{ color: theme.sage }} className="text-xs font-bold">
        ص {s.startPage} • {s.ayahCount} آية
      </Text>

      <View className="flex-row items-center gap-2.5">
        <View className="items-end">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">
            {s.name}
          </Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px]">
            {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
          </Text>
        </View>
        <View
          style={{ backgroundColor: theme.goldSoftBg }}
          className="w-8 h-8 rounded-full items-center justify-center"
        >
          <Text style={{ color: theme.gold }} className="text-xs font-bold">
            {s.number}
          </Text>
        </View>
      </View>
    </Pressable>
  );

  const renderSearchHit = ({ item: hit }: { item: QuranSearchHit }) => (
    <Pressable
      onPress={() =>
        navigateTo({
          page: hit.page,
          surah: hit.surah,
          ayah: hit.ayah,
          isolateSurah: false,
        })
      }
      style={{
        backgroundColor: theme.surfaceElevated,
        borderColor: theme.border,
      }}
      className="rounded-2xl border p-3.5 mb-2.5"
    >
      <View className="flex-row items-center justify-between mb-1.5">
        <View className="flex-row items-center gap-1.5">
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
            ص {hit.page}
          </Text>
          {hit.matchHintAr ? (
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="rounded-lg px-2 py-0.5"
            >
              <Text style={{ color: theme.sage }} className="text-[9px] font-bold">
                {hit.matchHintAr}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={{ color: theme.gold }} className="text-xs font-bold">
          {hit.surahName} • آية {hit.ayah}
        </Text>
      </View>
      <Text
        style={{
          color: theme.textPrimary,
          fontFamily: 'UthmanicHafs',
          fontSize: 18,
          lineHeight: 31,
        }}
        className="text-right"
      >
        {hit.uthmaniText}
      </Text>
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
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
            className="flex-row items-center justify-between px-5 py-4 border-b"
          >
            <Pressable
              onPress={onClose}
              style={{ backgroundColor: theme.surfaceElevated }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <X size={18} color={theme.textPrimary} />
            </Pressable>

            <View className="flex-row items-center gap-2">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                فهرس المصحف والبحث الذكي
              </Text>
              <BookOpen size={18} color={theme.sage} />
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 10,
              gap: 8,
            }}
            style={{ maxHeight: 58 }}
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={{
                    backgroundColor: selected
                      ? theme.sage
                      : theme.surfaceElevated,
                  }}
                  className="rounded-full px-3.5 py-2 justify-center"
                >
                  <Text
                    style={{
                      color: selected ? '#FFFFFF' : theme.textPrimary,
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
                      <Text
                        style={{ color: theme.sage }}
                        className="text-xs font-bold"
                      >
                        صفحة {j.page}
                      </Text>
                      <View className="flex-row items-center gap-2">
                        <Text
                          style={{ color: theme.textPrimary }}
                          className="text-sm font-bold"
                        >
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
                    <Text
                      style={{ color: theme.textMuted }}
                      className="text-xs text-right mb-2.5"
                    >
                      جرّب البحث الذكي (يتجاوز اختلاف الهمزات والأخطاء الإملائية
                      والتقريب الصوتي):
                    </Text>
                    <View className="flex-row-reverse flex-wrap gap-2">
                      {QUICK_SEARCH_SUGGESTIONS.map((s) => (
                        <Pressable
                          key={s}
                          onPress={() => setAyahQuery(s)}
                          style={{
                            backgroundColor: theme.sageSoftBg,
                            borderColor: theme.sage,
                          }}
                          className="rounded-xl border px-3 py-1.5 flex-row items-center gap-1"
                        >
                          <Sparkles size={11} color={theme.sage} />
                          <Text
                            style={{ color: theme.sage }}
                            className="text-[11px] font-bold"
                          >
                            {s}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : isSearching ? (
                  <Text
                    style={{ color: theme.textMuted }}
                    className="text-xs text-center mt-8"
                  >
                    جارٍ البحث الذكي في الآيات والتفسير...
                  </Text>
                ) : searchResults.length === 0 ? (
                  <Text
                    style={{ color: theme.textMuted }}
                    className="text-xs text-center mt-8"
                  >
                    لم يُعثر على نتائج قريبة؛ جرّب كتابة كلمتين من الآية.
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
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs font-bold text-right mb-2"
                  >
                    الانتقال المباشر لصفحة (من 1 إلى 604)
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={handleGoPage}
                      style={{ backgroundColor: theme.sage }}
                      className="rounded-xl px-4 py-2.5"
                    >
                      <Text className="text-white text-xs font-bold">
                        انتقال
                      </Text>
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

                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold text-right mb-2"
                >
                  الآيات المحفوظة ({ayahBookmarks.length})
                </Text>
                {ayahBookmarks.length === 0 ? (
                  <Text
                    style={{ color: theme.textMuted }}
                    className="text-xs text-right mb-4"
                  >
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
                        <Text
                          style={{ color: theme.sage }}
                          className="text-xs font-bold"
                        >
                          ص {ab.page} • فتح وتظليل
                        </Text>
                        <Text
                          style={{ color: theme.textPrimary }}
                          className="text-xs font-bold"
                        >
                          {getSurahMeta(ab.surah).name} • آية {ab.ayah}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold text-right mb-2"
                >
                  الصفحات المحفوظة ({bookmarks.length})
                </Text>
                {bookmarks.length === 0 ? (
                  <Text
                    style={{ color: theme.textMuted }}
                    className="text-xs text-center mt-4"
                  >
                    لم تحفظ أي صفحة بعد.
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
                        <Text
                          style={{ color: theme.sage }}
                          className="text-xs font-bold"
                        >
                          فتح الصفحة
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <Text
                            style={{ color: theme.textPrimary }}
                            className="text-sm font-bold"
                          >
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
              <ScrollView showsVerticalScrollIndicator={false}>
                <View
                  style={{ backgroundColor: theme.sageSoftBg }}
                  className="rounded-2xl p-3.5 mb-3 flex-row items-center justify-end gap-2"
                >
                  <Text
                    style={{ color: theme.sage }}
                    className="flex-1 text-xs text-right leading-5 font-semibold"
                  >
                    علامات الوقف اجتهادية وضعها العلماء مراعاةً للمعنى؛ وتقتصر
                    الطبعات الحديثة لمصحف المدينة على خمس علامات رئيسية.
                  </Text>
                  <Info size={16} color={theme.sage} />
                </View>

                <View className="gap-2.5 mb-4">
                  {WAQF_GLOSSARY.map((item) => (
                    <View
                      key={item.id}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                      }}
                      className="rounded-2xl border p-3.5"
                    >
                      <View className="flex-row items-center justify-between mb-1.5">
                        <View
                          style={{ backgroundColor: theme.goldSoftBg }}
                          className="rounded-xl px-3 py-1"
                        >
                          <Text
                            style={{ color: theme.gold }}
                            className="text-sm font-black"
                          >
                            {item.symbol}
                          </Text>
                        </View>
                        <Text
                          style={{ color: theme.textPrimary }}
                          className="text-sm font-bold"
                        >
                          {item.termAr}
                        </Text>
                      </View>
                      <Text
                        style={{ color: theme.textSecondary }}
                        className="text-xs text-right leading-5 mb-1"
                      >
                        {item.rulingAr}
                      </Text>
                      <Text
                        style={{ color: theme.sage }}
                        className="text-[11px] text-right font-semibold mb-1"
                      >
                        {item.interactiveTipAr}
                      </Text>
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[11px] text-right leading-5"
                      >
                        {item.exampleAr}
                      </Text>
                    </View>
                  ))}
                </View>

                <View
                  style={{
                    backgroundColor: theme.goldSoftBg,
                    borderColor: theme.gold,
                  }}
                  className="rounded-2xl border p-3.5 mb-4"
                >
                  <Text
                    style={{ color: theme.gold }}
                    className="text-xs font-bold text-right mb-1"
                  >
                    لماذا غابت علامة «لا» عن طبعات مصحف المدينة الحديثة؟
                  </Text>
                  <Text
                    style={{ color: theme.textSecondary }}
                    className="text-[11px] text-right leading-5"
                  >
                    {LAA_OMISSION_EXPLANATION}
                  </Text>
                </View>

                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-bold text-right mb-2"
                >
                  مواضع السكت الستة في رواية حفص (من طريق الشاطبية)
                </Text>
                <Text
                  style={{ color: theme.textMuted }}
                  className="text-[11px] text-right leading-5 mb-2.5"
                >
                  السكت قطع الصوت زمناً يسيراً أقل من حركتين دون تنفس حال الوصل؛
                  مع التنبيه على أن السين فوق الصاد في (البقرة 245، الأعراف 69،
                  الطور 37) تعني النطق سيناً لا سكتاً.
                </Text>

                <View className="gap-2 mb-4">
                  {SAKT_POSITIONS_HAFS.map((sk) => (
                    <Pressable
                      key={sk.id}
                      onPress={() => {
                        const sMeta = getSurahMeta(sk.surah);
                        navigateTo({
                          page: sMeta.startPage,
                          surah: sk.surah,
                          ayah: sk.ayah,
                          isolateSurah: true,
                        });
                      }}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                      }}
                      className="rounded-2xl border p-3"
                    >
                      <View className="flex-row items-center justify-between mb-1">
                        <View
                          style={{
                            backgroundColor:
                              sk.status === 'obligatory'
                                ? theme.coralSoftBg
                                : theme.sageSoftBg,
                          }}
                          className="rounded-lg px-2 py-0.5"
                        >
                          <Text
                            style={{
                              color:
                                sk.status === 'obligatory'
                                  ? theme.coral
                                  : theme.sage,
                            }}
                            className="text-[10px] font-bold"
                          >
                            {sk.status === 'obligatory'
                              ? 'سكت واجب • اضغط للفتح'
                              : 'سكت جائز • اضغط للفتح'}
                          </Text>
                        </View>
                        <Text
                          style={{ color: theme.gold }}
                          className="text-xs font-bold"
                        >
                          {sk.locationLabelAr} — {sk.wordAr}
                        </Text>
                      </View>
                      <Text
                        style={{ color: theme.textSecondary }}
                        className="text-[11px] text-right leading-5"
                      >
                        {sk.explanationAr}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  }}
                  className="rounded-2xl border p-3.5 mb-4"
                >
                  <Text
                    style={{ color: theme.gold }}
                    className="text-xs font-bold text-right mb-1"
                  >
                    {SPECIAL_MARKS_GLOSSARY.sad_seen.termAr}
                  </Text>
                  <Text
                    style={{ color: theme.textSecondary }}
                    className="text-[11px] text-right leading-5"
                  >
                    {SPECIAL_MARKS_GLOSSARY.sad_seen.rulingAr}
                  </Text>
                </View>

                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-bold text-right mb-2"
                >
                  أقسام الوقف الاختياري وأحوال القارئ
                </Text>
                <View className="gap-2 pb-6">
                  {OPTIONAL_WAQF_TYPES.map((wt) => (
                    <View
                      key={wt.id}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                      }}
                      className="rounded-2xl border p-3"
                    >
                      <Text
                        style={{ color: theme.sage }}
                        className="text-xs font-bold text-right mb-1"
                      >
                        {wt.titleAr}
                      </Text>
                      <Text
                        style={{ color: theme.textSecondary }}
                        className="text-[11px] text-right leading-5 mb-1"
                      >
                        {wt.definitionAr}
                      </Text>
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[10px] text-right"
                      >
                        {wt.exampleAr}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
