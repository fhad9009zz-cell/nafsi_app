import * as Haptics from 'expo-haptics';
import { BookOpen, CheckCircle2, Lock, Sparkles, Volume2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { TajweedMakharijDiagram } from '@/components/quran/TajweedMakharijDiagram';
import { TajweedSkiaText, useQuranSkiaFont, type SkiaAyahSegment } from '@/components/quran/TajweedSkiaText';
import { useNafsiTheme } from '@/constants/theme';
import { TAJWEED_JOURNEY_STAGES } from '@/data/tajweedJourneyData';
import { prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getAyahRangeSync } from '@/lib/quranDb';
import { getWirdPlanStateAsync, unlockTajweedStageAsync } from '@/lib/quranPlannerDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { useQuranStore } from '@/store/useQuranStore';

interface Props { visible: boolean; onJumpToAyah: (surah: number, ayah: number) => void; onClose: () => void; }

export function TajweedJourneyModal({ visible, onJumpToAyah, onClose }: Props) {
  const theme = useNafsiTheme();
  const skiaFontMgr = useQuranSkiaFont();
  const reciterId = useQuranStore((s) => s.reciterId);
  const tajweedPalette = useQuranStore((s) => s.tajweedPalette);
  const tajweedUnderlines = useQuranStore((s) => s.tajweedUnderlines);
  const playSingleAyah = useQuranAudioStore((s) => s.playSingleAyah);
  const isPlaying = useQuranAudioStore((s) => s.isPlaying);
  const isAudioLoading = useQuranAudioStore((s) => s.isLoading);
  const activeAyah = useQuranAudioStore((s) => s.activeAyah);
  const stopAudio = useQuranAudioStore((s) => s.stopAudio);

  const [unlockedStage, setUnlockedStage] = useState(1);
  const [selectedStage, setSelectedStage] = useState(1);
  const [listenedMap, setListenedMap] = useState<Record<number, boolean>>({});
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [activeTapKey, setActiveTapKey] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    void getWirdPlanStateAsync().then((p) => {
      setUnlockedStage(p.tajweedUnlockedStage);
      setSelectedStage((cur) => Math.min(cur, p.tajweedUnlockedStage));
    });
  }, [visible]);

  const stageDef = TAJWEED_JOURNEY_STAGES.find((s) => s.stage === selectedStage) ?? TAJWEED_JOURNEY_STAGES[0];
  const exampleAyahs = useMemo(() => stageDef.examples.map((ex) => ({ ex, record: getAyahRangeSync(ex.surah, ex.ayah, ex.ayah)[0] ?? null })), [stageDef]);
  useEffect(() => { stageDef.examples.forEach((ex) => { void prefetchAyahAudioAsync(reciterId, ex.surah, ex.ayah).catch(() => {}); }); }, [stageDef, reciterId]);

  const playExample = (surah: number, ayah: number, rate: 0.75 | 1) => {
    void Haptics.selectionAsync().catch(() => {});
    setActiveTapKey(`${surah}:${ayah}:${rate}`);
    const rec = getAyahRangeSync(surah, ayah, ayah)[0];
    if (!rec) return;
    setListenedMap((m) => ({ ...m, [stageDef.stage]: true }));
    setStatusMsg(rate < 1 ? 'جارٍ التشغيل بسرعة بطيئة للتدريب (0.75×)...' : 'جارٍ التشغيل بالسرعة الطبيعية (1.0×)...');
    playSingleAyah(rec, reciterId, rate, true);
  };

  const handleAnswer = async (idx: number) => {
    setPickedOption(idx);
    if (idx !== stageDef.correctIndex) { setStatusMsg('إجابة غير دقيقة؛ استمع للمثال مجدداً واختر الإجابة الصحيحة.'); return; }
    if (!listenedMap[stageDef.stage]) { setStatusMsg('استمع لمثال صوتي واحد في هذه المحطة أولاً ثم أتمّ الاختبار.'); return; }
    const next = await unlockTajweedStageAsync(stageDef.stage);
    setUnlockedStage(next);
    setStatusMsg(stageDef.feedbackCorrectAr);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { stopAudio(); onClose(); }}>
      <View className="flex-1 bg-black/55 justify-end pt-10">
        <View style={{ backgroundColor: theme.surface, borderTopColor: theme.border }} className="flex-1 rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-5 py-3.5 border-b">
            <Pressable onPress={() => { stopAudio(); onClose(); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><X size={18} color={theme.textPrimary} /></Pressable>
            <View className="items-end">
              <Text style={{ color: theme.textPrimary }} className="text-base font-bold">رحلة القارئ المتقن (٦ محطات)</Text>
              <Text style={{ color: theme.sage }} className="text-[11px] font-bold">المحطة المفتوحة: {unlockedStage} / 6</Text>
            </View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }} showsVerticalScrollIndicator={false}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row-reverse', gap: 8 }}>
              {TAJWEED_JOURNEY_STAGES.map((st) => {
                const locked = st.stage > unlockedStage;
                const active = st.stage === selectedStage;
                return (
                  <Pressable key={st.stage} onPress={() => { if (!locked) { setSelectedStage(st.stage); setPickedOption(null); setStatusMsg(null); } }}
                    style={{ backgroundColor: active ? theme.sage : theme.surfaceElevated, borderColor: active ? theme.sage : theme.border, opacity: locked ? 0.55 : 1 }}
                    className="rounded-2xl border px-3 py-2 flex-row items-center gap-1.5">
                    {locked ? <Lock size={12} color={theme.textMuted} /> : st.stage < unlockedStage ? <CheckCircle2 size={12} color={active ? '#FFF' : theme.sage} /> : <Sparkles size={12} color={active ? '#FFF' : theme.gold} />}
                    <Text style={{ color: active ? '#FFF' : theme.textPrimary }} className="text-xs font-bold">محطة {st.stage}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="rounded-2xl border p-4 gap-1.5">
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">المحطة {stageDef.stage} • {stageDef.subtitleAr}</Text>
              <Text style={{ color: theme.textPrimary }} className="text-base font-bold text-right">{stageDef.titleAr}</Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{stageDef.summaryAr}</Text>
            </View>
            <TajweedMakharijDiagram focus={stageDef.focusMakhraj} maddBeats={stageDef.maddBeats} activePulse={isPlaying && Boolean(listenedMap[stageDef.stage])} />
            {exampleAyahs.map(({ ex, record }) => {
              if (!record) return null;
              const seg: SkiaAyahSegment = { key: `${ex.surah}:${ex.ayah}`, surah: ex.surah, ayah: ex.ayah, text: record.uthmaniText, ayahEndText: `${ex.ayah}` };
              const playingThis = isPlaying && activeAyah?.surah === ex.surah && activeAyah?.ayah === ex.ayah;
              return (
                <View key={seg.key} style={{ backgroundColor: theme.surfaceElevated, borderColor: playingThis ? theme.sage : theme.border }} className="rounded-2xl border p-3.5 gap-2">
                  <View className="flex-row items-center justify-between">
                    <Pressable onPress={() => { stopAudio(); onJumpToAyah(ex.surah, ex.ayah); }} className="flex-row items-center gap-1"><BookOpen size={13} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">المصحف</Text></Pressable>
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{ex.labelAr}</Text>
                  </View>
                  <TajweedSkiaText segments={[seg]} fontSize={22} lineMultiplier={1.85} inkColor={theme.textPrimary} ayahNumberColor={theme.gold} paletteId={tajweedPalette} isNight={theme.isDark} tajweedEnabled showUnderlines={tajweedUnderlines} textAlign="right" fontMgr={skiaFontMgr} />
                  <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">{ex.noteAr}</Text>
                  <View className="flex-row-reverse gap-2">
                    <Pressable onPress={() => playExample(ex.surah, ex.ayah, 0.75)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-xl border py-2 flex-row items-center justify-center gap-1.5"><Volume2 size={14} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-bold">{(isAudioLoading || isPlaying) && activeTapKey === `${ex.surah}:${ex.ayah}:0.75` && activeAyah?.ayah === ex.ayah ? 'يُتلى ببطء...' : 'استماع بطيء (0.75×)'}</Text></Pressable>
                    <Pressable onPress={() => playExample(ex.surah, ex.ayah, 1)} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-xl py-2 flex-row items-center justify-center gap-1.5"><Volume2 size={14} color="#FFF" /><Text className="text-white text-xs font-bold">{(isAudioLoading || isPlaying) && activeTapKey === `${ex.surah}:${ex.ayah}:1` && activeAyah?.ayah === ex.ayah ? 'يُتلى الآن...' : 'استماع طبيعي (1.0×)'}</Text></Pressable>
                  </View>
                </View>
              );
            })}
            <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-4 gap-2">
              <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">اختبار اجتياز المحطة (استمع ثم أجب لفتح التالية):</Text>
              <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">{stageDef.quizQuestionAr}</Text>
              {stageDef.quizOptionsAr.map((opt, idx) => {
                const chosen = pickedOption === idx;
                const right = chosen && idx === stageDef.correctIndex;
                return (
                  <Pressable key={opt} onPress={() => void handleAnswer(idx)} style={{ backgroundColor: right ? theme.sage : theme.surface, borderColor: chosen ? (right ? theme.sage : theme.gold) : theme.border }} className="rounded-xl border px-3 py-2.5">
                    <Text style={{ color: right ? '#FFF' : theme.textPrimary }} className="text-xs font-bold text-right">{opt}</Text>
                  </Pressable>
                );
              })}
              {statusMsg ? <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold text-right mt-1">{statusMsg}</Text> : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
