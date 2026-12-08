import type { RealtimeChannel } from '@supabase/supabase-js';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  Home,
  Lock,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Send,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  DEFAULT_MAJLIS_ROOMS,
  FacelessSeatAvatar,
  MAJLIS_CATEGORY_TABS,
  QUICK_CHAT_PHRASES,
  VISUAL_RIDDLES_BANK,
  type MajlisCategory,
  type MajlisChatMessage,
  type MajlisRoomItem,
} from '@/components/majalis/MajalisParts';
import { VisualRiddleCard } from '@/components/majalis/VisualRiddleCard';
import { useNafsiTheme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

export default function MajalisTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const role = useAuthStore((s) => s.role);
  const deviceId = useAuthStore((s) => s.deviceId);

  const activeRoomId = usePresenceStore((s) => s.activeRoomId);
  const activeSeatIndex = usePresenceStore((s) => s.activeSeatIndex);
  const connectionStatus = usePresenceStore((s) => s.connectionStatus);
  const onlineCount = usePresenceStore((s) => s.onlineCount);
  const roomParticipants = usePresenceStore((s) => s.roomParticipants);
  const lastHeartbeatAt = usePresenceStore((s) => s.lastHeartbeatAt);
  const lastCleanupReason = usePresenceStore((s) => s.lastCleanupReason);
  const joinRoomPresence = usePresenceStore((s) => s.joinRoomPresence);
  const updateSeatInPresence = usePresenceStore((s) => s.updateSeatInPresence);
  const leaveRoomPresence = usePresenceStore((s) => s.leaveRoomPresence);

  const [category, setCategory] = useState<MajlisCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rooms, setRooms] = useState<MajlisRoomItem[]>(DEFAULT_MAJLIS_ROOMS);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newCategory, setNewCategory] =
    useState<Exclude<MajlisCategory, 'all' | 'my_room'>>('quiz');

  const [chatMessages, setChatMessages] = useState<MajlisChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [lockedSeats, setLockedSeats] = useState<number[]>([]);
  const [lockNotice, setLockNotice] = useState<string | null>(null);

  const [showRiddlesPanel, setShowRiddlesPanel] = useState(true);
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [riddleScore, setRiddleScore] = useState(0);
  const [selectedRiddleOpt, setSelectedRiddleOpt] = useState<number | null>(null);

  const chatChannelRef = useRef<RealtimeChannel | null>(null);
  const effectiveUserId = user?.id ?? `guest-${deviceId || 'local'}`;
  const effectiveName = profile?.displayName ?? 'ضيف نفسي';

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) ?? null,
    [rooms, activeRoomId]
  );

  const canLockSeats =
    role === 'owner' ||
    role === 'moderator' ||
    activeRoom?.ownerId === effectiveUserId;

  useEffect(() => {
    if (!activeRoomId) {
      if (chatChannelRef.current) {
        void supabase.removeChannel(chatChannelRef.current);
        chatChannelRef.current = null;
      }
      setChatMessages([]);
      setLockedSeats([]);
      setLockNotice(null);
      return;
    }

    const ch = supabase.channel(`majlis-chat:${activeRoomId}`);
    chatChannelRef.current = ch;

    ch.on('broadcast', { event: 'chat' }, ({ payload }) => {
      const msg = payload as MajlisChatMessage;
      if (msg && msg.text) {
        setChatMessages((prev) => [...prev.slice(-39), msg]);
      }
    })
      .on('broadcast', { event: 'seat_lock' }, ({ payload }) => {
        const data = payload as { lockedSeats?: number[] };
        if (Array.isArray(data.lockedSeats)) {
          setLockedSeats(data.lockedSeats);
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(ch);
      if (chatChannelRef.current === ch) chatChannelRef.current = null;
    };
  }, [activeRoomId]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim();
    return rooms.filter((room) => {
      if (category === 'my_room' && room.ownerId !== effectiveUserId) return false;
      if (
        category !== 'all' &&
        category !== 'my_room' &&
        room.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return room.titleAr.includes(q) || room.topicAr.includes(q);
    });
  }, [category, effectiveUserId, rooms, searchQuery]);

  const handleJoinRoom = async (room: MajlisRoomItem) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setShowRiddlesPanel(room.category === 'quiz');
    const initialSeat = room.ownerId === effectiveUserId ? 0 : 1;
    await joinRoomPresence({
      roomId: room.id,
      userId: effectiveUserId,
      displayName: effectiveName,
      deviceId: deviceId || 'local-device',
      seatIndex: initialSeat,
    });
  };

  const handleCreateRoom = async () => {
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;
    const created: MajlisRoomItem = {
      id: `majlis-${Date.now().toString(36)}`,
      titleAr: cleanTitle,
      topicAr: newTopic.trim() || 'مجلس شات وألغاز وتدبر هادئ',
      category: newCategory,
      ownerId: effectiveUserId,
      ownerName: effectiveName,
      maxSeats: 7,
    };
    setRooms((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewTitle('');
    setNewTopic('');
    setCategory('my_room');
    await handleJoinRoom(created);
  };

  const handleSendChat = (overrideText?: string) => {
    const text = (overrideText ?? chatInput).trim();
    if (!text || !activeRoomId) return;
    const msg: MajlisChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: effectiveUserId,
      senderName: effectiveName,
      text,
      sentAt: new Date().toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setChatMessages((prev) => [...prev.slice(-39), msg]);
    if (!overrideText) setChatInput('');
    if (chatChannelRef.current) {
      void chatChannelRef.current.send({
        type: 'broadcast',
        event: 'chat',
        payload: msg,
      });
    }
  };

  const handleSeatPress = (seatIdx: number, occupied: boolean) => {
    if (lockedSeats.includes(seatIdx)) {
      if (canLockSeats) {
        const nextLocks = lockedSeats.filter((s) => s !== seatIdx);
        setLockedSeats(nextLocks);
        void chatChannelRef.current?.send({
          type: 'broadcast',
          event: 'seat_lock',
          payload: { lockedSeats: nextLocks },
        });
        setLockNotice(`تم فتح المقعد ${seatIdx}`);
      } else {
        setLockNotice('هذا المقعد مقفل حالياً من المشرف.');
      }
      return;
    }
    if (!occupied) {
      setLockNotice(null);
      void updateSeatInPresence(seatIdx);
    }
  };

  const handleToggleLockNextEmpty = () => {
    if (!canLockSeats) return;
    const candidate = [1, 2, 3, 4, 5, 6].find(
      (idx) =>
        !lockedSeats.includes(idx) &&
        !roomParticipants.some((p) => p.seatIndex === idx)
    );
    const nextLocks = candidate
      ? [...lockedSeats, candidate]
      : [];
    setLockedSeats(nextLocks);
    void chatChannelRef.current?.send({
      type: 'broadcast',
      event: 'seat_lock',
      payload: { lockedSeats: nextLocks },
    });
    setLockNotice(
      candidate
        ? `تم قفل المقعد ${candidate}`
        : 'تم فتح جميع المقاعد المقفلة'
    );
  };

  const currentRiddle =
    VISUAL_RIDDLES_BANK[riddleIdx % VISUAL_RIDDLES_BANK.length];
  const modOccupant = roomParticipants.find((p) => p.seatIndex === 0);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setCreateOpen(true)}
              style={{ backgroundColor: theme.sage }}
              className="flex-row items-center gap-1 rounded-full px-3.5 py-2"
            >
              <Plus size={14} color="#FFFFFF" />
              <Text className="text-white text-xs font-bold">إنشاء مجلس</Text>
            </Pressable>

            <View
              style={{
                backgroundColor:
                  connectionStatus === 'connected'
                    ? theme.sageSoftBg
                    : theme.surfaceElevated,
              }}
              className="flex-row items-center gap-1 rounded-full px-3 py-1.5"
            >
              {connectionStatus === 'connected' ? (
                <Wifi size={13} color={theme.sage} />
              ) : (
                <WifiOff size={13} color={theme.textMuted} />
              )}
              <Text
                style={{
                  color:
                    connectionStatus === 'connected'
                      ? theme.sage
                      : theme.textMuted,
                }}
                className="text-[11px] font-bold"
              >
                {connectionStatus === 'connected'
                  ? `متصل (${onlineCount})`
                  : 'غير منضم'}
              </Text>
            </View>
          </View>

          <Text
            style={{ color: theme.textPrimary }}
            className="text-2xl font-black"
          >
            المجالس
          </Text>
        </View>
        {activeRoom ? (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.sage,
            }}
            className="rounded-3xl border p-4 mb-5"
          >
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-1.5">
                <Pressable
                  onPress={() => void leaveRoomPresence('مغادرة المجلس')}
                  style={{ backgroundColor: theme.coralSoftBg }}
                  className="rounded-xl px-3 py-1.5"
                >
                  <Text style={{ color: theme.coral }} className="text-xs font-bold">
                    مغادرة
                  </Text>
                </Pressable>
                {canLockSeats ? (
                  <Pressable
                    onPress={handleToggleLockNextEmpty}
                    style={{ backgroundColor: theme.surfaceElevated }}
                    className="rounded-xl px-2.5 py-1.5 flex-row items-center gap-1"
                  >
                    <Lock size={12} color={theme.gold} />
                    <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                      قفل/فتح مقعد
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <View className="items-end flex-1 ml-2">
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-base font-black text-right"
                >
                  {activeRoom.titleAr}
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-[11px]">
                  {activeRoom.topicAr}
                </Text>
              </View>
            </View>

            {/* مقعد المشرف + 6 مقاعد شات */}
            <View
              style={{ backgroundColor: theme.surfaceElevated }}
              className="rounded-2xl p-3 items-center my-2"
            >
              <Pressable
                onPress={() => handleSeatPress(0, Boolean(modOccupant))}
                className="items-center gap-1"
              >
                <FacelessSeatAvatar
                  occupied={Boolean(modOccupant)}
                  isModerator
                  isLocked={false}
                  accentColor={theme.gold}
                  bgColor={theme.goldSoftBg}
                />
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold"
                >
                  {modOccupant?.displayName ?? 'مقعد المشرف (متاح)'}
                </Text>
              </Pressable>
            </View>

            <View className="flex-row-reverse flex-wrap justify-between gap-y-2.5 my-2">
              {[1, 2, 3, 4, 5, 6].map((seatIdx) => {
                const occupant = roomParticipants.find(
                  (p) => p.seatIndex === seatIdx
                );
                const isMine = activeSeatIndex === seatIdx;
                const isLocked = lockedSeats.includes(seatIdx);

                return (
                  <Pressable
                    key={seatIdx}
                    onPress={() => handleSeatPress(seatIdx, Boolean(occupant))}
                    className="w-[31%] items-center gap-1"
                  >
                    <FacelessSeatAvatar
                      occupied={Boolean(occupant)}
                      isModerator={false}
                      isLocked={isLocked}
                      accentColor={isMine ? theme.sage : theme.sky}
                      bgColor={theme.sageSoftBg}
                    />
                    <Text
                      numberOfLines={1}
                      style={{
                        color: isLocked
                          ? theme.coral
                          : occupant
                            ? theme.textPrimary
                            : theme.textMuted,
                      }}
                      className="text-[11px] font-bold text-center"
                    >
                      {isLocked
                        ? 'مقفل'
                        : occupant
                          ? occupant.displayName
                          : `مقعد ${seatIdx}`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {lockNotice ? (
              <Text
                style={{ color: theme.gold }}
                className="text-[11px] font-bold text-center mb-2"
              >
                {lockNotice}
              </Text>
            ) : null}

            {/* شات المجلس المنظم (بدون مايك نهائياً) */}
            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              }}
              className="rounded-2xl border p-3 mt-1"
            >
              <View className="flex-row items-center justify-between mb-2">
                <Pressable
                  onPress={() => setShowRiddlesPanel((v) => !v)}
                  style={{ backgroundColor: theme.goldSoftBg }}
                  className="rounded-xl px-2.5 py-1"
                >
                  <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                    {showRiddlesPanel ? 'إخفاء الألغاز' : 'فتح الألغاز المصورة'}
                  </Text>
                </Pressable>
                <View className="flex-row items-center gap-1.5">
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs font-black"
                  >
                    شات المجلس المباشر
                  </Text>
                  <MessageSquare size={14} color={theme.sage} />
                </View>
              </View>

              <View className="gap-1.5 mb-2.5">
                {chatMessages.length === 0 ? (
                  <Text
                    style={{ color: theme.textMuted }}
                    className="text-[11px] text-center py-2"
                  >
                    ابدأ الحديث بالكلمة الطيبة أو اختر عبارة سريعة بالأسفل
                  </Text>
                ) : (
                  chatMessages.slice(-6).map((m) => (
                    <View
                      key={m.id}
                      style={{ backgroundColor: theme.surface }}
                      className="rounded-xl px-3 py-1.5"
                    >
                      <Text
                        style={{ color: theme.sage }}
                        className="text-[10px] font-bold text-right"
                      >
                        {m.senderName} • {m.sentAt}
                      </Text>
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-xs text-right"
                      >
                        {m.text}
                      </Text>
                    </View>
                  ))
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, marginBottom: 8 }}
              >
                {QUICK_CHAT_PHRASES.map((phrase) => (
                  <Pressable
                    key={phrase}
                    onPress={() => handleSendChat(phrase)}
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    }}
                    className="rounded-full border px-2.5 py-1"
                  >
                    <Text
                      style={{ color: theme.textSecondary }}
                      className="text-[10px] font-semibold"
                    >
                      {phrase}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => handleSendChat()}
                  style={{ backgroundColor: theme.sage }}
                  className="w-9 h-9 rounded-xl items-center justify-center"
                >
                  <Send size={15} color="#FFFFFF" />
                </Pressable>
                <TextInput
                  value={chatInput}
                  onChangeText={setChatInput}
                  placeholder="اكتب رسالتك في المجلس..."
                  placeholderTextColor={theme.textMuted}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                  className="flex-1 rounded-xl border px-3 py-2 text-xs text-right"
                />
              </View>
            </View>

            {showRiddlesPanel ? (
              <VisualRiddleCard
                riddle={currentRiddle}
                totalCount={VISUAL_RIDDLES_BANK.length}
                score={riddleScore}
                selectedOption={selectedRiddleOpt}
                onSelectOption={(idx) => {
                  setSelectedRiddleOpt(idx);
                  if (idx === currentRiddle.correctIdx) {
                    setRiddleScore((s) => s + 10);
                    handleSendChat(`أجبت إجابة صحيحة في ${currentRiddle.categoryLabel}!`);
                  }
                }}
                onNextRiddle={() => {
                  setSelectedRiddleOpt(null);
                  setRiddleIdx((i) => i + 1);
                }}
                theme={theme}
              />
            ) : null}

            <Text
              style={{ color: theme.textMuted }}
              className="text-[10px] text-center mt-3"
            >
              حماية الأشباح نشطة (
              {lastHeartbeatAt
                ? new Date(lastHeartbeatAt).toLocaleTimeString('ar-SA')
                : 'نبض مستقر'}
              )
            </Text>
          </View>
        ) : (
          /* عرض الألغاز الفردية فوراً بدون شاشة "استعد" */
          <View className="mb-5">
            <VisualRiddleCard
              riddle={currentRiddle}
              totalCount={VISUAL_RIDDLES_BANK.length}
              score={riddleScore}
              selectedOption={selectedRiddleOpt}
              onSelectOption={(idx) => {
                setSelectedRiddleOpt(idx);
                if (idx === currentRiddle.correctIdx) {
                  setRiddleScore((s) => s + 10);
                }
              }}
              onNextRiddle={() => {
                setSelectedRiddleOpt(null);
                setRiddleIdx((i) => i + 1);
              }}
              theme={theme}
            />
          </View>
        )}

        {!user ? (
          <Pressable
            onPress={() => router.push('/auth')}
            style={{ backgroundColor: theme.goldSoftBg }}
            className="rounded-2xl p-3 mb-4 items-center"
          >
            <Text style={{ color: theme.gold }} className="text-xs font-bold">
              سجّل بحساب جوجل للمزامنة الكاملة (أو شارك الآن بوضع الضيف)
            </Text>
          </Pressable>
        ) : null}

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="flex-row items-center rounded-2xl border px-3.5 py-2 gap-2 mb-3"
        >
          <Search size={16} color={theme.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="ابحث في المجالس والألغاز..."
            placeholderTextColor={theme.textMuted}
            style={{ color: theme.textPrimary }}
            className="flex-1 text-xs text-right"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 6 }}
          className="mb-3"
        >
          {MAJLIS_CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setCategory(tab.id)}
                style={{
                  backgroundColor: active ? theme.sage : theme.surface,
                  borderColor: active ? theme.sage : theme.border,
                }}
                className="rounded-full border px-3.5 py-2"
              >
                <Text
                  style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                  className="text-xs font-bold"
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View className="gap-3">
          {filteredRooms.length === 0 ? (
            <View
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
              }}
              className="rounded-3xl border p-6 items-center"
            >
              <Text
                style={{ color: theme.textMuted }}
                className="text-xs text-center"
              >
                لا توجد مجالس في هذا القسم بعد — اضغط «إنشاء مجلس» لبدء غرفتك.
              </Text>
            </View>
          ) : (
            filteredRooms.map((room) => {
              const isJoined = activeRoomId === room.id;
              return (
                <View
                  key={room.id}
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: isJoined ? theme.sage : theme.border,
                  }}
                  className="rounded-3xl border p-4"
                >
                  <View className="flex-row items-center justify-between mb-1.5">
                    <View
                      style={{ backgroundColor: theme.surfaceElevated }}
                      className="rounded-full px-2.5 py-1 flex-row items-center gap-1"
                    >
                      {room.category === 'quran' ? (
                        <BookOpen size={12} color={theme.sage} />
                      ) : room.category === 'quiz' ? (
                        <Sparkles size={12} color={theme.gold} />
                      ) : (
                        <Home size={12} color={theme.sky} />
                      )}
                      <Text
                        style={{ color: theme.textSecondary }}
                        className="text-[10px] font-bold"
                      >
                        {room.category === 'quran'
                          ? 'قرآن وتلاوة'
                          : room.category === 'quiz'
                            ? 'مسابقات وألغاز'
                            : 'مجلس العائلة'}
                      </Text>
                    </View>

                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-sm font-black text-right flex-1 ml-2"
                    >
                      {room.titleAr}
                    </Text>
                  </View>

                  <Text
                    style={{ color: theme.textSecondary }}
                    className="text-xs text-right leading-5 mb-3"
                  >
                    {room.topicAr}
                  </Text>

                  <View className="flex-row items-center justify-between">
                    <Pressable
                      onPress={() => void handleJoinRoom(room)}
                      style={{
                        backgroundColor: isJoined ? theme.gold : theme.sage,
                      }}
                      className="flex-row items-center gap-1.5 rounded-2xl px-4 py-2"
                    >
                      <Radio size={14} color="#FFFFFF" />
                      <Text className="text-white text-xs font-bold">
                        {isJoined ? 'أنت داخل المجلس' : 'دخول المجلس'}
                      </Text>
                    </Pressable>

                    <Text style={{ color: theme.textMuted }} className="text-[11px]">
                      المشرف: {room.ownerName} • {room.maxSeats} مقاعد
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {lastCleanupReason && !activeRoom ? (
          <Text
            style={{ color: theme.gold }}
            className="text-[11px] text-center mt-4 font-semibold"
          >
            آخر حالة لحماية الأشباح: {lastCleanupReason}
          </Text>
        ) : null}
      </ScrollView>

      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateOpen(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View
            style={{
              backgroundColor: theme.surface,
              borderTopColor: theme.border,
            }}
            className="rounded-t-3xl border-t p-5 gap-3"
          >
            <View className="flex-row items-center justify-between mb-1">
              <Pressable onPress={() => setCreateOpen(false)}>
                <X size={20} color={theme.textPrimary} />
              </Pressable>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-black"
              >
                إنشاء مجلس شات جديد
              </Text>
            </View>

            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="اسم المجلس..."
              placeholderTextColor={theme.textMuted}
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
              }}
              className="rounded-2xl border px-3.5 py-2.5 text-xs text-right"
            />

            <TextInput
              value={newTopic}
              onChangeText={setNewTopic}
              placeholder="وصف مختصر للموضوع..."
              placeholderTextColor={theme.textMuted}
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
              }}
              className="rounded-2xl border px-3.5 py-2.5 text-xs text-right"
            />

            <View className="flex-row-reverse gap-2">
              {(
                [
                  { id: 'quran', label: 'قرآن وتلاوة' },
                  { id: 'quiz', label: 'ألغاز' },
                  { id: 'family', label: 'عائلة' },
                ] as const
              ).map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setNewCategory(c.id)}
                  style={{
                    backgroundColor:
                      newCategory === c.id ? theme.sage : theme.surfaceElevated,
                  }}
                  className="flex-1 rounded-xl py-2.5 items-center"
                >
                  <Text
                    style={{
                      color: newCategory === c.id ? '#FFFFFF' : theme.textPrimary,
                    }}
                    className="text-xs font-bold"
                  >
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => void handleCreateRoom()}
              style={{ backgroundColor: theme.sage }}
              className="rounded-2xl py-3 items-center mt-1"
            >
              <Text className="text-white text-sm font-bold">
                فتح المجلس والانضمام الآن
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
