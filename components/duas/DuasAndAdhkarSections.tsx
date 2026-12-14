import { useRouter } from 'expo-router';
import { AlertTriangle, ArrowRight, BookOpen, CheckCircle2, ChevronDown, ChevronUp, Clock, ShieldAlert, Sparkles } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { ADHKAR_GROUPS, AdhkarCategoryGrid } from '@/components/duas/AdhkarCategoryGrid';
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
import { resolveFullDhikrText } from '@/lib/adhkarFullText';
import { toLegacyHadithGrade } from '@/lib/arabicNormalize';
import { getAyahPageNumber } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import type { DhikrEntry, DuaEntry, WarningItem } from '@/types/adhkar';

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
                  authenticText: item.quranRef ? `الدليل من القرآن (${item.sourceRef}): ${item.textDiacritized}` : item.textDiacritized,
                  virtueAr: item.contextOrSecretOfAcceptance,
                  whyEvidenceAr: item.gradeDetails,
                  sourceCitation: item.sourceRef,
                  grade: toLegacyHadithGrade(item.grade),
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

export function partitionCompletedAdhkar(items: readonly DhikrEntry[], countsMap: Record<string, number>): { active: DhikrEntry[]; completed: DhikrEntry[] } {
  const active: DhikrEntry[] = [];
  const completed: DhikrEntry[] = [];
  for (const item of items) {
    if ((countsMap[item.id] ?? 0) >= item.repeatCount) completed.push(item);
    else active.push(item);
  }
  return { active, completed };
}

function AnimatedAdhkarCard({
  item,
  cur,
  isFading,
  reduceMotion,
  onIncrement,
  onCompleteNow,
  onOpenScene,
  onOpenEvidence,
}: {
  item: DhikrEntry;
  cur: number;
  isFading: boolean;
  reduceMotion: boolean;
  onIncrement: () => void;
  onCompleteNow?: () => void;
  onOpenScene: () => void;
  onOpenEvidence: () => void;
}) {
  const theme = useNafsiTheme();
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  const done = cur >= item.repeatCount;
  const [showFull, setShowFull] = useState(false);
  const fullDhikr = useMemo(() => resolveFullDhikrText(item), [item]);

  useEffect(() => {
    if (isFading && !reduceMotion) {
      opacity.value = withTiming(0, { duration: 250 });
      scale.value = withTiming(0.96, { duration: 250 });
    } else {
      opacity.value = 1;
      scale.value = 1;
    }
  }, [isFading, reduceMotion, opacity, scale]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animStyle, { backgroundColor: theme.surface, borderColor: done ? theme.sage : theme.border }]} className="rounded-3xl border p-4 mb-3">
      <View className="flex-row items-center justify-between mb-1.5">
        <View className="flex-row items-center gap-1.5">
        <Pressable
          onPress={onIncrement}
          style={{
            backgroundColor: done ? theme.sage : theme.sageSoftBg,
            borderColor: theme.sage,
          }}
          className="rounded-2xl border px-3 py-1"
        >
          <Text style={{ color: done ? '#FFFFFF' : theme.sage }} className="text-xs font-bold">
            {done ? 'أُتمّ (' + item.repeatCount + ')' : 'الأنامل: ' + cur + ' / ' + item.repeatCount}
          </Text>
        </Pressable>
        {!done && item.repeatCount > 1 && onCompleteNow ? <Pressable onPress={onCompleteNow} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-xl border px-2 py-1"><Text style={{ color: theme.gold }} className="text-[10px] font-bold">تم مسبقاً ✓</Text></Pressable> : null}
        </View>
        <Text style={{ color: theme.gold }} className="text-xs font-bold text-right flex-1 ml-2">
          {item.title}
        </Text>
      </View>

      <Text style={{ color: theme.textPrimary }} className="text-sm leading-7 text-right font-semibold mb-1.5">
        {showFull && fullDhikr ? fullDhikr : item.textDiacritized}
      </Text>
      {fullDhikr ? (
        <Pressable onPress={() => setShowFull((v) => !v)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="self-end rounded-xl border px-2.5 py-1 mb-1">
          <Text style={{ color: theme.gold }} className="text-[10px] font-black">{showFull ? 'إخفاء النص الكامل ▴' : 'عرض النص الكامل للذكر ▾'}</Text>
        </Pressable>
      ) : null}

      {item.virtueNote ? (
        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
          {item.virtueNote}
        </Text>
      ) : null}

      <Pressable
        onPress={onOpenScene}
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
        shareBodyAr={item.textDiacritized + '\n\nالتكرار: ' + item.repeatCount}
        grade={item.grade}
        sourceRef={item.sourceRef}
        quranRef={item.quranRef}
        onPressEvidence={onOpenEvidence}
      />
    </Animated.View>
  );
}

