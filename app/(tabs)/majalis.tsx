import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MajalisArenaView } from '@/components/majalis/MajalisArenaView';
import { MajalisLobbyView } from '@/components/majalis/MajalisLobbyView';
import { MajalisRadarView } from '@/components/majalis/MajalisRadarView';
import { SilentWirdRoomCard } from '@/components/majalis/SilentWirdRoomCard';
import { MAJALIS_QUESTIONS_BANK, type MajalisTier } from '@/data/majalisQuestionBank';
import { connectMajalisChannel, disconnectMajalisChannel, sendMajalisEvent, type MajalisMemberState } from '@/lib/majalisEngine';
import { getWirdDailySummaryAsync } from '@/lib/quranPlannerDb';
import { useAuthStore } from '@/store/useAuthStore';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';
import { useQuranStore } from '@/store/useQuranStore';

export default function MajalisTabScreen() {
  const profile = useAuthStore((s) => s.profile);
  const deviceId = useAuthStore((s) => s.deviceId);
  const lastPage = useQuranStore((s) => s.lastPage);
  const recordRoundResult = useMajalisStatsStore((s) => s.recordRoundResult);
  const myName = profile?.displayName ?? 'زائر كريم';
  const myId = profile?.uid ?? (deviceId || 'guest-local');

  const [screen, setScreen] = useState<'lobby' | 'radar' | 'arena' | 'wird'>('lobby');
  const [tier, setTier] = useState<MajalisTier>('beginner');
  const [roomCode, setRoomCode] = useState('NAFSI1');
  const [isConnected, setIsConnected] = useState(false);
  const [members, setMembers] = useState<MajalisMemberState[]>([]);
  const [myDoneToday, setMyDoneToday] = useState(false);
  const [lastFeedMsg, setLastFeedMsg] = useState<string | null>(null);
  const [latestNudge, setLatestNudge] = useState<string | null>(null);
  const [roundNonce, setRoundNonce] = useState(0);

  useEffect(() => {
    void getWirdDailySummaryAsync().then((s) => setMyDoneToday(Boolean(s?.isCompletedToday))).catch(() => {});
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') { void disconnectMajalisChannel(); setIsConnected(false); }
    });
    return () => { sub.remove(); void disconnectMajalisChannel(); };
  }, []);

  const roundQuestions = useMemo(() => {
    const pool = MAJALIS_QUESTIONS_BANK.filter((q) => q.tier === tier);
    const list = pool.length >= 5 ? pool : [...pool, ...MAJALIS_QUESTIONS_BANK];
    return list.slice(0, 5);
  }, [tier, roundNonce]);

  const enterChannel = async (code: string, nextScreen: 'radar' | 'wird') => {
    setRoomCode(code);
    setScreen(nextScreen);
    await connectMajalisChannel({
      roomCode: code,
      member: { userId: myId, displayName: myName, lastPage, doneToday: myDoneToday },
      onMembersSync: setMembers,
      onStatusChange: (st) => setIsConnected(st === 'connected'),
      onBroadcastEvent: (evt) => {
        if (evt.kind === 'round_start') setScreen('arena');
        else if (evt.kind === 'answer_submit') setLastFeedMsg(`${evt.displayName}: ${evt.isCorrect ? 'إجابة موفقة ✓' : 'حاول في التالية'}`);
        else if (evt.kind === 'chat_phrase') setLastFeedMsg(`${evt.displayName}: «${evt.textAr}»`);
        else if (evt.kind === 'wird_nudge') setLatestNudge(`${evt.fromName}: ${evt.messageAr}`);
      },
    });
  };

  const exitToLobby = () => { void disconnectMajalisChannel(); setIsConnected(false); setMembers([]); setScreen('lobby'); };
  const opponentName = members.find((m) => m.userId !== myId)?.displayName ?? 'حلقة التدارس';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0E3A42' }} edges={['top', 'left', 'right']}>
      {screen === 'lobby' ? (
        <MajalisLobbyView
          myName={myName}
          onStartMatchmaking={(t, custom) => { setTier(t); void enterChannel(custom || `M-${t.toUpperCase()}`, 'radar'); }}
          onOpenSilentWird={() => { void enterChannel('WIRD-FAMILY', 'wird'); }}
        />
      ) : screen === 'radar' ? (
        <MajalisRadarView
          tier={tier} roomCode={roomCode} myName={myName} members={members} isConnected={isConnected}
          onStartNow={() => { setRoundNonce((v) => v + 1); setScreen('arena'); void sendMajalisEvent({ kind: 'round_start', questionId: roundQuestions[0].id, mode: 'quiz', hostName: myName }); }}
          onCancel={exitToLobby}
        />
      ) : screen === 'arena' ? (
        <MajalisArenaView
          key={roundNonce} roomCode={roomCode} tierLabel={tier === 'team' ? 'منافسة الفريق 2v2' : tier === 'intermediate' ? 'متوسط 1v1' : 'مبتدئ 1v1'}
          myName={myName} opponentName={opponentName} questions={roundQuestions} lastFeedMsg={lastFeedMsg}
          onAnswerSubmitted={(questionId, isCorrect) => { void sendMajalisEvent({ kind: 'answer_submit', userId: myId, displayName: myName, questionId, isCorrect }); }}
          onSendPhrase={(textAr) => { setLastFeedMsg(`${myName}: «${textAr}»`); void sendMajalisEvent({ kind: 'chat_phrase', userId: myId, displayName: myName, textAr, ts: Date.now() }); }}
          onReportQuestion={(itemId) => { setLastFeedMsg('تم توثيق الملاحظة للمراجعة.'); void sendMajalisEvent({ kind: 'report_item', reporterId: myId, itemId, reason: 'review' }); }}
          onRoundComplete={(ans, cor) => recordRoundResult(ans, cor)}
          onPlayAgain={() => setRoundNonce((v) => v + 1)}
          onExit={exitToLobby}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Pressable onPress={exitToLobby} className="self-end rounded-xl bg-white/15 px-3.5 py-2"><Text className="text-white text-xs font-bold">العودة للمجالس</Text></Pressable>
          <SilentWirdRoomCard
            roomCode={roomCode} isConnected={isConnected} members={members}
            myName={myName} myLastPage={lastPage} myDoneToday={myDoneToday} latestNudge={latestNudge}
            onSendNudge={(messageAr) => { setLatestNudge(`${myName}: ${messageAr}`); void sendMajalisEvent({ kind: 'wird_nudge', fromName: myName, messageAr, ts: Date.now() }); }}
            onRefreshMyWird={() => { void getWirdDailySummaryAsync().then((s) => setMyDoneToday(Boolean(s?.isCompletedToday))); }}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
