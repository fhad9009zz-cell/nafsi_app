import { useRouter } from 'expo-router';
import { AlertTriangle, BookOpen, Clock, HandHeart, ShieldAlert, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { AdhkarSceneModal } from '@/components/duas/AdhkarSceneModal';
import { GradeAndQuranFooter } from '@/components/duas/GradeAndQuranFooter';
import type { EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { useNafsiTheme } from '@/constants/theme';
import { ADHKAR_DAILY_ENTRIES } from '@/data/adhkarDaily';
import {
  PROPHETIC_JAWAMI_DUAS,
  PROPHETIC_THANA_FORMULAS,
  PROPHETS_16_DUAS,
  QURANIC_DUAS,
  SAHABA_DUAS,
} from '@/data/duasEncyclopedia';
import {
  ANSWER_TIMES_12,
  DUA_ETIQUETTE_GUIDE,
  WARNING_OBSERVER_ITEMS,
} from '@/data/warningObserver';
import { toLegacyHadithGrade } from '@/lib/arabicNormalize';
import { getAyahPageNumber } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import type { DhikrEntry, DhikrPeriod, DuaEntry, WarningItem } from '@/types/adhkar';

type DuasSubTab = 'thana' | 'quranic' | 'prophets' | 'jawami' | 'sahaba' | 'times';

export function DuasEncyclopediaSection({
  onOpenEvidence,
}: {
  onOpenEvidence: (payload: EvidencePayload) => void;
}) {
  const theme = useNafsiTheme();
  const [subTab, setSubTab] = useState<DuasSubTab>('quranic');
  const favoriteDuaIds = useEncyclopediaStore((s) => s.favoriteDuaIds);
  const toggleFavoriteDua = useEncyclopediaStore((s) => s.toggleFavoriteDua);

  const subTabs: { id: DuasSubTab; label: string }[] = [
    { id: 'thana', label: 'الثناء والتعظيم (20)' },
    { id: 'quranic', label: 'القرآن (24)' },
    { id: 'prophets', label: 'الأنبياء (16)' },
    { id: 'jawami', label: 'جوامع النبي ﷺ' },
    { id: 'sahaba', label: 'الصحابة (10)' },
    { id: 'times', label: 'أوقات الإجابة وآدابه' },
  ];

  const activeDuas = useMemo<readonly DuaEntry[]>(() => {
    if (subTab === 'thana') return PROPHETIC_THANA_FORMULAS;
    if (subTab === 'quranic') return QURANIC_DUAS;
    if (subTab === 'prophets') return PROPHETS_16_DUAS;
    if (subTab === 'jawami') return PROPHETIC_JAWAMI_DUAS;
    if (subTab === 'sahaba') return SAHABA_DUAS;
    return [];
  }, [subTab]);

  const header = (
    <View className="flex-row-reverse flex-wrap gap-1.5 mb-3">
      {subTabs.map((t) => {
        const active = subTab === t.id;
        return (
          <Pressable
            key={t.id}
            onPress={() => setSubTab(t.id)}
            style={{
              backgroundColor: active ? theme.gold : theme.surface,
              borderColor: active ? theme.gold : theme.border,
            }}
            className="rounded-2xl border px-3 py-1.5"
          >
            <Text style={{ color: active ? '#101413' : theme.textPrimary }} className="text-xs font-bold">
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  if (subTab === 'times') {
    return (
      <FlatList
        data={ANSWER_TIMES_12}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View>
            {header}
            <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3 gap-2">
              <View className="flex-row-reverse items-center gap-1.5">
                <Sparkles size={15} color={theme.gold} />
                <Text style={{ color: theme.gold }} className="text-xs font-bold">
                  شروط قبول الدعاء وموانعه وهيئة اليدين
                </Text>
              </View>
              {DUA_ETIQUETTE_GUIDE.map((b) => (
                <View key={b.id} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-2.5">
                  <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold text-right">
                    {b.titleAr}
                  </Text>
                  <Text style={{ color: theme.textMuted }} className="text-[11px] leading-5 text-right mt-0.5">
                    {b.detailAr}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3">
            <View className="flex-row-reverse items-center gap-1.5 mb-1.5">
              <Clock size={14} color={theme.sage} />
              <Text style={{ color: theme.gold }} className="text-sm font-bold text-right flex-1">
                {item.titleAr}
              </Text>
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right mb-1.5">
              {item.evidenceTextAr}
            </Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">
              {item.fiqhNoteAr}
            </Text>
            <GradeAndQuranFooter
              titleAr={item.titleAr}
              shareBodyAr={`${item.evidenceTextAr}\n\n${item.fiqhNoteAr}`}
              grade={item.grade}
              sourceRef={item.sourceRef}
              quranRef={item.quranRef}
              onPressEvidence={() =>
                onOpenEvidence({
                  titleAr: item.titleAr,
                  authenticText: item.evidenceTextAr,
                  whyEvidenceAr: item.fiqhNoteAr,
                  sourceCitation: item.sourceRef,
                  grade: toLegacyHadithGrade(item.grade),
                })
              }
            />
          </View>
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 }}
      />
    );
  }

  return (
    <FlatList
      data={activeDuas}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={({ item }) => {
        const isFav = favoriteDuaIds.includes(item.id);
        return (
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3">
            <View className="flex-row items-center justify-between mb-1.5 gap-2">
              {item.attributionStatus === 'MARFU' || item.attributionStatus === 'MAWQUF' ? (
                <View
                  style={{
                    backgroundColor:
                      item.attributionStatus === 'MARFU' ? theme.sageSoftBg : theme.goldSoftBg,
                  }}
                  className="rounded-xl px-2 py-0.5"
                >
                  <Text
                    style={{
                      color: item.attributionStatus === 'MARFU' ? theme.sage : theme.gold,
                    }}
                    className="text-[10px] font-bold"
                  >
                    {item.attributionStatus === 'MARFU' ? 'مرفوع للنبي ﷺ' : 'موقوف على الصحابي'}
                  </Text>
                </View>
              ) : (
                <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">
                  {item.sourceRef}
                </Text>
              )}

              <Text style={{ color: theme.gold }} className="text-xs font-bold text-right flex-1">
                {item.title}
              </Text>
            </View>

            <Text style={{ color: theme.textPrimary }} className="text-sm leading-7 text-right font-semibold mb-2">
              {item.textDiacritized}
            </Text>

            {item.contextOrSecretOfAcceptance ? (
              <Text style={{ color: theme.textMuted }} className="text-[11px] leading-5 text-right">
                {item.contextOrSecretOfAcceptance}
              </Text>
            ) : null}

            <GradeAndQuranFooter
              titleAr={item.title}
              shareBodyAr={`${item.textDiacritized}\n\n${item.contextOrSecretOfAcceptance ?? ''}`}
              grade={item.grade}
              sourceRef={item.sourceRef}
              quranRef={item.quranRef}
              isFavorite={isFav}
              onToggleFavorite={() => toggleFavoriteDua(item.id)}
              onPressEvidence={() =>
                onOpenEvidence({
                  titleAr: item.title,
                  authenticText: item.textDiacritized,
                  whyEvidenceAr: item.contextOrSecretOfAcceptance ?? item.subCategory,
                  sourceCitation: item.sourceRef,
                  grade: toLegacyHadithGrade(item.grade),
                  disputeNote: item.gradeDetails,
                })
              }
            />
          </View>
        );
      }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 }}
      initialNumToRender={10}
    />
  );
}

const PERIOD_LABELS: { id: DhikrPeriod; label: string }[] = [
  { id: 'MORNING', label: 'الصباح' },
  { id: 'EVENING', label: 'المساء' },
  { id: 'POST_PRAYER', label: 'دبر الصلاة' },
  { id: 'SLEEP', label: 'النوم' },
  { id: 'WAKEUP', label: 'الاستيقاظ' },
  { id: 'ADHAN_MOSQUE', label: 'الأذان والمسجد' },
  { id: 'WUDU_FOOD_DRESS', label: 'الوضوء والطعام واللباس' },
  { id: 'TRAVEL_MAJLIS', label: 'كفارة المجلس والسفر' },
  { id: 'SEASONS_DAYS', label: 'سنن الفصول والأيام' },
  { id: 'ABSOLUTE', label: 'التسبيحات العظمى' },
];

export function AdhkarDailySection({
  onOpenEvidence,
}: {
  onOpenEvidence: (payload: EvidencePayload) => void;
}) {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [period, setPeriod] = useState<DhikrPeriod>('MORNING');
  const counts = useEncyclopediaStore((s) => s.dailyDhikrCounts);
  const incrementDhikr = useEncyclopediaStore((s) => s.incrementDhikrProgress);
  const [sceneItem, setSceneItem] = useState<DhikrEntry | null>(null);

  const list = useMemo(
    () => ADHKAR_DAILY_ENTRIES.filter((z) => z.period === period),
    [period]
  );

  const header = (
    <View className="gap-2.5 mb-3">
      <View className="flex-row-reverse flex-wrap gap-1.5">
        {PERIOD_LABELS.map((p) => {
          const active = period === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => setPeriod(p.id)}
              style={{
                backgroundColor: active ? theme.sage : theme.surface,
                borderColor: active ? theme.sage : theme.border,
              }}
              className="rounded-2xl border px-3 py-1.5"
            >
              <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-xs font-bold">
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => router.push('/tasbih')}
        style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
        className="rounded-2xl border px-3.5 py-2.5 flex-row-reverse items-center justify-between"
      >
        <View className="flex-row-reverse items-center gap-2">
          <HandHeart size={15} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-xs font-bold">
            انتقل للتسبيح بعقد الأنامل الـ 12 والمشاهد البصرية
          </Text>
        </View>
        <Text style={{ color: theme.gold }} className="text-xs font-bold">↗</Text>
      </Pressable>
    </View>
  );

  return (
    <>
    <FlatList
      data={list}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={({ item }: { item: DhikrEntry }) => {
        const cur = counts[item.id] ?? 0;
        const done = cur >= item.repeatCount;
        return (
          <View style={{ backgroundColor: theme.surface, borderColor: done ? theme.sage : theme.border }} className="rounded-3xl border p-4 mb-3">
            <View className="flex-row items-center justify-between mb-1.5">
              <Pressable
                onPress={() => incrementDhikr(item.id, item.repeatCount)}
                style={{
                  backgroundColor: done ? theme.sage : theme.sageSoftBg,
                  borderColor: theme.sage,
                }}
                className="rounded-2xl border px-3 py-1"
              >
                <Text style={{ color: done ? '#FFFFFF' : theme.sage }} className="text-xs font-bold">
                  {done ? `أُتمّ (${item.repeatCount})` : `الأنامل: ${cur} / ${item.repeatCount}`}
                </Text>
              </Pressable>
              <Text style={{ color: theme.gold }} className="text-xs font-bold text-right flex-1 ml-2">
                {item.title}
              </Text>
            </View>

            <Text style={{ color: theme.textPrimary }} className="text-sm leading-7 text-right font-semibold mb-1.5">
              {item.textDiacritized}
            </Text>

            {item.virtueNote ? (
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
                {item.virtueNote}
              </Text>
            ) : null}

            <Pressable
              onPress={() => setSceneItem(item)}
              style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
              className="self-end rounded-xl border px-2.5 py-1 flex-row-reverse items-center gap-1 mt-1.5"
            >
              <Sparkles size={12} color={theme.gold} />
              <Text maxFontSizeMultiplier={1.3} style={{ color: theme.gold }} className="text-[10px] font-bold">
                تأمل المشهد التفاعلي
              </Text>
            </Pressable>

            <GradeAndQuranFooter
              titleAr={item.title}
              shareBodyAr={`${item.textDiacritized}\n\nالتكرار: ${item.repeatCount}`}
              grade={item.grade}
              sourceRef={item.sourceRef}
              quranRef={item.quranRef}
              onPressEvidence={() =>
                onOpenEvidence({
                  titleAr: item.title,
                  authenticText: item.textDiacritized,
                  whyEvidenceAr: item.virtueNote ?? item.gradeDetails,
                  sourceCitation: item.sourceRef,
                  grade: toLegacyHadithGrade(item.grade),
                  disputeNote: item.gradeDetails,
                })
              }
            />
          </View>
        );
      }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 }}
    />
    <AdhkarSceneModal
      item={sceneItem}
      currentCount={sceneItem ? (counts[sceneItem.id] ?? 0) : 0}
      onIncrement={() => { if (sceneItem) incrementDhikr(sceneItem.id, sceneItem.repeatCount); }}
      onClose={() => setSceneItem(null)}
    />
    </>
  );
}

export function WarningRadarSection() {
  const theme = useNafsiTheme();
  const router = useRouter();

  const header = (
    <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-3xl border p-4 mb-3">
      <View className="flex-row-reverse items-center gap-2 mb-1">
        <ShieldAlert size={16} color={theme.coral} />
        <Text style={{ color: theme.coral }} className="text-xs font-bold">
          مرصد التحذير: تمييز الضعيف والموضوع والمختلف فيه
        </Text>
      </View>
      <Text style={{ color: theme.textPrimary }} className="text-[11px] leading-5 text-right">
        تُعزل الأحاديث الضعيفة والموضوعة والألفاظ غير الثابتة عن قوائم الأوراد اليومية مع بيان علتها عند المحققين وإرشادك للبديل النبوي الصحيح.
      </Text>
    </View>
  );

  return (
    <FlatList
      data={WARNING_OBSERVER_ITEMS}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={({ item }: { item: WarningItem }) => {
        const isDisputed = item.grade === 'HASAN_OR_DISPUTED';
        const tint = isDisputed ? theme.gold : theme.coral;
        const tintBg = isDisputed ? theme.goldSoftBg : theme.coralSoftBg;
        return (
          <View style={{ backgroundColor: theme.surface, borderColor: tint }} className="rounded-3xl border p-4 mb-3 gap-2">
            <View className="flex-row-reverse items-center justify-between gap-2">
              <View style={{ backgroundColor: tintBg }} className="rounded-xl px-2.5 py-0.5 flex-row-reverse items-center gap-1">
                <AlertTriangle size={11} color={tint} />
                <Text style={{ color: tint }} className="text-[10px] font-bold">
                  {isDisputed ? 'مختلف فيه / حسن بشواهده' : 'ضعيف / موضوع — يُترك'}
                </Text>
              </View>
            </View>

            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right leading-5">
              {item.misconceptionTitle}
            </Text>

            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              العلة والتحرير: {item.defectReason} — {item.scholarsVerdict}
            </Text>

            <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3 gap-1.5">
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">
                البديل النبوي الصحيح:
              </Text>
              <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right font-semibold">
                {item.authenticAlternativeText}
              </Text>
              {item.alternativeQuranRef ? (
                <Pressable
                  onPress={() => {
                    const q = item.alternativeQuranRef!;
                    const page = getAyahPageNumber(q.surah, q.ayah);
                    const params = prepareQuranJumpAndReturn({ ...q, page }, item.misconceptionTitle, '/duas');
                    router.push({ pathname: '/quran', params });
                  }}
                  style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
                  className="self-end rounded-xl border px-2.5 py-1 flex-row-reverse items-center gap-1 mt-1"
                >
                  <BookOpen size={12} color={theme.sage} />
                  <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                    افتح الآية البديلة في المصحف
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 }}
    />
  );
}