export function AdhkarDailySection({ onOpenEvidence }: { onOpenEvidence: (payload: EvidencePayload) => void }) {
  const theme = useNafsiTheme();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const selectedGroupId = useEncyclopediaStore((s) => s.selectedAdhkarGroupId);
  const setSelectedGroupId = useEncyclopediaStore((s) => s.setSelectedAdhkarGroupId);
  const counts = useEncyclopediaStore((s) => s.dailyDhikrCounts);
  const incrementDhikr = useEncyclopediaStore((s) => s.incrementDhikrProgress);
  const completeDhikrNow = useEncyclopediaStore((s) => s.completeDhikrImmediately);
  const markManyDhikr = useEncyclopediaStore((s) => s.markManyDhikrCompleted);
  const resetDhikr = useEncyclopediaStore((s) => s.resetDhikrProgress);
  const resetManyDhikr = useEncyclopediaStore((s) => s.resetManyDhikrProgress);
  const [sceneItem, setSceneItem] = useState<DhikrEntry | null>(null);
  const [completedDrawerOpen, setCompletedDrawerOpen] = useState(false);
  const [fadingIds, setFadingIds] = useState<Record<string, boolean>>({});
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      for (const t of timersRef.current) clearTimeout(t);
      timersRef.current = [];
    };
  }, []);

  const activeGroup = useMemo(() => ADHKAR_GROUPS.find((g) => g.id === selectedGroupId) ?? null, [selectedGroupId]);
  const list = useMemo(() => (activeGroup ? ADHKAR_DAILY_ENTRIES.filter(activeGroup.match) : []), [activeGroup]);

  const { active: baseActive, completed: baseCompleted } = useMemo(() => partitionCompletedAdhkar(list, counts), [list, counts]);
  const displayedActive = useMemo(
    () => list.filter((item) => (counts[item.id] ?? 0) < item.repeatCount || Boolean(fadingIds[item.id])),
    [list, counts, fadingIds]
  );
  const archivedCompleted = useMemo(
    () => baseCompleted.filter((item) => !fadingIds[item.id]),
    [baseCompleted, fadingIds]
  );

  const handleTapIncrement = (item: DhikrEntry) => {
    const cur = counts[item.id] ?? 0;
    if (!reduceMotion && cur < item.repeatCount && cur + 1 >= item.repeatCount) {
      setFadingIds((prev) => ({ ...prev, [item.id]: true }));
      incrementDhikr(item.id, item.repeatCount);
      const timer = setTimeout(() => {
        setFadingIds((prev) => {
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
      }, 270);
      timersRef.current.push(timer);
      return;
    }
    incrementDhikr(item.id, item.repeatCount);
  };

  if (!activeGroup) return <AdhkarCategoryGrid onSelectGroup={setSelectedGroupId} />;

  const header = (
    <View className="gap-2 mb-3">
      <View className="flex-row-reverse items-center justify-between gap-2">
        <Pressable onPress={() => { setCompletedDrawerOpen(false); setSelectedGroupId(null); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5">
          <ArrowRight size={14} color={theme.textPrimary} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">كل أقسام الأذكار</Text>
        </Pressable>
        <Text style={{ color: theme.gold }} className="text-sm font-black">{activeGroup.label} ({baseActive.length}/{list.length})</Text>
      </View>
      <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border px-3 py-2 gap-2">
        <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">«أحب الأعمال إلى الله أدومها وإن قلّ» — يمكنك تحديد الأذكار المنجزة مسبقاً أو تكرارها</Text>
        <View className="flex-row-reverse gap-2">
          {baseActive.length > 0 ? <Pressable onPress={() => markManyDhikr(baseActive)} style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="flex-1 rounded-xl border py-1.5 items-center"><Text style={{ color: theme.sage }} className="text-[10px] font-black">تحديد الكل منجزاً مسبقاً ✓</Text></Pressable> : null}
          {archivedCompleted.length > 0 ? <Pressable onPress={() => resetManyDhikr(archivedCompleted.map((z) => z.id))} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="flex-1 rounded-xl border py-1.5 items-center"><Text style={{ color: theme.gold }} className="text-[10px] font-black">إعادة الكل للتكرار ↻</Text></Pressable> : null}
        </View>
      </View>
    </View>
  );

  const emptyCompleted = (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-3xl border p-5 items-center gap-2 mb-3">
      <Text style={{ color: theme.sage }} className="text-sm font-black text-center">ما شاء الله! أتممت أذكار هذا القسم اليوم ✓</Text>
      <Text style={{ color: theme.textMuted }} className="text-xs text-center">«أحب الأعمال إلى الله أدومها وإن قلّ» (متفق عليه)</Text>
    </View>
  );

  const completedFooter = archivedCompleted.length > 0 ? (
    <View className="mt-2 mb-4 gap-2">
      <Pressable
        onPress={() => setCompletedDrawerOpen((v) => !v)}
        style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.sage }}
        className="rounded-2xl border px-3.5 py-3 flex-row-reverse items-center justify-between"
      >
        <View className="flex-row-reverse items-center gap-2">
          <CheckCircle2 size={16} color={theme.sage} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">سجل الأذكار المنجزة اليوم ({archivedCompleted.length})</Text>
        </View>
        {completedDrawerOpen ? <ChevronUp size={16} color={theme.sage} /> : <ChevronDown size={16} color={theme.sage} />}
      </Pressable>
      {completedDrawerOpen ? (
        <View className="gap-2">
          {archivedCompleted.map((item) => (
            <View key={'done-' + item.id} style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-2xl border p-3.5 gap-1.5">
              <View className="flex-row-reverse items-center justify-between gap-2">
                <Text style={{ color: theme.gold }} className="text-xs font-bold text-right flex-1">{item.title}</Text>
                <View className="flex-row items-center gap-1.5">
                  <Pressable onPress={() => resetDhikr(item.id)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-full border px-2.5 py-0.5"><Text style={{ color: theme.gold }} className="text-[10px] font-black">تكرار / إعادة ↻</Text></Pressable>
                  <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-2.5 py-0.5"><Text style={{ color: theme.sage }} className="text-[10px] font-black">أُنجز ({item.repeatCount}×)</Text></View>
                </View>
              </View>
              <Text style={{ color: theme.textSecondary }} className="text-xs leading-6 text-right">{resolveFullDhikrText(item) ?? item.textDiacritized}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  ) : undefined;

  return (
    <>
      <FlatList
        data={displayedActive}
        ListEmptyComponent={emptyCompleted}
        ListFooterComponent={completedFooter}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        renderItem={({ item }: { item: DhikrEntry }) => (
          <AnimatedAdhkarCard
            item={item}
            cur={counts[item.id] ?? 0}
            isFading={Boolean(fadingIds[item.id])}
            reduceMotion={reduceMotion}
            onIncrement={() => handleTapIncrement(item)}
            onCompleteNow={() => completeDhikrNow(item.id, item.repeatCount)}
            onOpenScene={() => setSceneItem(item)}
            onOpenEvidence={() =>
              onOpenEvidence({
                titleAr: item.title,
                authenticText: item.proofTextAr ?? item.textDiacritized,
                virtueAr: item.virtueNote,
                whyEvidenceAr: item.gradeDetails,
                sourceCitation: item.sourceRef,
                grade: toLegacyHadithGrade(item.grade),
              })
            }
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 }}
      />
      <AdhkarSceneModal
        item={sceneItem}
        currentCount={sceneItem ? (counts[sceneItem.id] ?? 0) : 0}
        onIncrement={() => { if (sceneItem) handleTapIncrement(sceneItem); }}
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
                  {isDisputed ? 'ثابت بشواهده / مسألة خلافية معتبرة' : 'غير ثابت (ضعيف أو موضوع يُترك العمل به)'}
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
