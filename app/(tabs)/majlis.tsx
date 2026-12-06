import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Radio, RefreshCw, ShieldAlert, Trophy, Users } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useAuthStore } from '../../src/store/useAuthStore';
import { checkDeviceBannedInCloud, supabase } from '../../src/lib/supabase';
import {
  QUESTION_COUNT_OPTIONS,
  QUIZ_CATEGORIES,
  QUIZ_QUESTIONS,
  type QuizCategory,
  type QuizDifficulty,
} from '../../src/data/quizEncyclopediaData';
import {
  fetchSyncedLeaderboard,
  recordArenaMatchResult,
} from '../../src/services/authAccountService';
import {
  type ArenaMode,
  HEARTBEAT_INTERVAL_MS,
  type MajlisMatchState,
  type PublicRoomSummary,
  type QuestionCountChoice,
  ROOM_NAME_SUGGESTIONS,
  createMajlisLobby,
  didUserWinMatch,
  fetchPublicMajalisRooms,
  getArenaClientId,
  joinCloudMajlisRoom,
  leaveCloudMajlisRoom,
  lookupCloudRoom,
  pollMajlisRoomCloud,
  syncMajlisRoomCloud,
} from '../../src/services/majalisArenaService';
import { MajlisLobbyView } from '../../src/components/arena/MajlisLobbyView';
import { MajlisLiveMatchView } from '../../src/components/arena/MajlisLiveMatchView';
import { playNafsiInteraction } from '../../src/services/soundEngine';

type ArenaTab = 'play' | 'leaderboard' | 'bank';
type MatchPhase = 'setup' | 'lobby' | 'playing' | 'result';

const MODE_OPTIONS: { key: ArenaMode; label: string; desc: string }[] = [
  { key: 'solo', label: 'فردي', desc: 'تحدٍّ مباشر فوري' },
  { key: '1v1', label: '1 ضد 1', desc: 'منافسة ثنائية' },
  { key: '2v2', label: '2 ضد 2', desc: 'فريقان ثنائيان' },
  { key: '3v3', label: '3 ضد 3', desc: 'مجلس ثلاثي' },
  { key: '5v5', label: '5 ضد 5', desc: 'مجلس جماعي' },
];

const DIFF_OPTIONS: { key: 'all' | QuizDifficulty; label: string }[] = [
  { key: 'all', label: 'كل المستويات' },
  { key: 'easy', label: 'سهل' },
  { key: 'medium', label: 'متوسط' },
  { key: 'hard', label: 'متقدم' },
];

