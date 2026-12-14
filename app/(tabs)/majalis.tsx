import { useRouter } from 'expo-router';
import { BookOpen, CheckCircle2, Clock, Compass, HelpCircle, RotateCcw, ShieldCheck, Sparkles, XCircle } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QaLibraryBrowserView, QaProgressDashboardView } from '@/components/majalis/QaProgressAndLibraryView';
import { QASceneIllustration } from '@/components/qa/QASceneIllustration';
import { useNafsiTheme } from '@/constants/theme';
import { MAJALIS_QUESTIONS_BANK, QA_CATEGORIES, type MajalisQuestionItem, type QaCategoryId } from '@/data/majalisQuestionBank';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';

export default function QaTabScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const totalRounds = useMajalisStatsStore((s) => s.totalRounds);
  const totalQuestions = useMajalisStatsStore((s) => s.totalQuestions);
  const totalCorrect = useMajalisStatsStore((s) => s.totalCorrect);
  const recordRoundResult = useMajalisStatsStore((s) => s.recordRoundResult);

  const [tab, setTab] = useState<'play' | 'progress' | 'library'>('play');
  const [screen, setScreen] = useState<'menu' | 'quiz' | 'result'>('menu');
  const [category, setCategory] = useState<QaCategoryId>('all');
  const [timerSec, setTimerSec] = useState<0 | 12 | 20>(15 as never);
  const [roundNonce, setRoundNonce] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(12);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => { setTimerSec(12); }, []);
  const roundQuestions = useMemo<readonly MajalisQuestionItem[]>(() => {
    const pool = category === 'all' ? MAJALIS_QUESTIONS_BANK : MAJALIS_QUESTIONS_BANK.filter((q) => q.category === category);
    const count = Math.min(category === 'all' ? 8 : 6, pool.length);
    const offset = pool.length > 0 ? (roundNonce * 3) % pool.length : 0;
    return Array.from({ length: count }, (_, i) => pool[(offset + i) % pool.length]);
  }, [category, roundNonce]);

  const curQ = roundQuestions[qIdx];
  const pct = totalQuestions > 0 ? ((totalCorrect / totalQuestions) * 100).toFixed(0) : '0';

  useEffect(() => {
    if (tab !== 'play' || screen !== 'quiz' || timerSec === 0 || !curQ || picked !== null) return;
    if (timeLeft <= 0) { setPicked(-1); return; }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [tab, screen, timerSec, curQ, picked, timeLeft]);

  const startRound = (cat: QaCategoryId) => {
    setCategory(cat); setRoundNonce((v) => v + 1); setQIdx(0); setPicked(null);
    setTimeLeft(timerSec || 20); setCorrectCount(0); setScreen('quiz');
  };
  const chooseOption = (idx: number) => {
    if (picked !== null || !curQ) return;
    setPicked(idx); if (idx === curQ.correctIndex) setCorrectCount((c) => c + 1);
  };
  const nextQuestion = () => {
    if (qIdx + 1 >= roundQuestions.length) { recordRoundResult(roundQuestions.length, correctCount); setScreen('result'); return; }
    setQIdx((v) => v + 1); setPicked(null); setTimeLeft(timerSec || 20);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      {screen === 'menu' ? (
        <View className="px-4 pt-3 pb-2 gap-3">
          <View className="flex-row-reverse items-center justify-between">
            <View className="items-end flex-1"><Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">سؤال وجواب</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right">مناظرات، مواقف الأنبياء، فقه، وأوسمة • {MAJALIS_QUESTIONS_BANK.length} سؤالاً سعودياً موثقاً</Text></View>
            <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="w-11 h-11 rounded-2xl border items-center justify-center"><HelpCircle size={22} color={theme.gold} /></View>
          </View>
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-row-reverse rounded-2xl border p-1 gap-1">
            {([{ id: 'play', t: 'التحدي واللعب' }, { id: 'progress', t: 'الأوسمة والإنجاز' }, { id: 'library', t: 'المكتبة السعودية' }] as const).map((x) => (
              <Pressable key={x.id} onPress={() => setTab(x.id)} style={{ backgroundColor: tab === x.id ? theme.sage : 'transparent' }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: tab === x.id ? '#FFF' : theme.textSecondary }} className="text-xs font-black">{x.t}</Text></Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {screen === 'menu' && tab === 'progress' ? <QaProgressDashboardView /> : screen === 'menu' && tab === 'library' ? <QaLibraryBrowserView /> : screen === 'menu' ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
          <QASceneIllustration type="mihrab" caption={`الجولات: ${totalRounds} • الإتقان: %${pct} • جميع المصادر سعودية موثقة`} />
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border px-3.5 py-2.5 flex-row-reverse items-center justify-between">
            <View className="flex-row-reverse items-center gap-1.5"><Clock size={14} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">مؤقت السؤال:</Text></View>
            <View className="flex-row-reverse gap-1.5">{([{ v: 12, l: '١٢ث' }, { v: 20, l: '٢٠ث' }, { v: 0, l: 'بلا مؤقت' }] as const).map((tm) => (
              <Pressable key={tm.v} onPress={() => setTimerSec(tm.v)} style={{ backgroundColor: timerSec === tm.v ? theme.gold : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1"><Text style={{ color: timerSec === tm.v ? theme.onGold : theme.textPrimary }} className="text-[11px] font-black">{tm.l}</Text></Pressable>
            ))}</View>
          </View>
          <View className="gap-2.5">
            {QA_CATEGORIES.map((c) => (
              <Pressable key={c.id} onPress={() => startRound(c.id)} style={{ backgroundColor: theme.surface, borderColor: c.id === 'all' || c.id === 'debates_hikmah' ? theme.gold : theme.border }} className="rounded-3xl border p-4 flex-row-reverse items-center justify-between gap-3 active:opacity-85">
                <View className="flex-1 items-end gap-0.5"><Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{c.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-4">{c.subtitleAr}</Text></View>
                <View style={{ backgroundColor: c.id === 'all' ? theme.goldSoftBg : theme.sageSoftBg }} className="rounded-2xl px-3 py-2 flex-row items-center gap-1"><Sparkles size={13} color={c.id === 'all' ? theme.gold : theme.sage} /><Text style={{ color: c.id === 'all' ? theme.gold : theme.sage }} className="text-xs font-black">ابْدَأْ</Text></View>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : screen === 'quiz' && curQ ? (
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
          <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-black">{curQ.levelLabelAr} • {qIdx + 1} / {roundQuestions.length}</Text><Pressable onPress={() => setScreen('menu')} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-3 py-1.5"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">إنهاء</Text></Pressable></View>
          <QASceneIllustration type={curQ.sceneType ?? (curQ.category === 'tajweed_waqf' ? 'scroll' : curQ.category === 'fiqh_seerah' ? 'crescent' : 'mihrab')} caption={curQ.levelLabelAr} />
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-5 items-center gap-3">
            {timerSec > 0 ? <View style={{ borderColor: timeLeft <= 3 ? theme.coral : theme.gold }} className="w-12 h-12 rounded-full border-4 items-center justify-center"><Text style={{ color: theme.textPrimary }} className="text-base font-black">{timeLeft}</Text></View> : null}
            <Text style={{ color: theme.textPrimary }} className="text-lg font-black text-center leading-7">{curQ.promptAr}</Text>
            {curQ.visualRiddle ? <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-row-reverse flex-wrap justify-center gap-1.5 rounded-2xl border px-3 py-2">{curQ.visualRiddle.equationStepsAr.map((st, i) => <Text key={i} style={{ color: theme.textPrimary }} className="text-xs font-black">{st}</Text>)}</View> : null}
            {curQ.symbolsAr ? <View className="flex-row-reverse flex-wrap justify-center gap-1.5">{curQ.symbolsAr.map((sym) => <View key={sym} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1"><Text style={{ color: theme.sage }} className="text-[11px] font-bold">{sym}</Text></View>)}</View> : null}
          </View>
          <View className="gap-2.5">{curQ.options.map((opt, idx) => { const isCorr = idx === curQ.correctIndex; const isPick = idx === picked; return (<Pressable key={opt} onPress={() => chooseOption(idx)} style={{ backgroundColor: picked === null ? theme.surface : isCorr ? theme.sageSoftBg : isPick ? theme.coralSoftBg : theme.surface, borderColor: picked === null ? theme.border : isCorr ? theme.sage : isPick ? theme.coral : theme.border }} className="rounded-2xl border-2 py-3.5 px-4 flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textPrimary }} className="flex-1 text-sm font-black text-right">{opt}</Text>{picked !== null && isCorr ? <CheckCircle2 size={18} color={theme.sage} /> : picked !== null && isPick ? <XCircle size={18} color={theme.coral} /> : null}</Pressable>); })}</View>
          {picked !== null ? (
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.sage }} className="rounded-2xl border p-4 gap-2.5">
              <View className="flex-row-reverse items-center justify-between"><View className="flex-row-reverse items-center gap-1.5"><ShieldCheck size={15} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">التأصيل السعودي والدليل:</Text></View><Pressable onPress={() => router.push({ pathname: '/verify', params: { q: curQ.promptAr.slice(0, 40) } } as never)} className="flex-row-reverse items-center gap-1"><Compass size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">المكتبات السعودية</Text></Pressable></View>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{curQ.referenceAr}</Text>
              <Pressable onPress={nextQuestion} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 items-center"><Text className="text-white text-xs font-black">{qIdx + 1 >= roundQuestions.length ? 'عرض النتيجة والأوسمة' : 'السؤال التالي'}</Text></Pressable>
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 18, gap: 12, flexGrow: 1, justifyContent: 'center' }} showsVerticalScrollIndicator={false}>
          <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 items-center gap-3">
            <BookOpen size={36} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xl font-black">اكتملت الجولة بحمد الله</Text>
            <Text style={{ color: theme.sage }} className="text-2xl font-black">{correctCount} / {roundQuestions.length} إجابات صحيحة</Text>
            <View className="flex-row-reverse gap-2 w-full pt-2"><Pressable onPress={() => startRound(category)} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-2xl py-3 flex-row items-center justify-center gap-1.5"><RotateCcw size={14} color="#FFF" /><Text className="text-white text-xs font-black">جولة جديدة</Text></Pressable><Pressable onPress={() => { setScreen('menu'); setTab('progress'); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-2xl border py-3 items-center"><Text style={{ color: theme.gold }} className="text-xs font-black">الأوسمة والإنجاز</Text></Pressable></View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
