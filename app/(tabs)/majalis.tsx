import { ShieldCheck, Users, Wifi, WifiOff } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MajalisGameRoomCard } from '@/components/majalis/MajalisGameRoomCard';
import { SilentWirdRoomCard } from '@/components/majalis/SilentWirdRoomCard';
import { useNafsiTheme } from '@/constants/theme';
import {
  connectMajalisChannel,
  disconnectMajalisChannel,
  sendMajalisEvent,
  updateMajalisPresenceMember,
  type MajalisMemberState,
} from '@/lib/majalisEngine';
import { getWirdDailySummaryAsync } from '@/lib/quranPlannerDb';
import { useAuthStore } from '@/store/useAuthStore';
import { useQuranStore } from '@/store/useQuranStore';

export default function MajalisTabScreen() {
  const theme = useNafsiTheme();
  const profile = useAuthStore((s) => s.profile);
  const deviceId = useAuthStore((s) => s.deviceId);
  const lastPage = useQuranStore((s) => s.lastPage);
  const myName = profile?.displayName ?? 'زائر كريم';
  const myId = profile?.uid ?? (deviceId || 'guest-local');

  const [tab, setTab] = useState<'games' | 'wird'>('games');
  const [roomCode, setRoomCode] = useState('NAFSI-101');
  const [connStatus, setConnStatus] = useState<'idle' | 'connected' | 'reconnecting'>('idle');
  const [members, setMembers] = useState<MajalisMemberState[]>([]);
  const [myDoneToday, setMyDoneToday] = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [lastFeedMsg, setLastFeedMsg] = useState<string | null>(null);
  const [latestNudge, setLatestNudge] = useState<string | null>(null);

  const syncWirdSummary = () => {
    void getWirdDailySummaryAsync().then((s) => {
      const done = Boolean(s?.isCompletedToday);
      setMyDoneToday(done);
      if (connStatus === 'connected') void updateMajalisPresenceMember({ userId: myId, displayName: myName, lastPage, doneToday: done });
    }).catch(() => {});
  };

  useEffect(() => {
    syncWirdSummary();
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active' && connStatus === 'connected') { void disconnectMajalisChannel(); setConnStatus('idle'); }
    });
    return () => { sub.remove(); void disconnectMajalisChannel(); };
  }, []);

  const toggleOnline = async () => {
    if (connStatus !== 'idle') {
      await disconnectMajalisChannel();
      setConnStatus('idle');
      setMembers([]);
      return;
    }
    await connectMajalisChannel({
      roomCode,
      member: { userId: myId, displayName: myName, lastPage, doneToday: myDoneToday },
      onMembersSync: setMembers,
      onStatusChange: setConnStatus,
      onBroadcastEvent: (evt) => {
        if (evt.kind === 'round_start') { setActiveQuestionId(evt.questionId); setLastFeedMsg(`بدأ ${evt.hostName} جولة جديدة`); }
        else if (evt.kind === 'answer_submit') setLastFeedMsg(`${evt.displayName}: ${evt.isCorrect ? 'إجابة موفقة ✓' : 'حاول في التالية'}`);
        else if (evt.kind === 'chat_phrase') setLastFeedMsg(`${evt.displayName}: «${evt.textAr}»`);
        else if (evt.kind === 'wird_nudge') setLatestNudge(`${evt.fromName}: ${evt.messageAr}`);
      },
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row-reverse items-center justify-between">
          <View className="items-end">
            <Text style={{ color: theme.textPrimary }} className="text-xl font-black">المجالس والصحبة الصامتة</Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px]">حلقات تدارس نصية • بلا ميكروفون • بلا تفاخر</Text>
          </View>
          <View style={{ backgroundColor: theme.sageSoftBg }} className="w-10 h-10 rounded-2xl items-center justify-center"><Users size={20} color={theme.sage} /></View>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: connStatus === 'connected' ? theme.sage : theme.border }} className="rounded-3xl border p-3.5 gap-2.5">
          <View className="flex-row-reverse items-center gap-2">
            <TextInput value={roomCode} onChangeText={setRoomCode} placeholder="رمز الغرفة" placeholderTextColor={theme.textMuted} style={{ color: theme.textPrimary, backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-1 rounded-xl border px-3 py-2 text-xs font-bold text-center" />
            <Pressable onPress={() => { void toggleOnline(); }} style={{ backgroundColor: connStatus === 'connected' ? theme.coral : theme.sage }} className="rounded-xl px-4 py-2.5 flex-row-reverse items-center gap-1.5">
              {connStatus === 'connected' ? <WifiOff size={14} color="#FFF" /> : <Wifi size={14} color="#FFF" />}
              <Text className="text-white text-xs font-black">{connStatus === 'connected' ? 'مغادرة الغرفة' : 'اتصال أونلاين'}</Text>
            </Pressable>
          </View>
          <View className="flex-row-reverse items-center gap-1.5">
            <ShieldCheck size={13} color={theme.sage} />
            <Text style={{ color: theme.textSecondary }} className="text-[10px]">
              {connStatus === 'connected' ? `متصل الآن في ${roomCode} (${members.length} مشارك)` : 'وضع التدارس المحلي يعمل مجاناً أوفلاين أو أونلاين عبر Broadcast'}
            </Text>
          </View>
        </View>

        <View style={{ backgroundColor: theme.surfaceElevated }} className="flex-row-reverse rounded-2xl p-1 gap-1">
          <Pressable onPress={() => setTab('games')} style={{ backgroundColor: tab === 'games' ? theme.gold : 'transparent' }} className="flex-1 rounded-xl py-2.5 items-center"><Text style={{ color: tab === 'games' ? '#FFF' : theme.textPrimary }} className="text-xs font-black">التحديات والألغاز</Text></Pressable>
          <Pressable onPress={() => setTab('wird')} style={{ backgroundColor: tab === 'wird' ? theme.sage : 'transparent' }} className="flex-1 rounded-xl py-2.5 items-center"><Text style={{ color: tab === 'wird' ? '#FFF' : theme.textPrimary }} className="text-xs font-black">الصحبة الصامتة للورد</Text></Pressable>
        </View>

        {tab === 'games' ? (
          <MajalisGameRoomCard
            activeQuestionId={activeQuestionId}
            lastFeedMsg={lastFeedMsg}
            onStartNextRound={(questionId, mode) => { void sendMajalisEvent({ kind: 'round_start', questionId, mode, hostName: myName }); }}
            onSubmitAnswer={(questionId, isCorrect) => { void sendMajalisEvent({ kind: 'answer_submit', userId: myId, displayName: myName, questionId, isCorrect }); }}
            onSendPhrase={(textAr) => { setLastFeedMsg(`${myName}: «${textAr}»`); void sendMajalisEvent({ kind: 'chat_phrase', userId: myId, displayName: myName, textAr, ts: Date.now() }); }}
            onReportQuestion={(itemId) => { setLastFeedMsg('تم توثيق الملاحظة للمراجعة الشرعية.'); void sendMajalisEvent({ kind: 'report_item', reporterId: myId, itemId, reason: 'review_requested' }); }}
          />
        ) : (
          <SilentWirdRoomCard
            roomCode={roomCode} isConnected={connStatus === 'connected'} members={members}
            myName={myName} myLastPage={lastPage} myDoneToday={myDoneToday} latestNudge={latestNudge}
            onSendNudge={(messageAr) => { setLatestNudge(`${myName}: ${messageAr}`); void sendMajalisEvent({ kind: 'wird_nudge', fromName: myName, messageAr, ts: Date.now() }); }}
            onRefreshMyWird={syncWirdSummary}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
