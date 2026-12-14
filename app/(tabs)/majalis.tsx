import * as Haptics from 'expo-haptics';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Compass, HelpCircle, RotateCcw, ShieldCheck, Sparkles, XCircle } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QASceneIllustration } from '@/components/qa/QASceneIllustration';
import { buildSmartRound, getCategoryCount, type ShuffledQuestion } from '@/components/qa/qaHelpers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Trophy, Award } from 'lucide-react-native';
import { useNafsiTheme } from '@/constants/theme';
import { fetchSaudiLiveGuidanceTipAsync, pickWeakestSaudiCategory, QA_BADGES_DEF } from '@/lib/saudiQaFeed';
import { MAJALIS_QUESTIONS_BANK, QA_CATEGORIES, type QaCategoryId } from '@/data/majalisQuestionBank';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';

export default function QaTabScreen() {
  const theme = useNafsiTheme();
  const totalRounds = useMajalisStatsStore((s) => s.totalRounds);
  const totalQuestions = useMajalisStatsStore((s) => s.totalQuestions);
  const totalCorrect = useMajalisStatsStore((s) => s.totalCorrect);
  const bestStreak = useMajalisStatsStore((s) => s.bestStreak ?? 0);
  const { questionId } = useLocalSearchParams<{ questionId?: string }>();
  const router = useRouter();
  const seenIds = useMajalisStatsStore((s) => s.seenIds);
  const unlockedBadges = useMajalisStatsStore((s) => s.unlockedBadges ?? []);
  const categoryStats = useMajalisStatsStore((s) => s.categoryStats ?? {});
  const todayQaCount = useMajalisStatsStore((s) => s.todayQuestionsCount ?? 0);
  const [liveTip, setLiveTip] = useState<{ text: string; source: string } | null>(null);
  const [showChallenges, setShowChallenges] = useState(false);
  const recordRoundResult = useMajalisStatsStore((s) => s.recordRoundResult);
  const resetSeen = useMajalisStatsStore((s) => s.resetSeen);
  const [screen, setScreen] = useState<'menu' | 'quiz' | 'result'>('menu');
  const [category, setCategory] = useState<QaCategoryId>('all');
  const [qCount, setQCount] = useState<5 | 10 | 15>(10);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [roundNonce, setRoundNonce] = useState(0);
  const [roundQuestions, setRoundQuestions] = useState<ShuffledQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundBestStreak, setRoundBestStreak] = useState(0);
  const cur = roundQuestions[qIdx];
  const pct = totalQuestions > 0 ? ((totalCorrect / totalQuestions) * 100).toFixed(1) : '0.0';
  useEffect(() => {
    if (screen !== 'quiz' || !timerEnabled || !cur || picked !== null) return;
    if (timeLeft <= 0) { setPicked(-1); setStreak(0); return; }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [screen, timerEnabled, cur, picked, timeLeft]);
  const weakest = React.useMemo(() => pickWeakestSaudiCategory(categoryStats), [categoryStats]);
  useEffect(() => {
    if (!questionId) return;
    const found = MAJALIS_QUESTIONS_BANK.find((q) => q.id === questionId);
    if (found) {
      const list = buildSmartRound(found.category, 5, roundNonce + 1, seenIds ?? []);
      const rest = list.filter((x) => x.item.id !== found.id).slice(0, 4);
      setRoundQuestions([{ item: found, options: found.options, correctIndex: found.correctIndex }, ...rest]);
      setCategory(found.category); setQIdx(0); setPicked(null); setTimeLeft(15); setCorrectCount(0); setStreak(0); setRoundBestStreak(0); setScreen('quiz');
    }
  }, [questionId]);
  const startRound = (cat: QaCategoryId) => {
    const nextNonce = roundNonce + 1;
    setCategory(cat); setRoundNonce(nextNonce);
    setRoundQuestions(buildSmartRound(cat, qCount, nextNonce, seenIds ?? []));
    setQIdx(0); setPicked(null); setTimeLeft(15); setCorrectCount(0); setStreak(0); setRoundBestStreak(0); setScreen('quiz');
  };
  const chooseOption = (idx: number) => {
    if (picked !== null || !cur) return;
    setPicked(idx);
    const ok = idx === cur.correctIndex;
    if (Platform.OS !== 'web') void Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
    if (ok) { setCorrectCount((c) => c + 1); const ns = streak + 1; setStreak(ns); if (ns > roundBestStreak) setRoundBestStreak(ns); } else setStreak(0);
  };
  const nextQuestion = () => {
    if (qIdx + 1 >= roundQuestions.length) { recordRoundResult(roundQuestions.length, correctCount, roundBestStreak, roundQuestions.map((x) => x.item.id), roundQuestions.map((x) => x.item.category)); setScreen('result'); return; }
    setQIdx((v) => v + 1); setPicked(null); setTimeLeft(15);
  };
  const shareChallenge = () => {
    if (!cur) return;
    void Share.share({ message: `تحدّي أفق التزكية — ${cur.item.levelLabelAr}:\n${cur.item.promptAr}\n\nالتأصيل: ${cur.item.referenceAr}` }).catch(() => {});
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      {screen === 'menu' ? (
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36, gap: 14 }} showsVerticalScrollIndicator={false}>
          <View className="flex-row-reverse items-center justify-between gap-2">
            <View className="items-end flex-1"><Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">سؤال وجواب</Text><Text style={{ color: theme.textMuted }} className="text-xs text-right">مكتبة {MAJALIS_QUESTIONS_BANK.length} سؤالاً ذكياً • مراجع سعودية 100%</Text></View>
            <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="w-11 h-11 rounded-2xl border items-center justify-center"><HelpCircle size={22} color={theme.gold} /></View>
          </View>
          <QASceneIllustration type="shield" caption="مناظرات محنّكة، فطنة الأنبياء، ومعادلات رمزية أوفلاين" />
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-3">
            <View className="flex-row-reverse justify-around">
              <View className="items-center"><Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">الجولات</Text><Text style={{ color: theme.textPrimary }} className="text-xl font-black">{totalRounds}</Text></View>
              <View style={{ backgroundColor: theme.border }} className="w-px" />
              <View className="items-center"><Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">الإتقان</Text><Text style={{ color: theme.sage }} className="text-xl font-black">%{pct}</Text></View>
              <View style={{ backgroundColor: theme.border }} className="w-px" />
              <View className="items-center"><Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">أعلى سلسلة</Text><Text style={{ color: theme.gold }} className="text-xl font-black">{bestStreak}</Text></View>
            </View>
            <View style={{ borderTopColor: theme.border }} className="flex-row-reverse items-center justify-between pt-2.5 border-t">
              <View className="flex-row-reverse items-center gap-1.5"><Clock size={14} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">مؤقت التحدي (15 ثانية)</Text></View>
              <Switch value={timerEnabled} onValueChange={setTimerEnabled} trackColor={{ false: theme.border, true: theme.sage }} />
            </View>
            <View style={{ borderTopColor: theme.border }} className="flex-row-reverse items-center justify-between pt-2.5 border-t gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">عدد أسئلة الجولة:</Text>
              <View className="flex-row-reverse gap-1.5">{([5, 10, 15] as const).map((n) => <Pressable key={n} onPress={() => setQCount(n)} style={{ backgroundColor: qCount === n ? theme.sage : theme.surfaceElevated, borderColor: qCount === n ? theme.sage : theme.border }} className="rounded-xl border px-3 py-1"><Text style={{ color: qCount === n ? '#FFF' : theme.textPrimary }} className="text-xs font-black">{n}</Text></Pressable>)}</View>
            </View>
            {(seenIds?.length ?? 0) > 0 ? <Pressable onPress={resetSeen} className="self-end"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">تصفير سجل الأسئلة ({seenIds.length})</Text></Pressable> : null}
          </View>
          <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2.5">
            <View className="flex-row-reverse items-center justify-between">
              <View className="flex-row-reverse items-center gap-1.5"><Trophy size={16} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">التحديات والأوسمة ({unlockedBadges.length}/{QA_BADGES_DEF.length})</Text></View>
              <Pressable onPress={() => setShowChallenges((v) => !v)}><Text style={{ color: theme.gold }} className="text-xs font-bold">{showChallenges ? 'إخفاء ▴' : 'عرض التفاصيل ▾'}</Text></Pressable>
            </View>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">تحدي اليوم: {Math.min(todayQaCount, 10)} / 10 أسئلة • التغذية الذكية تقترح: {weakest.labelAr}</Text>
            <View className="flex-row-reverse gap-2">
              <Pressable onPress={() => startRound(weakest.cat)} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-2xl py-2 items-center"><Text className="text-white text-[11px] font-black">تحدي التغذية الذكية ({weakest.labelAr})</Text></Pressable>
              <Pressable onPress={() => { void fetchSaudiLiveGuidanceTipAsync(weakest.labelAr).then(setLiveTip); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border px-3 py-2 items-center"><Text style={{ color: theme.gold }} className="text-[11px] font-black">تحديث من الدرر</Text></Pressable>
            </View>
            {liveTip ? <Text style={{ color: theme.sage }} className="text-[11px] text-right leading-5">{liveTip.source}: {liveTip.text}</Text> : null}
            {showChallenges ? (
              <View className="flex-row-reverse flex-wrap gap-2 pt-1">
                {QA_BADGES_DEF.map((b) => {
                  const has = unlockedBadges.includes(b.id);
                  return (
                    <View key={b.id} style={{ backgroundColor: has ? theme.goldSoftBg : theme.surfaceElevated, borderColor: has ? theme.gold : theme.border, width: '48.5%' }} className="rounded-2xl border p-2.5 gap-0.5">
                      <View className="flex-row-reverse items-center gap-1"><Award size={12} color={has ? theme.gold : theme.textMuted} /><Text style={{ color: has ? theme.gold : theme.textPrimary }} className="text-[11px] font-black">{b.titleAr} {has ? '✓' : ''}</Text></View>
                      <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{b.descAr}</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
          <View className="gap-2.5">
            {QA_CATEGORIES.map((c) => {
              const isMain = c.id === 'all' || c.id === 'debates_hikmah' || c.id === 'prophets_wits' || c.id === 'visual_riddles';
              return (<Pressable key={c.id} onPress={() => startRound(c.id)} style={{ backgroundColor: theme.surface, borderColor: c.id === 'all' ? theme.gold : isMain ? theme.sage : theme.border }} className="rounded-3xl border p-4 flex-row-reverse items-center justify-between gap-3 active:opacity-85"><View className="flex-1 items-end gap-0.5"><View className="flex-row-reverse items-center gap-2"><Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{c.titleAr}</Text><View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-full px-2 py-0.5"><Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">{getCategoryCount(c.id)}</Text></View></View><Text style={{ color: theme.textMuted }} className="text-[11px] text-right">{c.subtitleAr}</Text></View><View style={{ backgroundColor: c.id === 'all' ? theme.goldSoftBg : theme.sageSoftBg }} className="rounded-2xl px-3 py-2 flex-row items-center gap-1"><Sparkles size={14} color={c.id === 'all' ? theme.gold : theme.sage} /><Text style={{ color: c.id === 'all' ? theme.gold : theme.sage }} className="text-xs font-black">ابْدَأْ</Text></View></Pressable>);
            })}
          </View>
        </ScrollView>
      ) : screen === 'quiz' && cur ? (
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
          <View className="flex-row-reverse items-center justify-between">
            <View className="flex-row-reverse items-center gap-2"><Text style={{ color: theme.gold }} className="text-xs font-black">{cur.item.levelLabelAr} • {qIdx + 1} / {roundQuestions.length}</Text><View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-2 py-0.5"><Text style={{ color: theme.sage }} className="text-[10px] font-black">✓ {correctCount}{streak >= 2 ? ` • 🔥 ${streak}` : ''}</Text></View></View>
            <Pressable onPress={() => setScreen('menu')} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-3 py-1.5 flex-row items-center gap-1"><ArrowRight size={13} color={theme.textPrimary} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">الأقسام</Text></Pressable>
          </View>
          <View style={{ backgroundColor: theme.surfaceElevated }} className="w-full h-2 rounded-full overflow-hidden"><View style={{ width: `${((qIdx + (picked !== null ? 1 : 0)) / Math.max(1, roundQuestions.length)) * 100}%`, backgroundColor: theme.sage }} className="h-full rounded-full" /></View>
          <QASceneIllustration type={cur.item.sceneType ?? (cur.item.category === 'tajweed_waqf' ? 'scroll' : cur.item.category === 'fiqh_seerah' ? 'crescent' : 'mihrab')} caption={cur.item.levelLabelAr} />
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-5 items-center gap-3">
            {timerEnabled ? <View style={{ borderColor: timeLeft <= 4 ? theme.coral : theme.gold }} className="w-12 h-12 rounded-full border-4 items-center justify-center"><Text style={{ color: timeLeft <= 4 ? theme.coral : theme.textPrimary }} className="text-base font-black">{timeLeft}</Text></View> : null}
            <Text style={{ color: theme.textPrimary }} className="text-base font-black text-center leading-7">{cur.item.promptAr}</Text>
            {cur.item.visualRiddle ? <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-row-reverse flex-wrap justify-center gap-1.5 rounded-2xl border px-3 py-2">{cur.item.visualRiddle.equationStepsAr.map((st, i) => <View key={i} style={{ backgroundColor: st === '=' || st === '؟' ? theme.gold : theme.surface }} className="rounded-xl px-2 py-1"><Text style={{ color: st === '=' || st === '؟' ? '#101413' : theme.textPrimary }} className="text-xs font-black">{st}</Text></View>)}</View> : null}
            {cur.item.symbolsAr ? <View className="flex-row-reverse flex-wrap justify-center gap-1.5">{cur.item.symbolsAr.map((sym) => <View key={sym} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">{sym}</Text></View>)}</View> : null}
          </View>
          <View className="gap-2.5">
            {cur.options.map((opt, idx) => { const isCorr = idx === cur.correctIndex; const isPick = idx === picked; const bg = picked === null ? theme.surface : isCorr ? theme.sageSoftBg : isPick ? theme.coralSoftBg : theme.surface; const brd = picked === null ? theme.border : isCorr ? theme.sage : isPick ? theme.coral : theme.border; return <Pressable key={opt} onPress={() => chooseOption(idx)} style={{ backgroundColor: bg, borderColor: brd }} className="rounded-2xl border-2 py-3.5 px-4 flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textPrimary }} className="flex-1 text-sm font-black text-right leading-6">{opt}</Text>{picked !== null && isCorr ? <CheckCircle2 size={18} color={theme.sage} /> : picked !== null && isPick ? <XCircle size={18} color={theme.coral} /> : null}</Pressable>; })}
          </View>
          {picked !== null ? (
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.sage }} className="rounded-2xl border p-4 gap-2.5">
              <View className="flex-row-reverse items-center justify-between"><View className="flex-row-reverse items-center gap-1.5"><ShieldCheck size={15} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">التأصيل من المراجع السعودية:</Text></View><Pressable onPress={shareChallenge} className="flex-row items-center gap-1"><Compass size={13} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">مشاركة</Text></Pressable></View>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{cur.item.referenceAr}</Text>
              <Pressable onPress={nextQuestion} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 items-center"><Text className="text-white text-xs font-black">{qIdx + 1 >= roundQuestions.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}</Text></Pressable>
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 18, gap: 12, flexGrow: 1, justifyContent: 'center' }} showsVerticalScrollIndicator={false}>
          <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 items-center gap-3">
            <BookOpen size={36} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-xl font-black">اكتملت الجولة بحمد الله</Text>
            <Text style={{ color: theme.sage }} className="text-2xl font-black">{correctCount} / {roundQuestions.length} إجابات صحيحة</Text>
            {roundBestStreak >= 2 ? <Text style={{ color: theme.gold }} className="text-xs font-bold">أعلى سلسلة إجابات متتالية في الجولة: {roundBestStreak}</Text> : null}
            <View className="w-full gap-2 mt-1">{roundQuestions.map((q) => <View key={q.item.id} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 gap-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{q.item.promptAr}</Text><Text style={{ color: theme.sage }} className="text-[11px] text-right">{q.item.referenceAr}</Text></View>)}</View>
            <View className="flex-row-reverse gap-2 w-full pt-2"><Pressable onPress={() => startRound(category)} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-2xl py-3 flex-row items-center justify-center gap-1.5"><RotateCcw size={14} color="#FFF" /><Text className="text-white text-xs font-black">جولة بأسئلة متجددة</Text></Pressable><Pressable onPress={() => setScreen('menu')} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-1 rounded-2xl border py-3 items-center"><Text style={{ color: theme.textPrimary }} className="text-xs font-black">الأقسام</Text></Pressable></View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

