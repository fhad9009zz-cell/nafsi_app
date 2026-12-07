import {
  BookOpen,
  Bookmark,
  Compass,
  Info,
  Search,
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
import { WAQF_GLOSSARY } from '@/data/waqfGlossary';
import {
  getAllSurahsMeta,
  getJuzStartPages,
  searchQuranOffline,
} from '@/lib/quranDb';
import type { QuranSearchHit } from '@/types/quran';

type NavTab = 'surahs' | 'juz' | 'search' | 'bookmarks' | 'waqf';

interface QuranNavigatorModalProps {
  visible: boolean;
  currentPage: number;
  bookmarks: number[];
  initialTab?: NavTab;
  onJumpToPage: (page: number) => void;
  onClose: () => void;
}

export function QuranNavigatorModal({
  visible,
  currentPage,
  bookmarks,
  initialTab = 'surahs',
  onJumpToPage,
  onClose,
}: QuranNavigatorModalProps) {
  const theme = useNafsiTheme();
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [surahFilter, setSurahFilter] = useState('');
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [ayahQuery, setAyahQuery] = useState('');
  const [searchResults, setSearchResults] = useState<QuranSearchHit[]>([]);

  useEffect(() => {
    setActiveTab(initialTab);
    setPageInput(String(currentPage));
  }, [initialTab, currentPage, visible]);

  const allSurahs = useMemo(() => getAllSurahsMeta(), []);
  const allJuz = useMemo(() => getJuzStartPages(), []);

  const filteredSurahs = useMemo(() => {
    const q = surahFilter.trim();
    if (!q) return allSurahs;
    return allSurahs.filter(
      (s) =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q.toLowerCase()) ||
        String(s.number) === q
    );
  }, [allSurahs, surahFilter]);

  useEffect(() => {
    let active = true;
    const runSearch = async () => {
      if (ayahQuery.trim().length < 2) {
        if (active) setSearchResults([]);
        return;
      }
      const hits = await searchQuranOffline(ayahQuery, 35);
      if (active) setSearchResults(hits);
    };
    void runSearch();
    return () => {
      active = false;
    };
  }, [ayahQuery]);

  const handleGoPage = () => {
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      onJumpToPage(Math.max(1, Math.min(604, parsed)));
      onClose();
    }
  };

  const tabs: { id: NavTab; label: string }[] = [
    { id: 'surahs', label: 'السور (114)' },
    { id: 'juz', label: 'الأجزاء (30)' },
    { id: 'search', label: 'بحث الآيات' },
    { id: 'bookmarks', label: 'صفحة / حفظ' },
    { id: 'waqf', label: 'علامات الوقف' },
  ];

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

          {/* تبويبات التنقل الخاطف */}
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

          {/* محتوى التبويب المختار */}
          <View className="flex-1 px-4 pb-6">
            {activeTab === 'surahs' ? (
              <>
                <TextInput
                  value={surahFilter}
                  onChangeText={setSurahFilter}
                  placeholder="ابحث باسم السورة أو رقمها..."
                  placeholderTextColor={theme.textMuted}
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                  className="rounded-2xl border px-4 py-2.5 text-xs text-right mb-3"
                />
                <ScrollView showsVerticalScrollIndicator={false}>
                  <View className="gap-2 pb-6">
                    {filteredSurahs.map((s) => (
                      <Pressable
                        key={s.number}
                        onPress={() => {
                          onJumpToPage(s.startPage);
                          onClose();
                        }}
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
                          ص {s.startPage} • {s.ayahCount} آية
                        </Text>

                        <View className="flex-row items-center gap-2.5">
                          <View className="items-end">
                            <Text
                              style={{ color: theme.textPrimary }}
                              className="text-sm font-bold"
                            >
                              {s.name}
                            </Text>
                            <Text
                              style={{ color: theme.textMuted }}
                              className="text-[10px]"
                            >
                              {s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
                            </Text>
                          </View>
                          <View
                            style={{ backgroundColor: theme.goldSoftBg }}
                            className="w-8 h-8 rounded-full items-center justify-center"
                          >
                            <Text
                              style={{ color: theme.gold }}
                              className="text-xs font-bold"
                            >
                              {s.number}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </>
            ) : null}

            {activeTab === 'juz' ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="gap-2 pb-6">
                  {allJuz.map((j) => (
                    <Pressable
                      key={j.juz}
                      onPress={() => {
                        onJumpToPage(j.page);
                        onClose();
                      }}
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
              <>
                <View
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  }}
                  className="flex-row items-center rounded-2xl border px-3.5 py-2 gap-2 mb-3"
                >
                  <Search size={16} color={theme.textMuted} />
                  <TextInput
                    value={ayahQuery}
                    onChangeText={setAyahQuery}
                    placeholder="اكتب كلمة أو آية بدون تشكيل (مثل: آمن الرسول)..."
                    placeholderTextColor={theme.textMuted}
                    style={{ color: theme.textPrimary }}
                    className="flex-1 text-xs text-right"
                  />
                </View>
                <ScrollView showsVerticalScrollIndicator={false}>
                  <View className="gap-2.5 pb-6">
                    {ayahQuery.trim().length < 2 ? (
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-xs text-center mt-8"
                      >
                        اكتب كلمتين أو حرفين للبحث الفوري في جميع آيات المصحف
                        بدون إنترنت.
                      </Text>
                    ) : searchResults.length === 0 ? (
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-xs text-center mt-8"
                      >
                        لم يُعثر على نتائج مطابقة.
                      </Text>
                    ) : (
                      searchResults.map((hit) => (
                        <Pressable
                          key={`${hit.surah}-${hit.ayah}`}
                          onPress={() => {
                            onJumpToPage(hit.page);
                            onClose();
                          }}
                          style={{
                            backgroundColor: theme.surfaceElevated,
                            borderColor: theme.border,
                          }}
                          className="rounded-2xl border p-3.5"
                        >
                          <View className="flex-row items-center justify-between mb-1.5">
                            <Text
                              style={{ color: theme.sage }}
                              className="text-[11px] font-bold"
                            >
                              صفحة {hit.page}
                            </Text>
                            <Text
                              style={{ color: theme.gold }}
                              className="text-xs font-bold"
                            >
                              {hit.surahName} • آية {hit.ayah}
                            </Text>
                          </View>
                          <Text
                            style={{
                              color: theme.textPrimary,
                              fontFamily: 'UthmanicHafs',
                              fontSize: 18,
                              lineHeight: 30,
                            }}
                            className="text-right"
                          >
                            {hit.uthmaniText}
                          </Text>
                        </Pressable>
                      ))
                    )}
                  </View>
                </ScrollView>
              </>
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
                  <View className="gap-2">
                    {bookmarks.map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => {
                          onJumpToPage(p);
                          onClose();
                        }}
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
                    رموز الوقف الستة في مصحف المدينة النبوية لا تُنطق، وإنما تُرسم
                    فوق الكلمات صوناً للمعنى القرآني.
                  </Text>
                  <Info size={16} color={theme.sage} />
                </View>
                <View className="gap-2.5 pb-6">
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
                        className="text-xs text-right leading-5 mb-1.5"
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
              </ScrollView>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
