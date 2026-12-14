import { AlertTriangle, CheckCircle2, Eye, HelpCircle, RotateCcw } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import { MUTASHABIHAT_BANK } from '@/data/quranMasteryBank';
import { reviewSrsCardAsync, type HifzSrsCard } from '@/lib/quranPlannerDb';
import type { QuranAyahRecord } from '@/types/quran';

interface Props {
  pageAyahs: QuranAyahRecord[];
  cards: HifzSrsCard[];
  onRefresh: () => void;
}

export function QuranHifzQuizCard({ pageAyahs, cards, onRefresh }: Props) {
  const theme = useNafsiTheme();
  const [qIdx, setQIdx] = useState(0);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [mutIdx, setMutIdx] = useState(0);
  const [showTip, setShowTip] = useState(false);

  const quiz = useMemo(() => {
    if (pageAyahs.length < 3) return null;
    const baseIdx = qIdx % (pageAyahs.length - 1);
    const promptAyah = pageAyahs[baseIdx];
    const correctNext = pageAyahs[baseIdx + 1];
    const distractors = pageAyahs.filter((_, i) => i !== baseIdx && i !== baseIdx + 1).slice(0, 2);
    const options = [correctNext, ...distractors].sort((a, b) => a.ayah - b.ayah);
    return { promptAyah, correctNext, options };
  }, [pageAyahs, qIdx]);

  const activeMut = MUTASHABIHAT_BANK[mutIdx % MUTASHABIHAT_BANK.length];

  const handleSelectOption = async (opt: QuranAyahRecord, idx: number) => {
    if (!quiz || pickedIndex !== null) return;
    setPickedIndex(idx);
    const isCorrect = opt.surah === quiz.correctNext.surah && opt.ayah === quiz.correctNext.ayah;
    const matchedCard = cards.find((c) => c.surah === quiz.promptAyah.surah && quiz.promptAyah.ayah >= c.startAyah && quiz.promptAyah.ayah <= c.endAyah);
    if (matchedCard) {
      await reviewSrsCardAsync(matchedCard.id, isCorrect ? 3 : 1);
      onRefresh();
    }
  };

  return (
    <View className="gap-3">
      {quiz ? (
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border p-3.5 gap-2.5">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={() => { setPickedIndex(null); setQIdx((v) => v + 1); }} className="flex-row items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: theme.surfaceElevated }}>
              <RotateCcw size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">سؤال آخر</Text>
            </Pressable>
            <View className="flex-row-reverse items-center gap-1.5">
              <HelpCircle size={15} color={theme.gold} />
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black">اختبار الآية التالية (يحدّث المراجعة تلقائياً)</Text>
            </View>
          </View>
          <Text style={{ color: theme.textSecondary, fontFamily: 'UthmanicHafs' }} className="text-base text-right leading-7">
            {quiz.promptAyah.uthmaniText} ﴿{quiz.promptAyah.ayah}﴾
          </Text>
          {quiz.options.map((opt, idx) => {
            const isCorrect = opt.ayah === quiz.correctNext.ayah && opt.surah === quiz.correctNext.surah;
            const chosen = pickedIndex === idx;
            const borderCol = pickedIndex === null ? theme.border : isCorrect ? theme.sage : chosen ? theme.coral : theme.border;
            return (
              <Pressable key={`${opt.surah}-${opt.ayah}`} onPress={() => { void handleSelectOption(opt, idx); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: borderCol }} className="rounded-xl border p-2.5 flex-row-reverse items-center justify-between gap-2">
                <Text numberOfLines={2} style={{ color: theme.textPrimary, fontFamily: 'UthmanicHafs' }} className="flex-1 text-sm text-right">{opt.uthmaniText}</Text>
                {pickedIndex !== null && isCorrect ? <CheckCircle2 size={15} color={theme.sage} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-2xl border p-3.5 gap-2">
        <View className="flex-row items-center justify-between">
          <Pressable onPress={() => { setShowTip(false); setMutIdx((v) => v + 1); }}><Text style={{ color: theme.sage }} className="text-[11px] font-bold">المتشابه التالي</Text></Pressable>
          <View className="flex-row-reverse items-center gap-1.5">
            <AlertTriangle size={14} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-xs font-black">تنبيه المتشابهات بين السور</Text>
          </View>
        </View>
        <Text style={{ color: theme.textPrimary, fontFamily: 'UthmanicHafs' }} className="text-base text-right">{activeMut.phraseAr}</Text>
        {activeMut.refs.map((r) => (
          <Text key={`${r.surah}-${r.ayah}`} style={{ color: theme.textSecondary }} className="text-[11px] text-right">• {r.noteAr}</Text>
        ))}
        <Pressable onPress={() => setShowTip((v) => !v)} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl py-1.5 px-3 flex-row-reverse items-center justify-center gap-1.5">
          <Eye size={13} color={theme.sage} />
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">{showTip ? activeMut.distinctionTipAr : 'أظهر ضابط التمييز في الحفظ'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
