import type { RealtimeChannel } from '@supabase/supabase-js';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Plus, Search, Wifi, WifiOff } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CreateMajlisModal } from '@/components/majalis/CreateMajlisModal';
import { MajalisActiveRoomView } from '@/components/majalis/MajalisActiveRoomView';
import {
  DEFAULT_MAJLIS_ROOMS, MAJLIS_CATEGORY_TABS, MajlisRoomCard, SAFE_MAJLIS_PINGS, VISUAL_RIDDLES_BANK,
  type MajlisCategory, type MajlisRoomItem, type MajlisSafePing,
} from '@/components/majalis/MajalisParts';
import { VisualRiddleCard } from '@/components/majalis/VisualRiddleCard';
import { useNafsiTheme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

const BLOCKED_WORDS = /(شات|دردشة|تعارف|واتس|سناب|تليجرام|انستا)/g;

export default function MajalisTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const role = useAuthStore((s) => s.role);
  const deviceId = useAuthStore((s) => s.deviceId);
  const { activeRoomId, activeSeatIndex, connectionStatus, onlineCount, roomParticipants, lastHeartbeatAt, lastCleanupReason, joinRoomPresence, updateSeatInPresence, leaveRoomPresence } = usePresenceStore();

  const [category, setCategory] = useState<MajlisCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rooms, setRooms] = useState<MajlisRoomItem[]>(DEFAULT_MAJLIS_ROOMS);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newCategory, setNewCategory] = useState<'quran' | 'quiz' | 'family'>('quiz');
  const [lastPingBanner, setLastPingBanner] = useState<MajlisSafePing | null>(null);
  const [lockedSeats, setLockedSeats] = useState<number[]>([]);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [masteredCount, setMasteredCount] = useState(0);
  const [selectedRiddleOpt, setSelectedRiddleOpt] = useState<number | null>(null);
  const quizChannelRef = useRef<RealtimeChannel | null>(null);

  const effectiveUserId = user?.id ?? `visitor-${deviceId || 'local'}`;
  const effectiveName = profile?.displayName ?? 'زائر كريم';
  const activeRoom = useMemo(() => rooms.find((r) => r.id === activeRoomId) ?? null, [rooms, activeRoomId]);
  const canLockSeats = role === 'owner' || role === 'moderator' || activeRoom?.ownerId === effectiveUserId;

  useEffect(() => {
    if (!activeRoomId) {
      if (quizChannelRef.current) { void supabase.removeChannel(quizChannelRef.current); quizChannelRef.current = null; }
      setLastPingBanner(null); setLockedSeats([]); setLockNotice(null); return;
    }
    const ch = supabase.channel(`majlis-quiz:${activeRoomId}`);
    quizChannelRef.current = ch;
    ch.on('broadcast', { event: 'ping' }, ({ payload }) => {
      const p = payload as MajlisSafePing;
      if (p?.phrase && SAFE_MAJLIS_PINGS.includes(p.phrase)) setLastPingBanner(p);
    }).on('broadcast', { event: 'quiz_sync' }, ({ payload }) => {
      const d = payload as { riddleIdx?: number };
      if (typeof d?.riddleIdx === 'number') { setSelectedRiddleOpt(null); setRiddleIdx(d.riddleIdx); }
    }).on('broadcast', { event: 'seat_lock' }, ({ payload }) => {
      const d = payload as { lockedSeats?: number[] };
      if (Array.isArray(d?.lockedSeats)) setLockedSeats(d.lockedSeats);
    }).subscribe();
    return () => { void supabase.removeChannel(ch); if (quizChannelRef.current === ch) quizChannelRef.current = null; };
  }, [activeRoomId]);

  const filteredRooms = useMemo(() => rooms.filter((r) => {
    if (category === 'my_room' && r.ownerId !== effectiveUserId) return false;
    if (category !== 'all' && category !== 'my_room' && r.category !== category) return false;
    const q = searchQuery.trim();
    return !q || r.titleAr.includes(q) || r.topicAr.includes(q);
  }), [category, effectiveUserId, rooms, searchQuery]);

  const handleJoinRoom = async (room: MajlisRoomItem) => {
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await joinRoomPresence({ roomId: room.id, userId: effectiveUserId, displayName: effectiveName, deviceId: deviceId || 'local-device', seatIndex: room.ownerId === effectiveUserId ? 0 : 1 });
  };

  const handleCreateRoom = async () => {
    const cleanTitle = newTitle.replace(BLOCKED_WORDS, '').trim();
    if (!cleanTitle) return;
    const created: MajlisRoomItem = { id: `majlis-${Date.now().toString(36)}`, titleAr: cleanTitle, topicAr: newTopic.replace(BLOCKED_WORDS, '').trim() || 'مسابقات صحبة صالحة وتدارس نافع', category: newCategory, ownerId: effectiveUserId, ownerName: effectiveName, maxSeats: 7 };
    setRooms((prev) => [created, ...prev]); setCreateOpen(false); setNewTitle(''); setNewTopic(''); setCategory('my_room');
    await handleJoinRoom(created);
  };

  const handleSendSafePing = (phrase: string) => {
    if (!activeRoomId || !SAFE_MAJLIS_PINGS.includes(phrase)) return;
    const ping: MajlisSafePing = { id: `${Date.now()}`, senderName: effectiveName, phrase, sentAt: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) };
    setLastPingBanner(ping);
    void quizChannelRef.current?.send({ type: 'broadcast', event: 'ping', payload: ping });
  };

  const handleSeatPress = (seatIdx: number, occupied: boolean) => {
    if (lockedSeats.includes(seatIdx)) {
      if (canLockSeats) {
        const nextLocks = lockedSeats.filter((s) => s !== seatIdx); setLockedSeats(nextLocks);
        void quizChannelRef.current?.send({ type: 'broadcast', event: 'seat_lock', payload: { lockedSeats: nextLocks } });
        setLockNotice(`تم فتح المقعد ${seatIdx}`);
      } else setLockNotice('هذا المقعد مقفل حالياً من المشرف.');
      return;
    }
    if (!occupied) { setLockNotice(null); void updateSeatInPresence(seatIdx); }
  };

  const handleToggleLockNextEmpty = () => {
    if (!canLockSeats) return;
    const cand = [1, 2, 3, 4, 5, 6].find((idx) => !lockedSeats.includes(idx) && !roomParticipants.some((p) => p.seatIndex === idx));
    const nextLocks = cand ? [...lockedSeats, cand] : []; setLockedSeats(nextLocks);
    void quizChannelRef.current?.send({ type: 'broadcast', event: 'seat_lock', payload: { lockedSeats: nextLocks } });
    setLockNotice(cand ? `تم قفل المقعد ${cand}` : 'تم فتح جميع المقاعد المقفلة');
  };

  const currentRiddle = VISUAL_RIDDLES_BANK[riddleIdx % VISUAL_RIDDLES_BANK.length];
  const openInMushaf = (surah: number, ayah: number) => router.push({ pathname: '/quran', params: { surah: String(surah), ayah: String(ayah) } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View className="flex-row items-center justify-between gap-2 mb-4">
          <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right">مجالس الصحبة</Text>
          <View className="flex-row items-center gap-2">
            <View style={{ backgroundColor: connectionStatus === 'connected' ? theme.sageSoftBg : theme.surfaceElevated, minHeight: 36 }} className="flex-row items-center gap-1 rounded-full px-3 py-1.5">
              {connectionStatus === 'connected' ? <Wifi size={13} color={theme.sage} /> : <WifiOff size={13} color={theme.textMuted} />}
              <Text style={{ color: connectionStatus === 'connected' ? theme.sage : theme.textMuted }} className="text-[11px] font-bold">{connectionStatus === 'connected' ? `متصل (${onlineCount})` : 'غير منضم'}</Text>
            </View>
            <Pressable onPress={() => setCreateOpen(true)} style={{ backgroundColor: theme.sage, minHeight: 36 }} className="flex-row items-center gap-1 rounded-full px-3.5 py-1.5">
              <Plus size={14} color="#FFFFFF" /><Text className="text-white text-xs font-bold">إنشاء مجلس</Text>
            </Pressable>
          </View>
        </View>
        {activeRoom ? (
          <MajalisActiveRoomView activeRoom={activeRoom} activeSeatIndex={activeSeatIndex} roomParticipants={roomParticipants} lockedSeats={lockedSeats} lockNotice={lockNotice} canLockSeats={canLockSeats} lastHeartbeatAt={lastHeartbeatAt} lastPingBanner={lastPingBanner} currentRiddle={currentRiddle} totalRiddles={VISUAL_RIDDLES_BANK.length} masteredCount={masteredCount} selectedRiddleOpt={selectedRiddleOpt} theme={theme}
            onLeave={() => void leaveRoomPresence('مغادرة المجلس')} onSeatPress={handleSeatPress} onToggleLockNextEmpty={handleToggleLockNextEmpty} onSendSafePing={handleSendSafePing}
            onSyncNextQuestion={() => { const nextIdx = riddleIdx + 1; setSelectedRiddleOpt(null); setRiddleIdx(nextIdx); void quizChannelRef.current?.send({ type: 'broadcast', event: 'quiz_sync', payload: { riddleIdx: nextIdx } }); }}
            onSelectRiddleOpt={(idx) => { setSelectedRiddleOpt(idx); if (idx === currentRiddle.correctIdx) setMasteredCount((s) => s + 1); }} onOpenInMushaf={openInMushaf} />
        ) : (
          <View className="mb-5"><VisualRiddleCard riddle={currentRiddle} totalCount={VISUAL_RIDDLES_BANK.length} masteredCount={masteredCount} selectedOption={selectedRiddleOpt} onSelectOption={(idx) => { setSelectedRiddleOpt(idx); if (idx === currentRiddle.correctIdx) setMasteredCount((s) => s + 1); }} onNextRiddle={() => { setSelectedRiddleOpt(null); setRiddleIdx((i) => i + 1); }} onOpenInMushaf={openInMushaf} theme={theme} /></View>
        )}
        {!user ? (
          <Pressable onPress={() => router.push('/auth')} style={{ backgroundColor: theme.goldSoftBg, minHeight: 42 }} className="rounded-2xl px-3.5 py-2.5 mb-4 items-center justify-center">
            <Text style={{ color: theme.gold }} className="text-xs font-bold text-center">سجّل بحسابك للمزامنة الكاملة (أو شارك الآن كزائر كريم)</Text>
          </Pressable>
        ) : null}
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border, minHeight: 44 }} className="flex-row items-center rounded-2xl border px-3.5 py-2 gap-2 mb-3">
          <Search size={16} color={theme.textMuted} /><TextInput value={searchQuery} onChangeText={setSearchQuery} placeholder="ابحث في مجالس الصحبة والمسابقات..." placeholderTextColor={theme.textMuted} style={{ color: theme.textPrimary }} className="flex-1 text-xs text-right" />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 6 }} style={{ flexGrow: 0 }} className="mb-3">
          {MAJLIS_CATEGORY_TABS.map((t) => { const active = category === t.id; return (
            <Pressable key={t.id} onPress={() => setCategory(t.id)} style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border, minHeight: 38 }} className="rounded-full border px-4 py-2 justify-center">
              <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-xs font-bold">{t.label}</Text>
            </Pressable>
          ); })}
        </ScrollView>
        <View className="gap-3">
          {filteredRooms.length === 0 ? <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-6 items-center"><Text style={{ color: theme.textMuted }} className="text-xs text-center">لا توجد مجالس في هذا القسم بعد — اضغط «إنشاء مجلس» لبدء مجلسك.</Text></View> : filteredRooms.map((r) => <MajlisRoomCard key={r.id} room={r} isJoined={activeRoomId === r.id} onJoin={(rm) => { void handleJoinRoom(rm); }} theme={theme} />)}
        </View>
        {lastCleanupReason && !activeRoom ? <Text style={{ color: theme.gold }} className="text-[11px] text-center mt-4 font-semibold">حالة الجلسة: {lastCleanupReason}</Text> : null}
      </ScrollView>
      <CreateMajlisModal visible={createOpen} title={newTitle} topic={newTopic} category={newCategory} theme={theme} onChangeTitle={setNewTitle} onChangeTopic={setNewTopic} onChangeCategory={setNewCategory} onSubmit={() => { void handleCreateRoom(); }} onClose={() => setCreateOpen(false)} />
    </SafeAreaView>
  );
}
