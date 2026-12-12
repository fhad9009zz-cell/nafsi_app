import React, { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MajalisArenaView } from '@/components/majalis/MajalisArenaView';
import { MajalisLobbyView } from '@/components/majalis/MajalisLobbyView';
import { MajalisRadarView } from '@/components/majalis/MajalisRadarView';
import { MAJALIS_QUESTIONS_BANK, type MajalisTier } from '@/data/majalisQuestionBank';
import { autoStartWhenTeamReady, connectMajalisChannel, disconnectMajalisChannel, electDeterministicHost, sendMajalisEvent, type MajalisMemberState } from '@/lib/majalisEngine';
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

  const [screen, setScreen] = useState<'lobby' | 'radar' | 'arena'>('lobby');
  const [tier, setTier] = useState<MajalisTier>('beginner');
  const [roomCode, setRoomCode] = useState('NAFSI1');
  const [isConnected, setIsConnected] = useState(false);
  const [members, setMembers] = useState<MajalisMemberState[]>([]);
  const [myDoneToday, setMyDoneToday] = useState(false);
  const [lastFeedMsg, setLastFeedMsg] = useState<string | null>(null);
  const [roundNonce, setRoundNonce] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);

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
    const count = Math.min(5, list.length);
    const offset = list.length > 0 ? (roundNonce * 5) % list.length : 0;
    return Array.from({ length: count }, (_, idx) => list[(offset + idx) % list.length]);
  }, [tier, roundNonce]);

  const enterChannel = async (code: string, nextScreen: 'radar') => {
    setRoomCode(code);
    setScreen(nextScreen);
    await connectMajalisChannel({
      roomCode: code,
      member: { userId: myId, displayName: myName, lastPage, doneToday: myDoneToday },
      onMembersSync: setMembers,
      onStatusChange: (st) => setIsConnected(st === 'connected'),
      onBroadcastEvent: (evt) => {
        if (evt.kind === 'round_start') { setOpponentScore(0); setRoundNonce((v) => v + 1); setScreen('arena'); }
        else if (evt.kind === 'answer_submit') { if (evt.userId !== myId && evt.isCorrect) setOpponentScore((s) => s + 1); setLastFeedMsg(`${evt.displayName}: ${evt.isCorrect ? 'إجابة موفقة ✓' : 'حاول في التالية'}`); }
        else if (evt.kind === 'chat_phrase') setLastFeedMsg(`${evt.displayName}: «${evt.textAr}»`);
      },
    });
  };

  const electedHost = useMemo(() => electDeterministicHost(members), [members]);
  useEffect(() => {
    if (screen !== 'radar' || !autoStartWhenTeamReady(tier, members.length)) return;
    if (electedHost && electedHost.userId !== myId) return;
    const t = setTimeout(() => {
      setOpponentScore(0);
      setRoundNonce((v) => v + 1);
      setScreen('arena');
      void sendMajalisEvent({ kind: 'round_start', questionId: roundQuestions[0]?.id ?? 'q1', mode: 'quiz', hostName: myName });
    }, 1100);
    return () => clearTimeout(t);
  }, [screen, tier, members.length, electedHost, myId, myName, roundQuestions]);

  const exitToLobby = () => { void disconnectMajalisChannel(); setIsConnected(false); setMembers([]); setScreen('lobby'); };
  const opponentName = members.find((m) => m.userId !== myId)?.displayName ?? 'حلقة التدارس';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0E3A42' }} edges={['top', 'left', 'right']}>
      {screen === 'lobby' ? (
        <MajalisLobbyView
          myName={myName}
          onStartMatchmaking={(t, custom) => { setTier(t); void enterChannel(custom || `M-${t.toUpperCase()}`, 'radar'); }}
        />
      ) : screen === 'radar' ? (
        <MajalisRadarView
          tier={tier} roomCode={roomCode} myName={myName} members={members} isConnected={isConnected}
          onStartNow={() => { setOpponentScore(0); setRoundNonce((v) => v + 1); setScreen('arena'); void sendMajalisEvent({ kind: 'round_start', questionId: roundQuestions[0]?.id ?? 'q1', mode: 'quiz', hostName: myName }); }}
          onCancel={exitToLobby}
        />
      ) : screen === 'arena' ? (
        <MajalisArenaView
          key={roundNonce} roomCode={roomCode} tierLabel={tier === 'team' ? 'منافسة الفريق 2v2' : tier === 'intermediate' ? 'متوسط 1v1' : 'مبتدئ 1v1'}
          myName={myName} opponentName={opponentName} questions={roundQuestions} opponentScore={opponentScore} lastFeedMsg={lastFeedMsg}
          onAnswerSubmitted={(questionId, isCorrect) => { void sendMajalisEvent({ kind: 'answer_submit', userId: myId, displayName: myName, questionId, isCorrect }); }}
          onSendPhrase={(textAr) => { setLastFeedMsg(`${myName}: «${textAr}»`); void sendMajalisEvent({ kind: 'chat_phrase', userId: myId, displayName: myName, textAr, ts: Date.now() }); }}
          onReportQuestion={(itemId) => { setLastFeedMsg('تم توثيق الملاحظة للمراجعة.'); void sendMajalisEvent({ kind: 'report_item', reporterId: myId, itemId, reason: 'review' }); }}
          onRoundComplete={(ans, cor) => recordRoundResult(ans, cor)}
          onPlayAgain={() => { setOpponentScore(0); setRoundNonce((v) => v + 1); }}
          onExit={exitToLobby}
        />
      ) : null}
    </SafeAreaView>
  );
}
