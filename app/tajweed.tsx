import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ArrowRight, BookOpen, CheckCircle2, Lock, Sparkles, Volume2 } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TajweedMakharijDiagram } from '@/components/quran/TajweedMakharijDiagram';
import { TajweedSkiaText, useQuranSkiaFont, type SkiaAyahSegment } from '@/components/quran/TajweedSkiaText';
import { useNafsiTheme } from '@/constants/theme';
import { TAJWEED_PALETTES_INFO } from '@/data/tajweedGlossary';
import { TAJWEED_JOURNEY_STAGES } from '@/data/tajweedJourneyData';
import { QURAN_RECITERS } from '@/lib/quranAudioTimings';
import { prefetchAyahAudioAsync } from '@/lib/quranAudioCache';
import { getAyahPageNumber, getAyahRangeSync } from '@/lib/quranDb';
import { getWirdPlanStateAsync, unlockTajweedStageAsync } from '@/lib/quranPlannerDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { useQuranStore } from '@/store/useQuranStore';

export default function TajweedJourneyScreen() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const skiaFontMgr = useQuranSkiaFont();
  const reciterId = useQuranStore((s) => s.reciterId);
  const tajweedPalette = useQuranStore((s) => s.tajweedPalette);
  const tajweedEnabled = useQuranStore((s) => s.tajweedEnabled);
  const toggleTajweed = useQuranStore((s) => s.toggleTajweed);
  const tajweedUnderlines = useQuranStore((s) => s.tajweedUnderlines);
  const toggleTajweedUnderlines = useQuranStore((s) => s.toggleTajweedUnderlines);
  const setTajweedPalette = useQuranStore((s) => s.setTajweedPalette);
  const setReciterId = useQuranStore((s) => s.setReciterId);
  const playSingleAyah = useQuranAudioStore((s) => s.playSingleAyah);
  const isPlaying = useQuranAudioStore((s) => s.isPlaying);
  const isAudioLoading = useQuranAudioStore((s) => s.isLoading);
  const activeAyah = useQuranAudioStore((s) => s.activeAyah);
  const gapStyle = useQuranAudioStore((s) => s.gapStyle);
  const setGapStyle = useQuranAudioStore((s) => s.setGapStyle);
  const stopAudio = useQuranAudioStore((s) => s.stopAudio);
  const [defaultRate, setDefaultRate] = useState<0.75 | 1>(1);

  const [unlockedStage, setUnlockedStage] = useState(1);
  const [selectedStage, setSelectedStage] = useState(1);
  const [levelFilter, setLevelFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [quizIdx, setQuizIdx] = useState(0);
  const [listenedMap, setListenedMap] = useState<Record<number, boolean>>({});
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [activeTapKey, setActiveTapKey] = useState<string | null>(null);

  useEffect(() => {
    void getWirdPlanStateAsync().then((p) => {
      setUnlockedStage(p.tajweedUnlockedStage);
      setSelectedStage((cur) => Math.min(cur, p.tajweedUnlockedStage));
    });
    return () => stopAudio();
  }, [stopAudio]);

  const stageDef = TAJWEED_JOURNEY_STAGES.find((s) => s.stage === selectedStage) ?? TAJWEED_JOURNEY_STAGES[0];
  const exampleAyahs = useMemo(() => stageDef.examples.map((ex) => ({ ex, record: getAyahRangeSync(ex.surah, ex.ayah, ex.ayah)[0] ?? null })), [stageDef]);
  useEffect(() => { stageDef.examples.forEach((ex) => { void prefetchAyahAudioAsync(reciterId, ex.surah, ex.ayah).catch(() => {}); }); }, [stageDef, reciterId]);

  const playExample = (surah: number, ayah: number, rate: 0.75 | 1 = defaultRate) => {
    void Haptics.selectionAsync().catch(() => {});
    setActiveTapKey(`${surah}:${ayah}:${rate}`);
    const rec = getAyahRangeSync(surah, ayah, ayah)[0];
    if (!rec) return;
    setListenedMap((m) => ({ ...m, [stageDef.stage]: true }));
    setStatusMsg(rate < 1 ? 'جارٍ التشغيل بسرعة بطيئة للتدريب (0.75×)...' : 'جارٍ التشغيل بالسرعة الطبيعية (1.0×)...');
    playSingleAyah(rec, reciterId, rate, true);
  };

  const activeQuiz = stageDef.quizzes[quizIdx] ?? { questionAr: stageDef.quizQuestionAr, optionsAr: stageDef.quizOptionsAr, correctIndex: stageDef.correctIndex, feedbackCorrectAr: stageDef.feedbackCorrectAr };
  const handleAnswer = async (idx: number) => {
    setPickedOption(idx);
    if (idx !== activeQuiz.correctIndex) { setStatusMsg('إجابة غير دقيقة؛ راجع القاعدة والمثال الصوتي ثم حاول مجدداً.'); return; }
    if (!listenedMap[stageDef.stage]) { setStatusMsg('استمع لمثال صوتي واحد في هذه المحطة أولاً ثم أتمّ الاختبار.'); return; }
    if (quizIdx + 1 < stageDef.quizzes.length) { setQuizIdx((v) => v + 1); setPickedOption(null); setStatusMsg('أحسنت ✓ أجب عن السؤال التالي لإتمام المحطة.'); return; }
    setUnlockedStage(await unlockTajweedStageAsync(stageDef.stage));
    setStatusMsg(activeQuiz.feedbackCorrectAr);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3 border-b">
        <Pressable onPress={() => { stopAudio(); if (router.canGoBack()) router.back(); else router.replace('/'); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center">
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>
        <View className="items-end">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black">رحلة القارئ المتقن (التجويد)</Text>
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">المحطة المفتوحة: {unlockedStage} / {TAJWEED_JOURNEY_STAGES.length}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row-reverse gap-1.5">{([{ id: 'all', t: 'الكل (12)' }, { id: 'beginner', t: 'مبتدئ' }, { id: 'intermediate', t: 'متوسط' }, { id: 'advanced', t: 'متقدم' }] as const).map((lv) => (<Pressable key={lv.id} onPress={() => setLevelFilter(lv.id)} style={{ backgroundColor: levelFilter === lv.id ? theme.gold : theme.surface, borderColor: levelFilter === lv.id ? theme.gold : theme.border }} className="flex-1 rounded-xl border py-1.5 items-center"><Text style={{ color: levelFilter === lv.id ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{lv.t}</Text></Pressable>))}</View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row-reverse', gap: 8 }}>
          {TAJWEED_JOURNEY_STAGES.filter((s) => levelFilter === 'all' || s.level === levelFilter).map((st) => {
            const locked = st.stage > unlockedStage;
            const active = st.stage === selectedStage;
            return (
              <Pressable key={st.stage} onPress={() => { if (!locked) { setSelectedStage(st.stage); setQuizIdx(0); setPickedOption(null); setStatusMsg(null); } }} style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border, opacity: locked ? 0.55 : 1 }} className="rounded-2xl border px-3.5 py-2 flex-row items-center gap-1.5">
                {locked ? <Lock size={12} color={theme.textMuted} /> : st.stage < unlockedStage ? <CheckCircle2 size={12} color={active ? '#FFF' : theme.sage} /> : <Sparkles size={12} color={active ? '#FFF' : theme.gold} />}
                <Text style={{ color: active ? '#FFF' : theme.textPrimary }} className="text-xs font-bold">محطة {st.stage}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border p-4 gap-1.5">
          <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">المحطة {stageDef.stage} • {stageDef.subtitleAr}</Text>
          <Text style={{ color: theme.textPrimary }} className="text-base font-bold text-right">{stageDef.titleAr}</Text>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{stageDef.summaryAr}</Text>
          <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl p-2.5 mt-1 gap-1">{stageDef.keyRulesAr.map((kr, idx) => <Text key={idx} style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-4">• {kr}</Text>)}</View>
          <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl p-2.5 gap-1"><Text style={{ color: theme.sage }} className="text-[10px] font-black text-right">محاكاة وتدريب عملي (دون مايكروفون):</Text>{stageDef.simulationStepsAr.map((sp, idx) => <Text key={idx} style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-4">{idx + 1}. {sp}</Text>)}</View>
        </View>


        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-2.5">
          <Text style={{ color: theme.sage }} className="text-xs font-black text-right">إعدادات الترتيل والتجويد الموحدة</Text>
          <View className="flex-row-reverse items-center justify-between">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تفعيل تلوين أحكام التجويد في المصحف</Text>
            <Switch value={tajweedEnabled} onValueChange={toggleTajweed} trackColor={{ false: theme.border, true: theme.sage }} />
          </View>
          <View className="flex-row-reverse items-center justify-between">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تسطير مواضع التجويد تحت الحروف</Text>
            <Switch value={tajweedUnderlines} onValueChange={toggleTajweedUnderlines} trackColor={{ false: theme.border, true: theme.gold }} />
          </View>
          <View className="flex-row-reverse flex-wrap gap-1.5">
            {TAJWEED_PALETTES_INFO.map((pal) => {
              const act = tajweedPalette === pal.id;
              return (
                <Pressable key={pal.id} onPress={() => setTajweedPalette(pal.id)} style={{ backgroundColor: act ? theme.sage : theme.surfaceElevated, borderColor: act ? theme.sage : theme.border }} className="rounded-xl border px-2.5 py-1.5">
                  <Text style={{ color: act ? '#FFF' : theme.textPrimary }} className="text-[10px] font-bold">{pal.labelAr}</Text>
                </Pressable>
              );
            })}
          </View>
          <View className="flex-row-reverse gap-1.5">
            <Pressable onPress={() => setGapStyle('gapless')} style={{ backgroundColor: gapStyle === 'gapless' ? theme.sage : theme.surfaceElevated, borderColor: gapStyle === 'gapless' ? theme.sage : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
              <Text style={{ color: gapStyle === 'gapless' ? '#FFF' : theme.textPrimary }} className="text-[10px] font-bold">ترتيل متصل بلا توقف</Text>
            </Pressable>
            <Pressable onPress={() => setGapStyle('pause_after_ayah')} style={{ backgroundColor: gapStyle === 'pause_after_ayah' ? theme.gold : theme.surfaceElevated, borderColor: gapStyle === 'pause_after_ayah' ? theme.gold : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
              <Text style={{ color: gapStyle === 'pause_after_ayah' ? '#FFF' : theme.textPrimary }} className="text-[10px] font-bold">وقفة للترديد بعد كل آية</Text>
            </Pressable>
          </View>
          <View className="flex-row-reverse items-center justify-between gap-2">
            <View className="flex-row-reverse gap-1.5">
              {([0.75, 1] as const).map((spd) => (
                <Pressable key={spd} onPress={() => setDefaultRate(spd)} style={{ backgroundColor: defaultRate === spd ? theme.sage : theme.surfaceElevated, borderColor: defaultRate === spd ? theme.sage : theme.border }} className="rounded-xl border px-3 py-1">
                  <Text style={{ color: defaultRate === spd ? '#FFF' : theme.textPrimary }} className="text-[10px] font-bold">{spd === 0.75 ? 'تعليمي بطيء 0.75×' : 'طبيعي 1.0×'}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">السرعة الافتراضية للتدريب:</Text>
          </View>
          <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right">قارئ الترتيل والتعليم:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row-reverse', gap: 6 }}>
            {QURAN_RECITERS.map((r) => {
              const act = reciterId === r.id;
              return (
                <Pressable key={r.id} onPress={() => setReciterId(r.id)} style={{ backgroundColor: act ? theme.gold : theme.surfaceElevated, borderColor: act ? theme.gold : theme.border }} className="rounded-xl border px-2.5 py-1.5">
                  <Text style={{ color: act ? theme.onGold : theme.textPrimary }} className="text-[10px] font-bold">{r.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <TajweedMakharijDiagram focus={stageDef.focusMakhraj} maddBeats={stageDef.maddBeats} activePulse={isPlaying && Boolean(listenedMap[stageDef.stage])} />

        {exampleAyahs.map(({ ex, record }) => {
          if (!record) return null;
          const seg: SkiaAyahSegment = { key: `${ex.surah}:${ex.ayah}`, surah: ex.surah, ayah: ex.ayah, text: record.uthmaniText, ayahEndText: `${ex.ayah}` };
          const playingThis = isPlaying && activeAyah?.surah === ex.surah && activeAyah?.ayah === ex.ayah;
          return (
            <View key={seg.key} style={{ backgroundColor: theme.surface, borderColor: playingThis ? theme.sage : theme.border }} className="rounded-2xl border p-3.5 gap-2">
              <View className="flex-row items-center justify-between">
                <Pressable onPress={() => { stopAudio(); router.push({ pathname: '/quran', params: { page: String(getAyahPageNumber(ex.surah, ex.ayah)), surah: String(ex.surah), ayah: String(ex.ayah) } }); }} className="flex-row items-center gap-1"><BookOpen size={13} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">فتح في المصحف</Text></Pressable>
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
          <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">اختبار اجتياز المحطة:</Text>
          <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">({quizIdx + 1}/{stageDef.quizzes.length}) {activeQuiz.questionAr}</Text>
          {activeQuiz.optionsAr.map((opt, idx) => {
            const chosen = pickedOption === idx;
            const right = chosen && idx === activeQuiz.correctIndex;
            return <Pressable key={opt} onPress={() => void handleAnswer(idx)} style={{ backgroundColor: right ? theme.sage : theme.surface, borderColor: chosen ? (right ? theme.sage : theme.gold) : theme.border }} className="rounded-xl border px-3 py-2.5"><Text style={{ color: right ? '#FFF' : theme.textPrimary }} className="text-xs font-bold text-right">{opt}</Text></Pressable>;
          })}
          {statusMsg ? <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold text-right mt-1">{statusMsg}</Text> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
