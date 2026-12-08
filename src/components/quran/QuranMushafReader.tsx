import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSQLiteContext } from 'expo-sqlite';
import {
  type AyahRow,
  type EmotionalTone,
  type TafsirRow,
  WAQF_CHARS_REGEX,
  WAQF_GLOSSARY,
  type WaqfMarkInfo,
  getAyahTafsir,
  getPageAyahs,
  searchAyahsFast,
} from '../../db/quranDatabase';

interface QuranMushafReaderProps {
  initialPage?: number;
  nightMode?: boolean;
}

function getToneBarColor(tone: EmotionalTone, nightMode: boolean): string | null {
  if (!tone) return null;
  switch (tone) {
    case 'mercy':
      return nightMode ? '#6EA888' : '#5E8C72';
    case 'warning':
      return nightMode ? '#D48170' : '#C26D5B';
    case 'contemplation':
      return nightMode ? '#6BA3BE' : '#4E8098';
    case 'dua':
      return nightMode ? '#9E8CC2' : '#7E6B9E';
    default:
      return null;
  }
}

interface AyahItemProps {
  ayah: AyahRow;
  nightMode: boolean;
  showEmotionalBar: boolean;
  isSelected: boolean;
  onSelectAyah: (ayah: AyahRow) => void;
  onTapWaqf: (waqf: WaqfMarkInfo) => void;
}

const AyahItem = memo(function AyahItem({
  ayah,
  nightMode,
  showEmotionalBar,
  isSelected,
  onSelectAyah,
  onTapWaqf,
}: AyahItemProps) {
  // تبقى الحروف العثمانية بلون واحد قياسي تماماً، ويقتصر التلوين الاختياري على شريط هامشي 3px فقط
  const textColor = nightMode ? '#EAE4D8' : '#1E1D1B';
  const barColor = showEmotionalBar ? getToneBarColor(ayah.emotional_tone, nightMode) : null;

  const segments = useMemo(() => ayah.text_uthmani.split(WAQF_CHARS_REGEX), [ayah.text_uthmani]);

  return (
    <Pressable
      onPress={() => onSelectAyah(ayah)}
      style={[
        styles.ayahCard,
        isSelected && (nightMode ? styles.ayahSelectedDark : styles.ayahSelectedLight),
        barColor ? { borderRightWidth: 3, borderRightColor: barColor } : null,
      ]}
    >
      <Text style={[styles.ayahText, { color: textColor }]}>
        {segments.map((part, idx) => {
          const waqfInfo = WAQF_GLOSSARY[part];
          if (waqfInfo) {
            return (
              <Text
                key={`${ayah.id}-w-${idx}`}
                onPress={() => onTapWaqf(waqfInfo)}
                style={nightMode ? styles.waqfDark : styles.waqfLight}
              >
                {` ${part} `}
              </Text>
            );
          }
          return <Text key={`${ayah.id}-t-${idx}`}>{part}</Text>;
        })}
        <Text style={styles.ayahNumberBadge}>{` ﴿${ayah.ayah_number}﴾`}</Text>
      </Text>
    </Pressable>
  );
});

