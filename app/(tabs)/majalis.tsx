import { useLocalSearchParams, useRouter } from 'expo-router';
import { BookOpen, CheckCircle2, Clock, Compass, HelpCircle, RotateCcw, ShieldCheck, Sparkles, XCircle } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QaLibraryBrowserView, QaProgressDashboardView } from '@/components/majalis/QaProgressAndLibraryView';
import { QASceneIllustration } from '@/components/qa/QASceneIllustration';
import { useNafsiTheme } from '@/constants/theme';
import { MAJALIS_QUESTIONS_BANK, QA_CATEGORIES, type MajalisQuestionItem, type QaCategoryId } from '@/data/majalisQuestionBank';
import { fetchDynamicQuestionsAsync } from '@/lib/qaOnlineGenerator';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';

function shuffleOpts(q: MajalisQuestionItem, seed: number): MajalisQuestionItem {
  const idxs = q.options.map((_, i) => i);
  for (let i = idxs.length - 1; i > 0; i--) { const j = (seed + i * 7 + q.id.length) % (i + 1); const t = idxs[i]; idxs[i] = idxs[j]; idxs[j] = t; }
  return { ...q, options: idxs.map((i) => q.options[i]), correctIndex: idxs.indexOf(q.correctIndex) };
}

export default function QaTabScreen() {
  const theme = useNafsiTheme(); const router = useRouter(); const params = useLocalSearchParams<{ questionId?: string }>(); const handledQRef = useRef<string | null>(null);
  const loadingRoundRef = useRef(false);
  const totalRounds = useMajalisStatsStore((s) => s.totalRounds);
  const totalQuestions = useMajalisStatsStore((s) => s.totalQuestions);
  const totalCorrect = useMajalisStatsStore((s) => s.totalCorrect);
  const recordRoundResult = useMajalisStatsStore((s) => s.recordRoundResult);
  const [tab, setTab] = useState<'play' | 'progress' | 'library'>('play');
  const [screen, setScreen] = useState<'menu' | 'quiz' | 'result'>('menu');
  const [category, setCategory] = useState<QaCategoryId>('all');
  const [qLimit, setQLimit] = useState<8 | 12 | 20>(12);
  const [timerSec, setTimerSec] = useState<0 | 12 | 20>(12);
  const [onlineEnabled, setOnlineEnabled] = useState(true);
  const [loadingOnline, setLoadingOnline] = useState(false);
  const [roundNonce, setRoundNonce] = useState(0);
  const [roundQuestions, setRoundQuestions] = useState<MajalisQuestionItem[]>([]);
  const [qIdx, setQIdx] = useState(0); const [picked, setPicked] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(12); const [correctCount, setCorrectCount] = useState(0);
  const [curStreak, setCurStreak] = useState(0); const [bestStreakInRound, setBestStreakInRound] = useState(0);
  useEffect(() => { if (!params.questionId || handledQRef.current === params.questionId) return; const found = MAJALIS_QUESTIONS_BANK.find((q) => q.id === params.questionId); if (found) { handledQRef.current = params.questionId; const rest = MAJALIS_QUESTIONS_BANK.filter((q) => q.id !== found.id).slice(0, 7); setTab('play'); setRoundQuestions([found, ...rest]); setQIdx(0); setPicked(null); setTimeLeft(timerSec || 20); setCorrectCount(0); setCurStreak(0); setBestStreakInRound(0); setScreen('quiz'); } }, [params.questionId]);
  const curQ = roundQuestions[qIdx];
  const pct = totalQuestions > 0 ? ((totalCorrect / totalQuestions) * 100).toFixed(0) : '0';
  useEffect(() => { if (tab !== 'play' || screen !== 'quiz' || timerSec === 0 || !curQ || picked !== null) return; if (timeLeft <= 0) { setPicked(-1); setCurStreak(0); return; } const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000); return () => clearTimeout(t); }, [tab, screen, timerSec, curQ, picked, timeLeft]);
  const startRound = async (cat: QaCategoryId) => {
    if (loadingRoundRef.current || loadingOnline) return;
    loadingRoundRef.current = true;
    const nextNonce = roundNonce + 1; setCategory(cat); setRoundNonce(nextNonce); setLoadingOnline(true);
    try {
      const pool = cat === 'all' ? MAJALIS_QUESTIONS_BANK : MAJALIS_QUESTIONS_BANK.filter((q) => q.category === cat);
      const off = pool.length > 0 ? (nextNonce * 3) % pool.length : 0;
      const base = Array.from({ length: Math.min(qLimit, pool.length) }, (_, i) => shuffleOpts(pool[(off + i) % pool.length], nextNonce + i));
      const dyn = await fetchDynamicQuestionsAsync(nextNonce, onlineEnabled, cat);
      const merged = dyn.items.length > 0 ? [...dyn.items, ...base].slice(0, qLimit) : base;
      setRoundQuestions(merged); setQIdx(0); setPicked(null); setTimeLeft(timerSec || 20); setCorrectCount(0); setCurStreak(0); setBestStreakInRound(0); setScreen('quiz');
    } finally { loadingRoundRef.current = false; setLoadingOnline(false); }
  };
  const chooseOption = (idx: number) => {
    if (picked !== null || !curQ) return;
    setPicked(idx);
    if (idx === curQ.correctIndex) {
      const nextStreak = curStreak + 1;
      setCurStreak(nextStreak);
      setBestStreakInRound((prev) => Math.max(prev, nextStreak));
      setCorrectCount((c) => c + 1);
    } else {
      setCurStreak(0);
    }
  };
  const nextQuestion = () => {
    if (qIdx + 1 >= roundQuestions.length) {
      const questionIds = roundQuestions.map((q) => q.id);
      const categories = roundQuestions.map((q) => q.category);
      recordRoundResult(roundQuestions.length, correctCount, bestStreakInRound, questionIds, categories);
      setScreen('result');
      return;
    }
    setQIdx((v) => v + 1); setPicked(null); setTimeLeft(timerSec || 20);
  };
  const renderCatCard = (c: (typeof QA_CATEGORIES)[number], highlight: boolean) => (
    <Pressable key={c.id} disabled={loadingOnline} onPress={() => { void startRound(c.id); }} style={{ backgroundColor: theme.surface, borderColor: highlight ? theme.gold : theme.border, opacity: loadingOnline ? 0.65 : 1 }} className="rounded-3xl border p-4 flex-row-reverse items-center justify-between gap-3 active:opacity-85">
      <View className="flex-1 items-end gap-0.5"><Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{c.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-4">{c.subtitleAr}</Text></View>
      <View style={{ backgroundColor: highlight ? theme.goldSoftBg : theme.sageSoftBg }} className="rounded-2xl px-3 py-2 flex-row items-center gap-1"><Sparkles size={13} color={highlight ? theme.gold : theme.sage} /><Text style={{ color: highlight ? theme.gold : theme.sage }} className="text-xs font-black">ابدأ</Text></View>
    </Pressable>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      {screen === 'menu' ? (<View className="px-4 pt-3 pb-2 gap-3"><View className="flex-row-reverse items-center justify-between"><View className="items-end flex-1"><Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">سؤال وجواب</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right">مدارسة القرآن الكريم والعقيدة والفقه والأثر</Text></View><View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="w-11 h-11 rounded-2xl border items-center justify-center"><HelpCircle size={22} color={theme.gold} /></View></View><View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-row-reverse rounded-2xl border p-1 gap-1">{([{ id: 'play', t: 'المسابقة العلمية' }, { id: 'progress', t: 'الأوسمة والإنجاز' }, { id: 'library', t: 'المكتبة السعودية' }] as const).map((x) => (<Pressable key={x.id} onPress={() => setTab(x.id)} style={{ backgroundColor: tab === x.id ? theme.sage : 'transparent' }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: tab === x.id ? theme.onSage : theme.textSecondary }} className="text-xs font-black">{x.t}</Text></Pressable>))}</View></View>) : null}
      {screen === 'menu' && tab === 'progress' ? <QaProgressDashboardView /> : screen === 'menu' && tab === 'library' ? <QaLibraryBrowserView /> : screen === 'menu' ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 34, gap: 11 }} showsVerticalScrollIndicator={false}>
          <Pressable disabled={loadingOnline} onPress={() => { void startRound('all'); }} style={{ backgroundColor: theme.sage, opacity: loadingOnline ? 0.75 : 1 }} className="rounded-3xl p-4 flex-row-reverse items-center justify-between gap-3"><View className="flex-1 items-end gap-0.5"><Text style={{ color: theme.onSage }} className="text-base font-black text-right">ابدأ تحدياً سريعاً الآن</Text><Text style={{ color: theme.onSage, opacity: 0.85 }} className="text-[11px] text-right">جولة متكاملة في القرآن والسنة والعقيدة والفقه ({totalRounds} جولة • %{pct} إتقان)</Text></View><View style={{ backgroundColor: 'rgba(255,255,255,0.18)' }} className="rounded-2xl px-3.5 py-2 flex-row items-center gap-1">{loadingOnline ? <ActivityIndicator size="small" color={theme.onSage} /> : <Sparkles size={14} color={theme.onSage} />}<Text style={{ color: theme.onSage }} className="text-xs font-black">انطلق</Text></View></Pressable>
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-2.5">
            <View className="flex-row-reverse items-center justify-between"><View className="flex-row-reverse items-center gap-1.5"><Clock size={14} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">المؤقت:</Text></View><View className="flex-row-reverse gap-1.5">{([{ v: 12, l: '١٢ث' }, { v: 20, l: '٢٠ث' }, { v: 0, l: 'بلا مؤقت' }] as const).map((tm) => (<Pressable key={tm.v} onPress={() => setTimerSec(tm.v)} style={{ backgroundColor: timerSec === tm.v ? theme.gold : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1"><Text style={{ color: timerSec === tm.v ? theme.onGold : theme.textPrimary }} className="text-[11px] font-black">{tm.l}</Text></Pressable>))}</View></View>
            <View style={{ borderTopColor: theme.border }} className="flex-row-reverse items-center justify-between pt-2 border-t"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">عدد الأسئلة:</Text><View className="flex-row-reverse gap-1.5">{([8, 12, 20] as const).map((n) => (<Pressable key={n} onPress={() => setQLimit(n)} style={{ backgroundColor: qLimit === n ? theme.sage : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1"><Text style={{ color: qLimit === n ? theme.onSage : theme.textPrimary }} className="text-[11px] font-black">{n}</Text></Pressable>))}</View></View>
            <View style={{ borderTopColor: theme.border }} className="flex-row-reverse items-center justify-between pt-2 border-t gap-2"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold flex-1 text-right">تضمين أسئلة إضافية متجددة عبر الإنترنت</Text><Switch value={onlineEnabled} onValueChange={setOnlineEnabled} trackColor={{ false: theme.border, true: theme.sage }} /></View>
          </View>
          <Text style={{ color: theme.gold }} className="text-xs font-black text-right pt-1">١. مسارات العقيدة والتوحيد والهدي النبوي</Text>
          {QA_CATEGORIES.filter((c) => c.id === 'aqeedah_fiqh' || c.id === 'debates_hikmah' || c.id === 'prophets_wits').map((c) => renderCatCard(c, c.id === 'aqeedah_fiqh'))}
          <Text style={{ color: theme.sage }} className="text-xs font-black text-right pt-1">٢. القرآن والتجويد والفقه والحديث</Text>
          {QA_CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'aqeedah_fiqh' && c.id !== 'debates_hikmah' && c.id !== 'prophets_wits').map((c) => renderCatCard(c, false))}
        </ScrollView>
      ) : screen === 'quiz' && curQ ? (
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
          <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-black">{curQ.levelLabelAr} • {qIdx + 1} / {roundQuestions.length}</Text><Pressable onPress={() => setScreen('menu')} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">إنهاء</Text></Pressable></View>
          <View style={{ backgroundColor: theme.surfaceElevated }} className="w-full h-2 rounded-full overflow-hidden"><View style={{ width: `${((qIdx + (picked !== null ? 1 : 0)) / Math.max(1, roundQuestions.length)) * 100}%`, backgroundColor: theme.sage }} className="h-full rounded-full" /></View>
          <QASceneIllustration type={curQ.sceneType ?? (curQ.category === 'tajweed_waqf' ? 'scroll' : curQ.category === 'fiqh_seerah' ? 'crescent' : 'mihrab')} caption={curQ.levelLabelAr} />
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-5 items-center gap-3">{timerSec > 0 ? <View style={{ borderColor: timeLeft <= 3 ? theme.coral : theme.gold }} className="w-12 h-12 rounded-full border-4 items-center justify-center"><Text style={{ color: theme.textPrimary }} className="text-base font-black">{timeLeft}</Text></View> : null}<Text style={{ color: theme.textPrimary }} className="text-lg font-black text-center leading-7">{curQ.promptAr}</Text>{curQ.visualRiddle ? <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-row-reverse flex-wrap justify-center gap-1.5 rounded-2xl border px-3 py-2">{curQ.visualRiddle.equationStepsAr.map((st, i) => <Text key={i} style={{ color: theme.textPrimary }} className="text-xs font-black">{st}</Text>)}</View> : null}{curQ.symbolsAr ? <View className="flex-row-reverse flex-wrap justify-center gap-1.5">{curQ.symbolsAr.map((sym) => <View key={sym} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">{sym}</Text></View>)}</View> : null}</View>
          <View className="gap-2.5">{curQ.options.map((opt, idx) => { const isCorr = idx === curQ.correctIndex; const isPick = idx === picked; return (<Pressable key={`${curQ.id}-${idx}`} onPress={() => chooseOption(idx)} style={{ backgroundColor: picked === null ? theme.surface : isCorr ? theme.sageSoftBg : isPick ? theme.coralSoftBg : theme.surface, borderColor: picked === null ? theme.border : isCorr ? theme.sage : isPick ? theme.coral : theme.border }} className="rounded-2xl border-2 py-3.5 px-4 flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textPrimary }} className="flex-1 text-sm font-black text-right">{opt}</Text>{picked !== null && isCorr ? <CheckCircle2 size={18} color={theme.sage} /> : picked !== null && isPick ? <XCircle size={18} color={theme.coral} /> : null}</Pressable>); })}</View>
          {picked !== null ? (<View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.sage }} className="rounded-2xl border p-4 gap-2.5"><View className="flex-row-reverse items-center justify-between"><View className="flex-row-reverse items-center gap-1.5"><ShieldCheck size={15} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">التأصيل السعودي والدليل:</Text></View><Pressable onPress={() => router.push({ pathname: '/verify', params: { q: curQ.promptAr.slice(0, 40) } } as never)} className="flex-row-reverse items-center gap-1"><Compass size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">المكتبات السعودية</Text></Pressable></View><Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{curQ.referenceAr}</Text><Pressable onPress={nextQuestion} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 items-center"><Text style={{ color: theme.onSage }} className="text-xs font-black">{qIdx + 1 >= roundQuestions.length ? 'عرض النتيجة والأوسمة' : 'السؤال التالي'}</Text></Pressable></View>) : null}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 18, gap: 12, flexGrow: 1, justifyContent: 'center' }} showsVerticalScrollIndicator={false}><View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 items-center gap-3"><BookOpen size={36} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xl font-black">اكتملت الجولة بحمد الله</Text><Text style={{ color: theme.sage }} className="text-2xl font-black">{correctCount} / {roundQuestions.length} إجابات صحيحة</Text><View className="flex-row-reverse gap-2 w-full pt-2"><Pressable disabled={loadingOnline} onPress={() => { void startRound(category); }} style={{ backgroundColor: theme.sage, opacity: loadingOnline ? 0.65 : 1 }} className="flex-1 rounded-2xl py-3 flex-row items-center justify-center gap-1.5">{loadingOnline ? <ActivityIndicator size="small" color={theme.onSage} /> : <RotateCcw size={14} color={theme.onSage} />}<Text style={{ color: theme.onSage }} className="text-xs font-black">جولة جديدة</Text></Pressable><Pressable onPress={() => { setScreen('menu'); setTab('progress'); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-2xl border py-3 items-center"><Text style={{ color: theme.gold }} className="text-xs font-black">الأوسمة والإنجاز</Text></Pressable></View></View></ScrollView>
      )}
    </SafeAreaView>
  );
}