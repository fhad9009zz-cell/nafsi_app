import { AlertTriangle, CheckCircle2, HelpCircle, MessageSquare, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import {
  MAJALIS_QUESTIONS_BANK,
  MAJALIS_SAFE_PHRASES,
  type MajalisGameMode,
} from '@/data/majalisQuestionBank';

interface Props {
  activeQuestionId: string | null;
  lastFeedMsg: string | null;
  onStartNextRound: (questionId: string, mode: MajalisGameMode) => void;
  onSubmitAnswer: (questionId: string, isCorrect: boolean) => void;
  onSendPhrase: (phrase: string) => void;
  onReportQuestion: (questionId: string) => void;
}

const MODE_BTNS: { id: MajalisGameMode; label: string }[] = [
  { id: 'quiz', label: 'تحدي المعلومات' },
  { id: 'riddles', label: 'ألغاز الرموز' },
  { id: 'verify', label: 'اسأل وتحقق' },
];

export function MajalisGameRoomCard({
  activeQuestionId, lastFeedMsg, onStartNextRound, onSubmitAnswer, onSendPhrase, onReportQuestion,
}: Props) {
  const theme = useNafsiTheme();
  const [mode, setMode] = useState<MajalisGameMode>('quiz');
  const [localIdx, setLocalIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [reportedId, setReportedId] = useState<string | null>(null);

  const modeBank = useMemo(() => MAJALIS_QUESTIONS_BANK.filter((q) => q.mode === mode), [mode]);
  const currentQ = useMemo(() => {
    const synced = activeQuestionId ? MAJALIS_QUESTIONS_BANK.find((q) => q.id === activeQuestionId) : null;
    if (synced && synced.mode === mode) return synced;
    return modeBank[localIdx % modeBank.length];
  }, [activeQuestionId, mode, modeBank, localIdx]);

  const handleNext = () => {
    const nextIdx = (localIdx + 1) % modeBank.length;
    setLocalIdx(nextIdx);
    setPickedOption(null);
    onStartNextRound(modeBank[nextIdx].id, mode);
  };

  const handlePick = (idx: number) => {
    if (pickedOption !== null) return;
    setPickedOption(idx);
    onSubmitAnswer(currentQ.id, idx === currentQ.correctIndex);
  };

  return (
    <View className="gap-3">
      <View style={{ backgroundColor: theme.surfaceElevated }} className="flex-row-reverse rounded-2xl p-1 gap-1">
        {MODE_BTNS.map((m) => (
          <Pressable key={m.id} onPress={() => { setMode(m.id); setPickedOption(null); setLocalIdx(0); }} style={{ backgroundColor: mode === m.id ? theme.sage : 'transparent' }} className="flex-1 rounded-xl py-2 items-center">
            <Text style={{ color: mode === m.id ? '#FFFFFF' : theme.textPrimary }} className="text-[11px] font-black">{m.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
        <View className="flex-row items-center justify-between">
          <Pressable onPress={() => { setReportedId(currentQ.id); onReportQuestion(currentQ.id); }} className="flex-row items-center gap-1">
            <AlertTriangle size={13} color={theme.coral} />
            <Text style={{ color: theme.coral }} className="text-[10px] font-bold">{reportedId === currentQ.id ? 'تم الإبلاغ ✓' : 'إبلاغ عن خطأ'}</Text>
          </Pressable>
          <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-0.5 flex-row-reverse items-center gap-1">
            <HelpCircle size={12} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-[10px] font-black">{currentQ.levelLabelAr}</Text>
          </View>
        </View>

        <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right leading-6">{currentQ.promptAr}</Text>

        {currentQ.symbolsAr ? (
          <View className="flex-row-reverse flex-wrap gap-1.5">
            {currentQ.symbolsAr.map((sym) => (
              <View key={sym} style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-xl border px-2.5 py-1 flex-row-reverse items-center gap-1">
                <Sparkles size={11} color={theme.sage} />
                <Text style={{ color: theme.sage }} className="text-[11px] font-bold">{sym}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View className="gap-2">
          {currentQ.options.map((opt, idx) => {
            const isCorrect = idx === currentQ.correctIndex;
            const chosen = pickedOption === idx;
            const borderCol = pickedOption === null ? theme.border : isCorrect ? theme.sage : chosen ? theme.coral : theme.border;
            return (
              <Pressable key={opt} onPress={() => handlePick(idx)} style={{ backgroundColor: theme.surfaceElevated, borderColor: borderCol }} className="rounded-2xl border p-3 flex-row-reverse items-center justify-between gap-2">
                <Text style={{ color: theme.textPrimary }} className="flex-1 text-xs font-bold text-right">{opt}</Text>
                {pickedOption !== null && isCorrect ? <CheckCircle2 size={15} color={theme.sage} /> : null}
              </Pressable>
            );
          })}
        </View>

        {pickedOption !== null ? (
          <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3 gap-1">
            <Text style={{ color: theme.sage }} className="text-[11px] font-black text-right">المرجع والتوثيق:</Text>
            <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">{currentQ.referenceAr}</Text>
          </View>
        ) : null}

        <Pressable onPress={handleNext} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-2.5 items-center">
          <Text className="text-white text-xs font-black">السؤال التالي (بلا نقاط تفاخر)</Text>
        </Pressable>
      </View>

      {lastFeedMsg ? <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right px-1">{lastFeedMsg}</Text> : null}

      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-3.5 gap-2">
        <View className="flex-row-reverse items-center gap-1.5">
          <MessageSquare size={14} color={theme.sage} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">عبارات تفاعلية منضبطة (نصي بدون ميكروفون)</Text>
        </View>
        <View className="flex-row-reverse flex-wrap gap-1.5">
          {MAJALIS_SAFE_PHRASES.map((p) => (
            <Pressable key={p} onPress={() => onSendPhrase(p)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border px-2.5 py-1.5">
              <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">{p}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
