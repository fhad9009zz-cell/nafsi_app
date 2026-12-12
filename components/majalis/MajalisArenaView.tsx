import { AlertTriangle, BookOpen, CheckCircle2, MessageSquare, Users } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MAJALIS_SAFE_PHRASES, type MajalisQuestionItem } from '@/data/majalisQuestionBank';
import { computeMatchProgressBar, scheduleNextQuestionTick } from '@/lib/majalisEngine';

interface Props {
  roomCode: string;
  tierLabel: string;
  myName: string;
  opponentName: string;
  opponentScore?: number;
  questions: readonly MajalisQuestionItem[];
  lastFeedMsg: string | null;
  onAnswerSubmitted: (questionId: string, isCorrect: boolean) => void;
  onSendPhrase: (phrase: string) => void;
  onReportQuestion: (questionId: string) => void;
  onRoundComplete: (answered: number, correct: number) => void;
  onPlayAgain: () => void;
  onExit: () => void;
}

export function MajalisArenaView(p: Props) {
  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [reported, setReported] = useState<string | null>(null);

  const curQ = p.questions[qIdx];
  const onAnswerRef = useRef(p.onAnswerSubmitted);
  onAnswerRef.current = p.onAnswerSubmitted;
  const onCompleteRef = useRef(p.onRoundComplete);
  onCompleteRef.current = p.onRoundComplete;

  useEffect(() => {
    if (!curQ || finished || picked !== null) return;
    if (timeLeft <= 0) {
      setPicked(-1);
      onAnswerRef.current(curQ.id, false);
      return;
    }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [curQ, finished, picked, timeLeft]);

  useEffect(() => {
    if (picked === null || finished) return;
    return scheduleNextQuestionTick(() => {
      if (qIdx + 1 >= p.questions.length) {
        setFinished(true);
        onCompleteRef.current(p.questions.length, correctCount);
      } else {
        setQIdx((v) => v + 1);
        setPicked(null);
        setTimeLeft(10);
      }
    }, 2200);
  }, [picked, finished, qIdx, p.questions.length, correctCount]);

  const progress = computeMatchProgressBar(correctCount, p.opponentScore ?? 0, p.questions.length);

  const pickOption = (idx: number) => {
    if (picked !== null || finished) return;
    setPicked(idx);
    const ok = idx === curQ.correctIndex;
    if (ok) setCorrectCount((c) => c + 1);
    p.onAnswerSubmitted(curQ.id, ok);
  };

  const goNext = () => {
    if (qIdx + 1 >= p.questions.length) {
      setFinished(true);
      p.onRoundComplete(p.questions.length, correctCount);
      return;
    }
    setQIdx((v) => v + 1);
    setPicked(null);
    setTimeLeft(10);
  };

  if (finished) {
    return (
      <ScrollView contentContainerStyle={{ padding: 18, gap: 14, flexGrow: 1, justifyContent: 'center' }}>
        <View className="rounded-3xl bg-white p-5 items-center gap-3">
          <CheckCircle2 size={42} color="#16A34A" />
          <Text className="text-xl font-black text-slate-900">اكتملت الجولة بحمد الله!</Text>
          <Text className="text-2xl font-black text-emerald-700">{correctCount} / {p.questions.length} إجابات صحيحة</Text>
          <Text className="text-xs text-slate-600 text-center">مراجعة سريعة لأهم الفوائد:</Text>
          {p.questions.slice(0, 3).map((q) => (
            <View key={q.id} className="w-full rounded-2xl bg-emerald-50 p-2.5"><Text className="text-[11px] font-bold text-emerald-950 text-right">{q.referenceAr}</Text></View>
          ))}
          <View className="flex-row gap-2 w-full pt-2">
            <Pressable onPress={p.onExit} className="flex-1 rounded-2xl bg-slate-200 py-3 items-center"><Text className="text-slate-800 text-xs font-black">اللوبي</Text></Pressable>
            <Pressable onPress={p.onPlayAgain} className="flex-1 rounded-2xl bg-emerald-600 py-3 items-center"><Text className="text-white text-xs font-black">جولة جديدة</Text></Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (!curQ) return null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 12 }} showsVerticalScrollIndicator={false}>
      <View className="flex-row items-center justify-between">
        <Pressable onPress={p.onExit} className="rounded-xl bg-white/15 px-3 py-1.5"><Text className="text-white text-xs font-bold">خروج</Text></Pressable>
        <Text className="text-xs font-black text-amber-200">{p.tierLabel} • #{p.roomCode}</Text>
      </View>

      <View className="flex-row items-center justify-between px-4 py-1">
        <View className="items-center gap-1"><View className="w-11 h-11 rounded-full bg-white/15 border border-sky-300 items-center justify-center"><Users size={18} color="#93C5FD" /></View><Text className="text-[11px] font-bold text-white" numberOfLines={1}>{p.opponentName}</Text></View>
        <Text className="text-2xl font-black text-amber-300">VS</Text>
        <View className="items-center gap-1"><View className="w-11 h-11 rounded-full bg-emerald-700 border-2 border-amber-300 items-center justify-center"><BookOpen size={18} color="#FDE68A" /></View><Text className="text-[11px] font-black text-white" numberOfLines={1}>{p.myName}</Text></View>
      </View>

      <View className="rounded-2xl bg-white/10 border border-white/15 p-2.5 gap-1.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-[10px] font-black text-sky-200">{p.opponentName}: {progress.opponentScore}</Text>
          <Text className="text-[10px] font-black text-amber-200">{p.myName}: {progress.myScore}</Text>
        </View>
        <View className="flex-row gap-2">
          <View className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden"><View style={{ width: `${progress.opponentPct}%` }} className="h-full bg-sky-400 rounded-full" /></View>
          <View className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden"><View style={{ width: `${progress.myPct}%` }} className="h-full bg-emerald-400 rounded-full" /></View>
        </View>
      </View>

      <View className="rounded-3xl bg-white p-5 items-center gap-3 shadow-sm">
        <Text className="text-xs font-black text-amber-600">السؤال {qIdx + 1} / {p.questions.length}</Text>
        <Text className="text-lg font-black text-slate-900 text-center leading-7">{curQ.promptAr}</Text>
        {curQ.visualRiddle ? (
          <View className="flex-row-reverse flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-amber-50 border border-amber-300 px-3 py-2">
            {curQ.visualRiddle.equationStepsAr.map((step, sIdx) => (
              <Text key={`${curQ.id}-${sIdx}`} className="text-xs font-black text-amber-950">{step}</Text>
            ))}
          </View>
        ) : null}
        {curQ.symbolsAr ? (
          <View className="flex-row-reverse flex-wrap justify-center gap-1.5">
            {curQ.symbolsAr.map((sym) => <View key={sym} className="rounded-xl bg-emerald-50 border border-emerald-300 px-2.5 py-1"><Text className="text-[11px] font-bold text-emerald-900">{sym}</Text></View>)}
          </View>
        ) : null}
        <View style={{ borderColor: timeLeft <= 3 ? '#DC2626' : '#D97706' }} className="w-14 h-14 rounded-full border-4 items-center justify-center bg-slate-900 mt-1">
          <Text className="text-xl font-black text-white">{timeLeft}</Text>
        </View>
      </View>

      <View className="gap-2.5">
        {curQ.options.map((opt, idx) => {
          const isCorr = idx === curQ.correctIndex;
          const isPicked = idx === picked;
          const bg = picked === null ? '#FFFFFF' : isCorr ? '#DCFCE7' : isPicked ? '#FEE2E2' : '#FFFFFF';
          const border = picked === null ? '#E2E8F0' : isCorr ? '#16A34A' : isPicked ? '#DC2626' : '#E2E8F0';
          return (
            <Pressable key={opt} onPress={() => pickOption(idx)} style={{ backgroundColor: bg, borderColor: border }} className="rounded-2xl border-2 py-3.5 px-4 items-center">
              <Text className="text-base font-black text-slate-900 text-center">{opt}</Text>
            </Pressable>
          );
        })}
      </View>

      {picked !== null ? (
        <View className="rounded-2xl bg-emerald-950/85 border border-emerald-400 p-3.5 gap-2">
          <Text className="text-xs text-emerald-100 text-right leading-5">{curQ.referenceAr}</Text>
          <Pressable onPress={goNext} className="rounded-xl bg-amber-500 py-2.5 items-center"><Text className="text-white text-xs font-black">{qIdx + 1 >= p.questions.length ? 'النتيجة النهائية...' : 'ينتقل تلقائياً... (أو اضغط الآن)'}</Text></Pressable>
        </View>
      ) : null}

      {p.lastFeedMsg ? <Text className="text-[11px] font-bold text-amber-200 text-center">{p.lastFeedMsg}</Text> : null}

      <View className="flex-row items-center justify-between pt-1">
        <Pressable onPress={() => setChatOpen((v) => !v)} className="w-10 h-10 rounded-full bg-white/15 items-center justify-center"><MessageSquare size={17} color="#FFFFFF" /></Pressable>
        <Pressable onPress={() => { setReported(curQ.id); p.onReportQuestion(curQ.id); }} className="rounded-full border border-white/25 px-3 py-1.5 flex-row items-center gap-1.5">
          <AlertTriangle size={13} color="#FDE68A" /><Text className="text-white text-[11px] font-bold">{reported === curQ.id ? 'تم الإبلاغ ✓' : 'خطأ بالسؤال'}</Text>
        </Pressable>
      </View>
      {chatOpen ? (
        <View className="flex-row-reverse flex-wrap gap-1.5">
          {MAJALIS_SAFE_PHRASES.map((ph) => <Pressable key={ph} onPress={() => { p.onSendPhrase(ph); setChatOpen(false); }} className="rounded-xl bg-white/20 px-2.5 py-1.5"><Text className="text-white text-[11px] font-bold">{ph}</Text></Pressable>)}
        </View>
      ) : null}
    </ScrollView>
  );
}
