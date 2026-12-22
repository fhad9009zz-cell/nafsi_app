import { ChevronDown, ChevronUp, Link2, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { GradeAndQuranFooter } from '@/components/duas/GradeAndQuranFooter';
import type { EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { useNafsiTheme } from '@/constants/theme';
import {
  ASMA_ALLAH_99,
  ASMA_LIFE_NEED_LABELS,
  TAWQIFI_VERIFICATION_RULES,
  getRecommendedAsmaForNeed,
} from '@/data/asmaAllah';
import { toLegacyHadithGrade } from '@/lib/arabicNormalize';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import type { AsmaAllahEntry, AsmaLifeNeedKey } from '@/types/adhkar';

interface AsmaSectionViewProps {
  onOpenEvidence: (payload: EvidencePayload) => void;
}

type AsmaEntryWithOptionalNeed = AsmaAllahEntry & {
  need?: AsmaLifeNeedKey;
  primaryNeed?: AsmaLifeNeedKey;
  needs?: readonly AsmaLifeNeedKey[];
  lifeNeeds?: readonly AsmaLifeNeedKey[];
};

const NEED_FILTERS: readonly AsmaLifeNeedKey[] = [
  'distress',
  'provision',
  'marriage_family',
  'guidance',
  'concealment',
  'healing',
  'repentance',
  'parents_kin',
  'knowledge_work',
  'victory_justice',
  'travel_safety',
  'gratitude',
];

function resolveDuaForItem(
  item: AsmaAllahEntry,
  activeFilter: AsmaLifeNeedKey | 'all',
  repeatedDistressTexts: ReadonlySet<string>
): { duaText: string; needKey: AsmaLifeNeedKey } {
  const duas = item.lifeApplicationDuas;

  if (activeFilter !== 'all') {
    const filteredDua = duas?.[activeFilter]?.trim();
    if (filteredDua) {
      return { duaText: filteredDua, needKey: activeFilter };
    }
  }

  const ext = item as AsmaEntryWithOptionalNeed;
  const declaredNeed =
    ext.need ?? ext.primaryNeed ?? ext.needs?.[0] ?? ext.lifeNeeds?.[0];
  if (declaredNeed) {
    const declaredDua = duas?.[declaredNeed]?.trim();
    if (declaredDua) {
      return { duaText: declaredDua, needKey: declaredNeed };
    }
  }

  const availableEntries = Object.entries(duas ?? {}).filter(
    (entry): entry is [AsmaLifeNeedKey, string] =>
      typeof entry[1] === 'string' && entry[1].trim().length > 0
  );

  const uniqueEntry = availableEntries.find(
    ([key, text]) => !(key === 'distress' && repeatedDistressTexts.has(text.trim()))
  );
  if (uniqueEntry) {
    return { duaText: uniqueEntry[1].trim(), needKey: uniqueEntry[0] };
  }

  if (availableEntries.length > 0) {
    return {
      duaText: availableEntries[0][1].trim(),
      needKey: availableEntries[0][0],
    };
  }

  return {
    duaText: duas?.distress?.trim() ?? '',
    needKey: 'distress',
  };
}

export function AsmaSectionView({ onOpenEvidence }: AsmaSectionViewProps) {
  const theme = useNafsiTheme();
  const [selectedNeed, setSelectedNeed] = useState<AsmaLifeNeedKey | 'all'>('all');
  const [rulesExpanded, setRulesExpanded] = useState(false);

  const favoriteAsmaIds = useEncyclopediaStore((s) => s.favoriteAsmaIds);
  const toggleFavoriteAsma = useEncyclopediaStore((s) => s.toggleFavoriteAsma);

  const repeatedDistressTexts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of ASMA_ALLAH_99) {
      const text = entry.lifeApplicationDuas?.distress?.trim();
      if (text) {
        counts.set(text, (counts.get(text) ?? 0) + 1);
      }
    }
    const repeated = new Set<string>();
    for (const [text, count] of counts.entries()) {
      if (count > 1) repeated.add(text);
    }
    return repeated;
  }, []);

  const listData = useMemo<readonly AsmaAllahEntry[]>(() => {
    if (selectedNeed === 'all') return ASMA_ALLAH_99;
    return getRecommendedAsmaForNeed(selectedNeed);
  }, [selectedNeed]);

  const headerElement = (
    <View className="gap-3 mb-3">
      <Pressable
        onPress={() => setRulesExpanded((v) => !v)}
        style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
        className="rounded-3xl border p-3.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-between gap-2">
          {rulesExpanded ? (
            <ChevronUp size={16} color={theme.gold} />
          ) : (
            <ChevronDown size={16} color={theme.gold} />
          )}
          <View className="flex-1 flex-row-reverse items-center gap-2">
            <ShieldCheck size={16} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="flex-1 text-xs font-bold text-right">
              الأسماء الـ 99 التوقيفية (السِّتِّير، المُعطي، النَّصير، الشَّافي)
            </Text>
          </View>
        </View>

        {rulesExpanded ? (
          <View className="mt-3 gap-2">
            {TAWQIFI_VERIFICATION_RULES.map((rule) => (
              <View
                key={rule.id}
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-2xl border p-2.5"
              >
                <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">
                  {rule.circulatedPairTitle} — {rule.verdictTitle}
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-[11px] leading-5 text-right mt-1">
                  {rule.explanationAr}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-1.5">
            بمرجعية السعدي وابن باز وابن عثيمين وعبد الرزاق البدر — اضغط لعرض ضوابط التوقيف
          </Text>
        )}
      </Pressable>

      <View className="flex-row-reverse flex-wrap gap-2">
        <Pressable
          onPress={() => setSelectedNeed('all')}
          style={{
            backgroundColor: selectedNeed === 'all' ? theme.sage : theme.surface,
            borderColor: selectedNeed === 'all' ? theme.sage : theme.border,
          }}
          className="rounded-2xl border px-3 py-1.5 active:opacity-85"
        >
          <Text
            style={{ color: selectedNeed === 'all' ? '#FFFFFF' : theme.textPrimary }}
            className="text-xs font-bold"
          >
            الكل (99)
          </Text>
        </Pressable>
        {NEED_FILTERS.map((need) => {
          const active = selectedNeed === need;
          return (
            <Pressable
              key={need}
              onPress={() => setSelectedNeed(need)}
              style={{
                backgroundColor: active ? theme.gold : theme.surface,
                borderColor: active ? theme.gold : theme.border,
              }}
              className="rounded-2xl border px-3 py-1.5 active:opacity-85"
            >
              <Text
                style={{ color: active ? theme.onGold : theme.textPrimary }}
                className="text-xs font-bold"
              >
                {ASMA_LIFE_NEED_LABELS[need].labelAr}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: AsmaAllahEntry }) => {
    const grade = item.disputeNote ? 'HASAN_OR_DISPUTED' : 'SAHIH_THABIT';
    const { duaText: duaForCard, needKey } = resolveDuaForItem(
      item,
      selectedNeed,
      repeatedDistressTexts
    );
    const needLabel = ASMA_LIFE_NEED_LABELS[needKey]?.labelAr;
    const isFav = favoriteAsmaIds.includes(item.id);

    return (
      <View
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        className="rounded-3xl border p-4 mb-3"
      >
        <View className="flex-row items-center justify-between gap-2 mb-2.5">
          <View className="flex-row flex-wrap items-center gap-1.5 shrink">
            <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2 py-0.5">
              <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">
                #{item.orderIndex}
              </Text>
            </View>
            {item.pairing ? (
              <View
                style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                className="rounded-xl border px-2 py-0.5 flex-row-reverse items-center gap-1"
              >
                <Link2 size={10} color={theme.gold} />
                <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                  يُقرن بـ {item.pairing.pairedNameLabel}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="flex-row-reverse items-center gap-1.5 shrink-0">
            <Sparkles size={15} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-lg font-bold">
              {item.nameDiacritized}
            </Text>
          </View>
        </View>

        <Text style={{ color: theme.textMuted }} className="text-xs leading-5 text-right mb-2.5">
          {item.simpleMeaning}
        </Text>

        <View
          style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
          className="rounded-2xl border p-3 mb-2.5"
        >
          <View className="flex-row-reverse items-center justify-between gap-2 mb-1">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">
              كيف تدعو الله وتناديه به:
            </Text>
            {selectedNeed === 'all' && needLabel ? (
              <View
                style={{ backgroundColor: theme.sageSoftBg }}
                className="rounded-lg px-2 py-0.5"
              >
                <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                  {needLabel}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right font-semibold">
            «{duaForCard}»
          </Text>
        </View>

        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
          الدليل: {item.evidenceText} ({item.evidenceRef}) • الثمرة: {item.spiritualFruit}
        </Text>

        <GradeAndQuranFooter
          titleAr={`اسم الله: ${item.nameDiacritized}`}
          shareBodyAr={`${item.simpleMeaning}\n\nدعاء: «${duaForCard}»\nالدليل: ${item.evidenceText}`}
          grade={grade}
          sourceRef={item.evidenceRef}
          quranRef={item.quranRef}
          isFavorite={isFav}
          onToggleFavorite={() => toggleFavoriteAsma(item.id)}
          onPressEvidence={() =>
            onOpenEvidence({
              titleAr: `توثيق اسم الله: ${item.nameDiacritized}`,
              authenticText: item.evidenceText,
              whyEvidenceAr: `الثمرة السلوكية: ${item.spiritualFruit}${
                item.pairing ? `\nتنبيه التوقيف: ${item.pairing.theologicalNote}` : ''
              }`,
              sourceCitation: item.evidenceRef,
              grade: toLegacyHadithGrade(grade),
              disputeNote: item.disputeNote,
            })
          }
        />
      </View>
    );
  };

  return (
    <FlatList
      data={listData}
      extraData={{ selectedNeed, favoriteAsmaIds }}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={headerElement}
      renderItem={renderItem}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32 }}
      initialNumToRender={12}
      maxToRenderPerBatch={14}
      windowSize={7}
    />
  );
}