export default function MajlisTab(): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const qc = useQueryClient();

  const displayName = useAuthStore((s) => s.displayName);
  const storeDeviceId = useAuthStore((s) => s.deviceId);
  const isBanned = useAuthStore((s) => s.isBanned);
  const banReason = useAuthStore((s) => s.banReason);

  const [activeTab, setActiveTab] = useState<ArenaTab>('play');
  const [phase, setPhase] = useState<MatchPhase>('setup');
  const [onlineCount, setOnlineCount] = useState<number>(1);

  const [playerNameInput, setPlayerNameInput] = useState<string>(displayName);
  const [roomNameInput, setRoomNameInput] = useState<string>(ROOM_NAME_SUGGESTIONS[0]);
  const [isPublicRoom, setIsPublicRoom] = useState<boolean>(true);
  const [mode, setMode] = useState<ArenaMode>('solo');
  const [questionCount, setQuestionCount] = useState<QuestionCountChoice>(10);
  const [difficulty, setDifficulty] = useState<'all' | QuizDifficulty>('all');
  const [category, setCategory] = useState<'الكل' | QuizCategory>('الكل');
  const [privateCodeInput, setPrivateCodeInput] = useState<string>('');
  const [sessionAlert, setSessionAlert] = useState<string | null>(null);
  const [matchState, setMatchState] = useState<MajlisMatchState | null>(null);

  const clientIdRef = useRef<string>(storeDeviceId || 'user-self');
  const activeRoomRef = useRef<{ code: string; isMultiplayer: boolean } | null>(null);
  const matchRef = useRef<MajlisMatchState | null>(null);
  matchRef.current = matchState;

  const effectiveNameRef = useRef<string>(displayName);
  effectiveNameRef.current = playerNameInput.trim() || displayName || 'متسابق نفسي';

  useEffect(() => {
    void getArenaClientId().then((cid) => {
      clientIdRef.current = cid;
    });
  }, []);

  const {
    data: publicRooms = [],
    isFetching: roomsLoading,
    refetch: refetchRooms,
  } = useQuery({
    queryKey: ['majlis_public_rooms'],
    queryFn: fetchPublicMajalisRooms,
    refetchInterval: phase === 'setup' ? 20_000 : false,
  });

  const {
    data: leaderData,
    isFetching: leaderLoading,
    refetch: refetchLeader,
  } = useQuery({
    queryKey: ['majlis_leaderboard'],
    queryFn: fetchSyncedLeaderboard,
  });

  useEffect(() => {
    const channel = supabase.channel('nafsi-majlis-global', {
      config: { presence: { key: clientIdRef.current } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const count = Math.max(1, Object.keys(state).length);
        setOnlineCount(count);
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'nafsi_majalis_rooms' },
        () => {
          void qc.invalidateQueries({ queryKey: ['majlis_public_rooms'] });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel.track({
            user: effectiveNameRef.current,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc]);

  useEffect(() => {
    const isInMultiplayer =
      (phase === 'lobby' || phase === 'playing') &&
      Boolean(matchState) &&
      matchState?.mode !== 'solo';

    if (!isInMultiplayer || !matchState) {
      activeRoomRef.current = null;
      return;
    }

    const roomCode = matchState.roomCode;
    activeRoomRef.current = { code: roomCode, isMultiplayer: true };

    const roomChannel = supabase
      .channel(`majlis-room-${roomCode}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'nafsi_majalis_rooms',
          filter: `room_code=eq.${roomCode}`,
        },
        () => {
          const current = matchRef.current;
          if (!current) return;
          void pollMajlisRoomCloud(roomCode, clientIdRef.current, current).then((res) => {
            if (!res) return;
            setMatchState(res.updated);
            if (phase === 'lobby' && res.remoteStatus === 'playing') {
              setPhase('playing');
            }
          });
        }
      )
      .subscribe();

    const heartbeatTimer = setInterval(() => {
      const current = matchRef.current;
      if (!current || current.mode === 'solo') return;
      void syncMajlisRoomCloud(
        current,
        effectiveNameRef.current,
        clientIdRef.current,
        phase === 'playing' ? 'playing' : 'waiting'
      );
    }, HEARTBEAT_INTERVAL_MS);

    const appSub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        void leaveCloudMajlisRoom(roomCode, clientIdRef.current);
      }
    });

    return () => {
      clearInterval(heartbeatTimer);
      appSub.remove();
      void supabase.removeChannel(roomChannel);
    };
  }, [phase, matchState?.roomCode, matchState?.mode]);

  useEffect(() => {
    return () => {
      const active = activeRoomRef.current;
      if (active?.isMultiplayer) {
        void leaveCloudMajlisRoom(active.code, clientIdRef.current);
      }
    };
  }, []);

  const showAlert = useCallback((msg: string) => {
    setSessionAlert(msg);
    setTimeout(() => setSessionAlert(null), 3800);
  }, []);

  const effectiveName = playerNameInput.trim() || displayName || 'متسابق نفسي';

  const verifyNotBanned = async (): Promise<boolean> => {
    if (isBanned) {
      showAlert(banReason || 'هذا الجهاز محظور من دخول المجالس.');
      return false;
    }
    const cid = await getArenaClientId();
    const res = await checkDeviceBannedInCloud(cid);
    if (res.banned) {
      showAlert(res.reason);
      return false;
    }
    return true;
  };

  const handleCreateRoom = async (): Promise<void> => {
    if (!(await verifyNotBanned())) return;
    void playNafsiInteraction('tasbih');

    const lobby = createMajlisLobby({
      mode,
      questionCountTarget: questionCount,
      difficulty,
      category,
      userName: effectiveName,
      roomName: roomNameInput,
      isPublic: mode === 'solo' ? false : isPublicRoom,
      isSpectator: false,
      clientId: clientIdRef.current,
    });

    setMatchState(lobby);
    if (mode === 'solo') {
      setPhase('playing');
      return;
    }

    setPhase('lobby');
    showAlert(
      isPublicRoom
        ? `تم فتح الغرفة العامة «${lobby.roomName}» أونلاين.`
        : `تم إنشاء الغرفة الخاصة برمز: ${lobby.roomCode}`
    );
    void syncMajlisRoomCloud(lobby, effectiveName, clientIdRef.current, 'waiting');
  };

  const handleJoinPublic = async (
    room: PublicRoomSummary,
    asSpectator: boolean
  ): Promise<void> => {
    if (!(await verifyNotBanned())) return;
    void playNafsiInteraction('alert');
    const cid = await getArenaClientId();
    clientIdRef.current = cid;

    const { lobby, remoteStatus } = await joinCloudMajlisRoom({
      roomCode: room.roomCode,
      userName: effectiveName,
      asSpectator,
      clientId: cid,
      fallback: {
        mode: room.mode,
        questionCountTarget: room.questionCount,
        difficulty: room.difficulty,
        category: room.category,
        roomName: room.roomName,
        isPublic: true,
      },
    });
    setMatchState(lobby);
    setPhase(remoteStatus === 'playing' ? 'playing' : 'lobby');
  };

  const handleJoinByCode = async (asSpectator: boolean): Promise<void> => {
    const clean = privateCodeInput.trim().toUpperCase();
    if (clean.length < 3) {
      showAlert('أدخل رمز الغرفة (3 أحرف على الأقل).');
      return;
    }
    if (!(await verifyNotBanned())) return;
    void playNafsiInteraction('alert');
    const cid = await getArenaClientId();
    clientIdRef.current = cid;
    const found = await lookupCloudRoom(clean);

    const { lobby, remoteStatus } = await joinCloudMajlisRoom({
      roomCode: clean,
      userName: effectiveName,
      asSpectator,
      clientId: cid,
      fallback: {
        mode: found?.mode ?? mode,
        questionCountTarget: found?.questionCount ?? questionCount,
        difficulty: found?.difficulty ?? difficulty,
        category: found?.category ?? category,
        roomName: found?.roomName ?? `مجلس ${clean}`,
        isPublic: false,
      },
    });
    setMatchState(lobby);
    setPhase(remoteStatus === 'playing' ? 'playing' : 'lobby');
  };

  const handleLeaveOrAbandon = async (isAbandon: boolean): Promise<void> => {
    const code = matchState?.roomCode;
    const isMulti = matchState?.mode !== 'solo';
    if (isMulti && code) {
      await leaveCloudMajlisRoom(code, clientIdRef.current);
    }
    if (isAbandon) {
      void playNafsiInteraction('wrong');
      await recordArenaMatchResult(0, false);
      showAlert('تمت مغادرة المجلس.');
    } else {
      void playNafsiInteraction('navigate');
    }
    setMatchState(null);
    setPhase('setup');
    void refetchLeader();
    void refetchRooms();
  };

  const handleFinishMatch = async (finalMatch: MajlisMatchState): Promise<void> => {
    const finishedMatch: MajlisMatchState = { ...finalMatch, isFinished: true };
    setMatchState(finishedMatch);
    if (finishedMatch.mode !== 'solo') {
      void syncMajlisRoomCloud(finishedMatch, effectiveName, clientIdRef.current, 'finished');
    }
    setPhase('result');
    void playNafsiInteraction('cycleComplete');

    if (!finishedMatch.isSpectator) {
      const won = didUserWinMatch(finishedMatch);
      await recordArenaMatchResult(finishedMatch.userEarnedPoints, won);
      void refetchLeader();
    }
  };

  const bankQuestions = useMemo(() => {
    return QUIZ_QUESTIONS.filter((q) => {
      const dOk = difficulty === 'all' || q.difficulty === difficulty;
      const cOk = category === 'الكل' || q.category === category;
      return dOk && cOk;
    });
  }, [difficulty, category]);

  const activeBtnText = isDark ? '#050914' : '#FFFFFF';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ padding: 14, paddingBottom: 34, gap: 12 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row-reverse items-center justify-between">
            <View className="flex-row-reverse items-center gap-2">
              <Trophy size={22} color={colors.primary} />
              <Text style={{ color: colors.primary }} className="text-xl font-bold">
                المجالس والمسابقات
              </Text>
            </View>

            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: '#34D399',
                borderWidth: 1,
              }}
              className="flex-row-reverse items-center gap-1.5 px-3 py-1.5 rounded-full"
            >
              <Radio size={13} color="#34D399" />
              <Text style={{ color: '#34D399' }} className="text-xs font-bold">
                {`أونلاين الآن: ${onlineCount}`}
              </Text>
            </View>
          </View>

          {isBanned && (
            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: '#EF4444',
                borderWidth: 1.2,
              }}
              className="rounded-2xl p-3 flex-row-reverse items-center gap-2"
            >
              <ShieldAlert size={18} color="#EF4444" />
              <Text style={{ color: '#EF4444' }} className="text-xs font-bold flex-1 text-right">
                {banReason || 'تم تقييد هذا الجهاز من المجالس المشتركة.'}
              </Text>
            </View>
          )}

          {sessionAlert && (
            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.primary,
                borderWidth: 1,
              }}
              className="rounded-xl p-2.5 items-center"
            >
              <Text style={{ color: colors.primary }} className="text-xs font-bold text-center">
                {sessionAlert}
              </Text>
            </View>
          )}

          <View className="flex-row-reverse gap-2">
            {(
              [
                { key: 'play', label: 'المجالس واللعب' },
                { key: 'leaderboard', label: 'لوحة الصدارة' },
                { key: 'bank', label: 'بنك 100 سؤال' },
              ] as const
            ).map((t) => {
              const active = activeTab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => {
                    void playNafsiInteraction('navigate');
                    setActiveTab(t.key);
                  }}
                  activeOpacity={0.82}
                  style={{
                    backgroundColor: active ? colors.primary : colors.surfaceCard,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: 1,
                  }}
                  className="flex-1 py-2.5 rounded-xl items-center"
                >
                  <Text
                    style={{ color: active ? activeBtnText : colors.textPrimary }}
                    className="text-xs font-bold"
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {activeTab === 'play' && phase === 'setup' && (
            <>
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.secondary,
                  borderWidth: 1.2,
                }}
                className="rounded-3xl p-4 gap-2.5"
              >
                <View className="flex-row items-center justify-between">
                  <TouchableOpacity
                    onPress={() => {
                      void playNafsiInteraction('navigate');
                      void refetchRooms();
                    }}
                    activeOpacity={0.75}
                    className="flex-row-reverse items-center gap-1"
                  >
                    <RefreshCw size={13} color={colors.secondary} />
                    <Text style={{ color: colors.secondary }} className="text-xs font-bold">
                      {roomsLoading ? 'جار التحديث...' : 'تحديث'}
                    </Text>
                  </TouchableOpacity>
                  <View className="flex-row-reverse items-center gap-1.5">
                    <Users size={16} color={colors.secondary} />
                    <Text style={{ color: colors.secondary }} className="text-sm font-bold">
                      الغرف المباشرة أونلاين
                    </Text>
                  </View>
                </View>

                {publicRooms.length === 0 ? (
                  <Text style={{ color: colors.textSecondary }} className="text-xs text-right leading-5">
                    لا توجد غرف عامة مفتوحة في هذه اللحظة؛ يمكنك فتح مجلس جديد أو بدء تحدٍّ فردي فوراً!
                  </Text>
                ) : (
                  publicRooms.map((room) => (
                    <View
                      key={room.roomCode}
                      style={{
                        backgroundColor: colors.surfaceCard,
                        borderColor: colors.border,
                        borderWidth: 1,
                      }}
                      className="rounded-2xl p-3 flex-row items-center justify-between gap-2"
                    >
                      <View className="flex-row gap-1.5">
                        <TouchableOpacity
                          onPress={() => void handleJoinPublic(room, false)}
                          activeOpacity={0.82}
                          style={{ backgroundColor: colors.primary }}
                          className="px-3 py-1.5 rounded-xl"
                        >
                          <Text style={{ color: activeBtnText }} className="text-xs font-bold">
                            لعب
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => void handleJoinPublic(room, true)}
                          activeOpacity={0.82}
                          style={{
                            borderColor: colors.secondary,
                            borderWidth: 1,
                          }}
                          className="px-2.5 py-1.5 rounded-xl"
                        >
                          <Text style={{ color: colors.secondary }} className="text-xs font-bold">
                            مشاهدة
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <View className="flex-1 items-end">
                        <Text style={{ color: colors.textPrimary }} className="text-xs font-bold">
                          {room.roomName}
                        </Text>
                        <Text style={{ color: colors.textSecondary }} className="text-[10.5px]">
                          {`${room.mode} • ${room.playersCount}/${room.maxPlayers} لاعبين • ${room.questionCount} سؤال`}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>

              <View
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1.2,
                }}
                className="rounded-3xl p-4 gap-2.5"
              >
                <Text style={{ color: colors.primary }} className="text-sm font-bold text-right">
                  ابدأ تحدياً جديداً
                </Text>

                <TextInput
                  value={playerNameInput}
                  onChangeText={setPlayerNameInput}
                  placeholder="اسمك في المجلس..."
                  placeholderTextColor={colors.textMuted}
                  style={{
                    backgroundColor: colors.surfaceCard,
                    borderColor: colors.border,
                    borderWidth: 1,
                    color: colors.textPrimary,
                  }}
                  className="rounded-xl px-3 py-2.5 text-xs text-right"
                />

                <Text style={{ color: colors.textPrimary }} className="text-xs font-bold text-right">
                  نمط اللعب:
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}
                >
                  {MODE_OPTIONS.map((m) => {
                    const selected = mode === m.key;
                    return (
                      <TouchableOpacity
                        key={m.key}
                        onPress={() => {
                          void playNafsiInteraction('navigate');
                          setMode(m.key);
                        }}
                        activeOpacity={0.82}
                        style={{
                          backgroundColor: selected ? colors.primary : colors.surfaceCard,
                          borderColor: selected ? colors.primary : colors.border,
                          borderWidth: 1,
                        }}
                        className="rounded-xl px-3 py-2 items-center"
                      >
                        <Text
                          style={{ color: selected ? activeBtnText : colors.textPrimary }}
                          className="text-xs font-bold"
                        >
                          {m.label}
                        </Text>
                        <Text
                          style={{
                            color: selected ? (isDark ? '#1E293B' : '#F1F5F9') : colors.textSecondary,
                          }}
                          className="text-[10px]"
                        >
                          {m.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {mode !== 'solo' && (
                  <>
                    <TextInput
                      value={roomNameInput}
                      onChangeText={setRoomNameInput}
                      placeholder="اسم الغرفة..."
                      placeholderTextColor={colors.textMuted}
                      style={{
                        backgroundColor: colors.surfaceCard,
                        borderColor: colors.border,
                        borderWidth: 1,
                        color: colors.textPrimary,
                      }}
                      className="rounded-xl px-3 py-2.5 text-xs text-right"
                    />
                    <View className="flex-row-reverse gap-2">
                      {[
                        { val: true, label: 'غرفة عامة أونلاين' },
                        { val: false, label: 'غرفة خاصة برمز' },
                      ].map((v) => {
                        const active = isPublicRoom === v.val;
                        return (
                          <TouchableOpacity
                            key={String(v.val)}
                            onPress={() => setIsPublicRoom(v.val)}
                            activeOpacity={0.8}
                            style={{
                              backgroundColor: active ? colors.secondary : colors.surfaceCard,
                              borderColor: active ? colors.secondary : colors.border,
                              borderWidth: 1,
                            }}
                            className="flex-1 py-2 rounded-xl items-center"
                          >
                            <Text
                              style={{ color: active ? activeBtnText : colors.textPrimary }}
                              className="text-[11px] font-bold"
                            >
                              {v.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                )}

                <Text style={{ color: colors.textPrimary }} className="text-xs font-bold text-right">
                  عدد الأسئلة والمستوى:
                </Text>
                <View className="flex-row-reverse gap-1.5">
                  {QUESTION_COUNT_OPTIONS.map((cnt) => {
                    const active = questionCount === cnt;
                    return (
                      <TouchableOpacity
                        key={`cnt-${cnt}`}
                        onPress={() => setQuestionCount(cnt)}
                        activeOpacity={0.8}
                        style={{
                          backgroundColor: active ? '#2DD4BF' : colors.surfaceCard,
                          borderColor: active ? '#2DD4BF' : colors.border,
                          borderWidth: 1,
                        }}
                        className="flex-1 py-2 rounded-xl items-center"
                      >
                        <Text
                          style={{ color: active ? '#050914' : colors.textPrimary }}
                          className="text-[11px] font-bold"
                        >
                          {`${cnt} س`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}
                >
                  {DIFF_OPTIONS.map((d) => {
                    const active = difficulty === d.key;
                    return (
                      <TouchableOpacity
                        key={d.key}
                        onPress={() => setDifficulty(d.key)}
                        style={{
                          backgroundColor: active ? colors.secondary : colors.surfaceCard,
                          borderColor: active ? colors.secondary : colors.border,
                          borderWidth: 1,
                        }}
                        className="px-3 py-1.5 rounded-xl"
                      >
                        <Text
                          style={{ color: active ? activeBtnText : colors.textPrimary }}
                          className="text-[11px] font-bold"
                        >
                          {d.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  {QUIZ_CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setCategory(cat)}
                        style={{
                          backgroundColor: active ? '#A78BFA' : colors.surfaceCard,
                          borderColor: active ? '#A78BFA' : colors.border,
                          borderWidth: 1,
                        }}
                        className="px-3 py-1.5 rounded-xl"
                      >
                        <Text
                          style={{ color: active ? '#050914' : colors.textPrimary }}
                          className="text-[11px] font-bold"
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <TouchableOpacity
                  onPress={() => void handleCreateRoom()}
                  activeOpacity={0.85}
                  style={{ backgroundColor: colors.primary }}
                  className="py-3.5 rounded-2xl items-center mt-1"
                >
                  <Text style={{ color: activeBtnText }} className="text-sm font-bold">
                    {mode === 'solo'
                      ? 'ابدأ التحدي الفردي الآن'
                      : isPublicRoom
                        ? 'فتح غرفة عامة أونلاين'
                        : 'إنشاء غرفة خاصة برمز'}
                  </Text>
                </TouchableOpacity>

                <View
                  style={{
                    backgroundColor: colors.surfaceCard,
                    borderColor: colors.border,
                    borderWidth: 1,
                  }}
                  className="rounded-2xl p-3 mt-1"
                >
                  <Text style={{ color: colors.textSecondary }} className="text-[11px] font-bold text-right mb-2">
                    أو انضم لغرفة خاصة برمز الدعوة:
                  </Text>
                  <View className="flex-row gap-2 items-center">
                    <TouchableOpacity
                      onPress={() => void handleJoinByCode(false)}
                      style={{ backgroundColor: colors.secondary }}
                      className="px-3 py-2 rounded-xl"
                    >
                      <Text style={{ color: activeBtnText }} className="text-xs font-bold">
                        دخول
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => void handleJoinByCode(true)}
                      style={{ borderColor: colors.primary, borderWidth: 1 }}
                      className="px-2.5 py-2 rounded-xl"
                    >
                      <Text style={{ color: colors.primary }} className="text-xs font-bold">
                        مشاهدة
                      </Text>
                    </TouchableOpacity>
                    <TextInput
                      value={privateCodeInput}
                      onChangeText={setPrivateCodeInput}
                      placeholder="رمز الغرفة..."
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="characters"
                      style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderWidth: 1,
                        color: colors.textPrimary,
                      }}
                      className="flex-1 rounded-xl px-3 py-2 text-xs text-right"
                    />
                  </View>
                </View>
              </View>
            </>
          )}

          {activeTab === 'play' && phase === 'lobby' && matchState && (
            <MajlisLobbyView
              lobby={matchState}
              userName={effectiveName}
              onUpdateLobby={(next) => {
                setMatchState(next);
                void syncMajlisRoomCloud(next, effectiveName, clientIdRef.current, 'waiting');
              }}
              onStartMatch={() => {
                void syncMajlisRoomCloud(matchState, effectiveName, clientIdRef.current, 'playing');
                setPhase('playing');
              }}
              onLeaveLobby={() => void handleLeaveOrAbandon(false)}
            />
          )}

          {activeTab === 'play' && phase === 'playing' && matchState && (
            <MajlisLiveMatchView
              match={matchState}
              userName={effectiveName}
              onUpdateMatch={(next) => {
                setMatchState(next);
                if (next.mode !== 'solo') {
                  void syncMajlisRoomCloud(
                    next,
                    effectiveName,
                    clientIdRef.current,
                    next.isFinished ? 'finished' : 'playing'
                  );
                }
              }}
              onFinishMatch={(done) => void handleFinishMatch(done)}
              onAbandonMatch={() => void handleLeaveOrAbandon(true)}
              onExitSpectator={() => void handleLeaveOrAbandon(false)}
            />
          )}

          {activeTab === 'play' && phase === 'result' && matchState && (
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.primary,
                borderWidth: 1.4,
              }}
              className="rounded-3xl p-5 items-center gap-2"
            >
              <Text style={{ color: colors.primary }} className="text-lg font-bold text-center">
                {matchState.isSpectator
                  ? 'انتهى المجلس المباشر'
                  : matchState.mode === 'solo'
                    ? 'اكتمل التحدي الفردي بنجاح'
                    : didUserWinMatch(matchState)
                      ? 'انتصار فريقك بحمد الله'
                      : 'منافسة طيبة وحصيلة علمية وافرة'}
              </Text>
              {!matchState.isSpectator && (
                <Text style={{ color: colors.textPrimary }} className="text-sm text-center">
                  {`إجاباتك الصحيحة: ${matchState.userCorrectCount} من ${matchState.questions.length} • النقاط: +${matchState.userEarnedPoints}`}
                </Text>
              )}
              <TouchableOpacity
                onPress={() => {
                  void playNafsiInteraction('navigate');
                  setMatchState(null);
                  setPhase('setup');
                }}
                activeOpacity={0.85}
                style={{ backgroundColor: colors.primary }}
                className="w-full py-3 rounded-2xl items-center mt-2"
              >
                <Text style={{ color: activeBtnText }} className="text-sm font-bold">
                  العودة إلى قائمة المجالس
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {activeTab === 'leaderboard' && (
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="rounded-3xl p-4 gap-2"
            >
              <View className="flex-row items-center justify-between mb-1">
                <TouchableOpacity onPress={() => void refetchLeader()}>
                  <Text style={{ color: colors.primary }} className="text-xs font-bold">
                    تحديث
                  </Text>
                </TouchableOpacity>
                <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                  {`لوحة الصدارة (${leaderData?.source === 'cloud' ? 'سحابي' : 'محلي'})`}
                </Text>
              </View>
              {leaderLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (leaderData?.entries ?? []).length === 0 ? (
                <Text style={{ color: colors.textSecondary }} className="text-xs text-center py-4">
                  كن أول المتصدرين ببدء جولة مسابقات الآن!
                </Text>
              ) : (
                (leaderData?.entries ?? []).map((entry, idx) => (
                  <View
                    key={`${entry.id}-${idx}`}
                    style={{
                      backgroundColor: entry.isCurrentUser ? colors.surfaceCard : colors.background,
                      borderColor: entry.isCurrentUser ? colors.primary : colors.border,
                      borderWidth: 1,
                    }}
                    className="rounded-2xl p-3 flex-row items-center justify-between"
                  >
                    <Text style={{ color: colors.primary }} className="text-xs font-bold">
                      {`${entry.totalPoints} نقطة`}
                    </Text>
                    <View className="items-end">
                      <Text style={{ color: colors.textPrimary }} className="text-xs font-bold">
                        {`${idx + 1}. ${entry.displayName}`}
                      </Text>
                      <Text style={{ color: colors.textSecondary }} className="text-[10.5px]">
                        {`${entry.rankTitle} • انتصارات: ${entry.gamesWon}`}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'bank' && (
            <View className="gap-2.5">
              <Text style={{ color: colors.textSecondary }} className="text-xs font-bold text-right">
                {`إجمالي الأسئلة الموثقة: ${bankQuestions.length} من 100 سؤال`}
              </Text>
              {bankQuestions.map((q) => (
                <View
                  key={q.id}
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1,
                  }}
                  className="rounded-2xl p-3.5 items-end gap-1"
                >
                  <Text style={{ color: colors.secondary }} className="text-[11px] font-bold">
                    {`${q.category} • +${q.points} نقطة`}
                  </Text>
                  <Text style={{ color: colors.textPrimary }} className="text-xs font-bold text-right leading-5">
                    {q.question}
                  </Text>
                  <Text style={{ color: colors.primary }} className="text-xs font-bold text-right">
                    {`الإجابة: ${q.options[q.correctIndex]}`}
                  </Text>
                  <Text style={{ color: colors.textSecondary }} className="text-[11px] text-right leading-4">
                    {q.explanation}
                  </Text>
                  <Text style={{ color: colors.textMuted }} className="text-[10.5px] text-right">
                    {q.sourceRef}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