export const QuranMushafReader = memo(function QuranMushafReader({
  initialPage = 1,
  nightMode = false,
}: QuranMushafReaderProps) {
  const db = useSQLiteContext();
  const [page, setPage] = useState(initialPage);
  const [ayahs, setAyahs] = useState<AyahRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<AyahRow[] | null>(null);
  const [showEmotionalBar, setShowEmotionalBar] = useState(false); // Opt-in فقط
  const [selectedAyah, setSelectedAyah] = useState<AyahRow | null>(null);
  const [tafsir, setTafsir] = useState<TafsirRow | null>(null);
  const [tafsirSource, setTafsirSource] = useState<'muyassar' | 'mukhtasar'>('mukhtasar');
  const [activeWaqf, setActiveWaqf] = useState<WaqfMarkInfo | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    void getPageAyahs(db, page).then((rows) => {
      if (active) setAyahs(rows);
    });
    return () => {
      active = false;
    };
  }, [db, page]);

  // تأخير البحث 250ms لمنع تشغيل استعلام SQL مع كل ضغطة حرف سريعة
  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchQuery(text);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);

      if (text.trim().length < 2) {
        setSearchResults(null);
        return;
      }

      searchTimerRef.current = setTimeout(() => {
        void searchAyahsFast(db, text, 40).then((rows) => {
          setSearchResults(rows);
        });
      }, 250);
    },
    [db]
  );

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const handleSelectAyah = useCallback(
    (ayah: AyahRow) => {
      setSelectedAyah(ayah);
      setTafsir(null);
      void getAyahTafsir(db, ayah.surah_id, ayah.ayah_number).then((entry) => {
        setTafsir(entry);
      });
    },
    [db]
  );

  const displayedList = searchResults ?? ayahs;
  const bg = nightMode ? '#14171A' : '#FBF8F1';
  const panelBg = nightMode ? '#1D2227' : '#F3EDE0';
  const textPrimary = nightMode ? '#EAE4D8' : '#1E1D1B';

  const renderItem = useCallback(
    ({ item }: { item: AyahRow }) => (
      <AyahItem
        ayah={item}
        nightMode={nightMode}
        showEmotionalBar={showEmotionalBar}
        isSelected={selectedAyah?.id === item.id}
        onSelectAyah={handleSelectAyah}
        onTapWaqf={setActiveWaqf}
      />
    ),
    [handleSelectAyah, nightMode, selectedAyah?.id, showEmotionalBar]
  );

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      {/* شريط أدوات هادئ */}
      <View style={[styles.toolbar, { backgroundColor: panelBg }]}>
        <TextInput
          value={searchQuery}
          onChangeText={handleSearchChange}
          placeholder="ابحث في القرآن بدون تشكيل..."
          placeholderTextColor="#7D8587"
          style={[styles.searchInput, { color: textPrimary }]}
        />
        <View style={styles.optInRow}>
          <Text style={[styles.optInLabel, { color: textPrimary }]}>
            شريط التدبر الهامشي (اختياري)
          </Text>
          <Switch value={showEmotionalBar} onValueChange={setShowEmotionalBar} />
        </View>
        {showEmotionalBar && (
          <Text style={styles.ijtihadNote}>
            تنبيه: الشريط الهامشي اجتهاد بشري للاستئناس القلبي وليس حكماً توقيفياً ولا يغير رسم المصحف.
          </Text>
        )}
      </View>

      {/* قائمة FlashList v2 (لا تحتاج estimatedItemSize وتعيد تدوير العناصر بدون تهنيق) */}
      <FlashList
        data={displayedList}
        renderItem={renderItem}
        keyExtractor={(item) => String(item.id)}
        getItemType={() => 'ayah'}
        contentContainerStyle={styles.listPadding}
      />

      {/* التنقل السريع بين الصفحات 1 - 604 */}
      {!searchResults && (
        <View style={[styles.footerNav, { backgroundColor: panelBg }]}>
          <Pressable
            onPress={() => setPage((p) => Math.max(1, p - 1))}
            style={styles.navBtn}
          >
            <Text style={styles.navBtnText}>السابقة</Text>
          </Pressable>
          <Text style={[styles.pageLabel, { color: textPrimary }]}>صفحة {page} / 604</Text>
          <Pressable
            onPress={() => setPage((p) => Math.min(604, p + 1))}
            style={styles.navBtn}
          >
            <Text style={styles.navBtnText}>التالية</Text>
          </Pressable>
        </View>
      )}

      {/* بطاقة علامة الوقف التفاعلية */}
      <Modal visible={activeWaqf !== null} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setActiveWaqf(null)}>
          <View style={[styles.waqfCard, { backgroundColor: panelBg }]}>
            <Text style={[styles.waqfTitle, { color: textPrimary }]}>
              {activeWaqf?.symbol} — {activeWaqf?.name}
            </Text>
            <Text style={[styles.waqfBody, { color: textPrimary }]}>{activeWaqf?.ruling}</Text>
            <Text style={styles.waqfGuidance}>{activeWaqf?.guidance}</Text>
          </View>
        </Pressable>
      </Modal>

      {/* اللوحة السفلية الفورية للتفسير دون مغادرة المصحف */}
      <Modal visible={selectedAyah !== null} transparent animationType="slide">
        <Pressable style={styles.sheetOverlay} onPress={() => setSelectedAyah(null)}>
          <Pressable style={[styles.sheetBox, { backgroundColor: panelBg }]} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: textPrimary }]}>
                آية {selectedAyah?.ayah_number}
              </Text>
              <View style={styles.tafsirTabs}>
                <Pressable
                  onPress={() => setTafsirSource('mukhtasar')}
                  style={[styles.tabPill, tafsirSource === 'mukhtasar' && styles.tabPillActive]}
                >
                  <Text style={styles.tabText}>المختصر</Text>
                </Pressable>
                <Pressable
                  onPress={() => setTafsirSource('muyassar')}
                  style={[styles.tabPill, tafsirSource === 'muyassar' && styles.tabPillActive]}
                >
                  <Text style={styles.tabText}>الميسر</Text>
                </Pressable>
              </View>
            </View>
            <ScrollView style={styles.sheetScroll}>
              {tafsir?.gharib_words ? (
                <Text style={styles.gharibBox}>الغريب: {tafsir.gharib_words}</Text>
              ) : null}
              <Text style={[styles.tafsirBody, { color: textPrimary }]}>
                {tafsir
                  ? tafsirSource === 'mukhtasar'
                    ? tafsir.mukhtasar_text
                    : tafsir.muyassar_text
                  : 'جاري تحميل التفسير من القاعدة المحلية...'}
              </Text>
              {tafsir?.ayah_benefits ? (
                <Text style={styles.benefitsBox}>فوائد الآية: {tafsir.ayah_benefits}</Text>
              ) : null}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  toolbar: { padding: 12, gap: 8 },
  searchInput: {
    borderWidth: 1,
    borderColor: 'rgba(120,120,120,0.3)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    textAlign: 'right',
    fontSize: 15,
  },
  optInRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optInLabel: { fontSize: 13, fontWeight: '600' },
  ijtihadNote: { fontSize: 11, color: '#7B7466', textAlign: 'right' },
  listPadding: { padding: 14 },
  ayahCard: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderRadius: 10,
  },
  ayahSelectedLight: { backgroundColor: 'rgba(94, 140, 114, 0.14)' },
  ayahSelectedDark: { backgroundColor: 'rgba(110, 168, 136, 0.2)' },
  ayahText: {
    fontFamily: 'AmiriQuran-Regular',
    fontSize: 23,
    lineHeight: 42,
    textAlign: 'right',
  },
  ayahNumberBadge: { fontSize: 18, color: '#8A6F3E' },
  waqfLight: { color: '#9C5C38', fontWeight: '700' },
  waqfDark: { color: '#E09F7D', fontWeight: '700' },
  footerNav: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  navBtn: {
    backgroundColor: '#5E8C72',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  navBtnText: { color: '#FFFFFF', fontWeight: '700' },
  pageLabel: { fontSize: 14, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  waqfCard: { borderRadius: 18, padding: 18, gap: 8 },
  waqfTitle: { fontSize: 18, fontWeight: '800', textAlign: 'right' },
  waqfBody: { fontSize: 15, textAlign: 'right', lineHeight: 24 },
  waqfGuidance: { fontSize: 13, color: '#5E8C72', textAlign: 'right', fontWeight: '600' },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheetBox: {
    maxHeight: '55%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 17, fontWeight: '700' },
  tafsirTabs: { flexDirection: 'row-reverse', gap: 8 },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(130,130,130,0.2)',
  },
  tabPillActive: { backgroundColor: '#5E8C72' },
  tabText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  sheetScroll: { maxHeight: 280 },
  gharibBox: {
    fontSize: 14,
    color: '#9C5C38',
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'right',
  },
  tafsirBody: { fontSize: 16, lineHeight: 28, textAlign: 'right' },
  benefitsBox: {
    marginTop: 10,
    fontSize: 14,
    color: '#4B7860',
    lineHeight: 24,
    textAlign: 'right',
  },
});
