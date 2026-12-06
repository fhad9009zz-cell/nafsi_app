import React, { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import {
  QUESTION_COUNT_OPTIONS,
  QUIZ_CATEGORIES,
  QUIZ_QUESTIONS,
  QuizCategory,
  QuizDifficulty,
} from '../data/quizEncyclopediaData';
import {
  LeaderboardEntry,
  UserAccountSession,
  fetchSyncedLeaderboard,
  loadAccountSession,
  recordArenaMatchResult,
} from '../services/authAccountService';
import {
  ArenaMode,
  MajlisMatchState,
  PublicRoomSummary,
  QuestionCountChoice,
  ROOM_NAME_SUGGESTIONS,
  createMajlisLobby,
  didUserWinMatch,
  fetchPublicMajalisRooms,
  getArenaClientId,
  joinCloudMajlisRoom,
  lookupCloudRoom,
  pollMajlisRoomCloud,
  syncMajlisRoomCloud,
} from '../services/majalisArenaService';
import { AccountAuthModal } from '../components/AccountAuthModal';
import { MajlisLobbyView } from '../components/arena/MajlisLobbyView';
import { MajlisLiveMatchView } from '../components/arena/MajlisLiveMatchView';
import { playSoftFeedback } from '../utils/soundEffects';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

type ArenaTab = 'play' | 'leaderboard' | 'bank';
type MatchPhase = 'setup' | 'lobby' | 'playing' | 'result';

const MODE_OPTIONS: { key: ArenaMode; label: string; desc: string }[] = [
  { key: 'solo', label: 'فردي', desc: 'تدريب معرفة' },
  { key: '1v1', label: '1 ضد 1', desc: 'منافسة ثنائية' },
  { key: '2v2', label: '2 ضد 2', desc: 'فريقان ثنائيان' },
  { key: '3v3', label: '3 ضد 3', desc: 'مجلس ثلاثي' },
  { key: '5v5', label: '5 ضد 5', desc: 'مجلس جماعي' },
];

const DIFF_OPTIONS: { key: 'all' | QuizDifficulty; label: string }[] = [
  { key: 'all', label: 'كل المستويات' },
  { key: 'easy', label: 'سهل (10)' },
  { key: 'medium', label: 'متوسط (20)' },
  { key: 'hard', label: 'متقدم (35)' },
];

export const ArenaScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [activeTab, setActiveTab] = useState<ArenaTab>('play');
  const [phase, setPhase] = useState<MatchPhase>('setup');
  const [session, setSession] = useState<UserAccountSession | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);

  const [playerNameInput, setPlayerNameInput] = useState<string>('');
  const [roomNameInput, setRoomNameInput] = useState<string>(ROOM_NAME_SUGGESTIONS[0]);
  const [isPublicRoom, setIsPublicRoom] = useState<boolean>(true);
  const [mode, setMode] = useState<ArenaMode>('2v2');
  const [questionCount, setQuestionCount] = useState<QuestionCountChoice>(10);
  const [difficulty, setDifficulty] = useState<'all' | QuizDifficulty>('all');
  const [category, setCategory] = useState<'الكل' | QuizCategory>('الكل');
  const [privateCodeInput, setPrivateCodeInput] = useState<string>('');
  const [sessionAlert, setSessionAlert] = useState<string | null>(null);
  const arenaClientIdRef = useRef<string>('user-self');
  const [keyboardHeight, setKeyboardHeight] = useState<number>(0);

  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [matchState, setMatchState] = useState<MajlisMatchState | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderSource, setLeaderSource] = useState<'cloud' | 'local'>('local');
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);

  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const lastChatBottomYRef = useRef<number>(0);
  const alertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollChatAboveKeyboard = useCallback((chatBottomY: number, kbHeight: number): void => {
    const targetBottom = chatBottomY > 0 ? chatBottomY : lastChatBottomYRef.current;
    if (!scrollRef.current || targetBottom <= 0) {
      return;
    }
    const effectiveKb = kbHeight > 0 ? kbHeight : 320;
    const offset = Math.max(0, targetBottom - effectiveKb + 36);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: offset, animated: true });
    });
  }, []);

  const resetScrollAfterChat = useCallback((): void => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const h = e.endCoordinates?.height ?? 0;
      setKeyboardHeight(h);
      if (lastChatBottomYRef.current > 0) {
        scrollChatAboveKeyboard(lastChatBottomYRef.current, h);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      resetScrollAfterChat();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [resetScrollAfterChat, scrollChatAboveKeyboard]);

  const pushSessionAlert = useCallback((msg: string): void => {
    if (alertTimerRef.current) {
      clearTimeout(alertTimerRef.current);
    }
    setSessionAlert(msg);
    alertTimerRef.current = setTimeout(() => {
      setSessionAlert(null);
      alertTimerRef.current = null;
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (alertTimerRef.current) {
        clearTimeout(alertTimerRef.current);
      }
    };
  }, []);

  const refreshAll = useCallback(async (): Promise<void> => {
    setIsLoadingData(true);
    try {
      const [loadedSession, boardRes, rooms] = await Promise.all([
        loadAccountSession(),
        fetchSyncedLeaderboard(),
        fetchPublicMajalisRooms(),
      ]);
      setSession(loadedSession);
      if (loadedSession?.displayName) {
        setPlayerNameInput((prev) => prev || loadedSession.displayName);
      }
      setLeaderboard(boardRes.entries);
      setLeaderSource(boardRes.source);
      setPublicRooms(rooms);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void getArenaClientId().then((cid) => {
      arenaClientIdRef.current = cid;
    });
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if ((phase !== 'lobby' && phase !== 'playing') || !matchState || matchState.mode === 'solo') {
      return;
    }
    const timer = setInterval(() => {
      void (async () => {
        const res = await pollMajlisRoomCloud(
          matchState.roomCode,
          arenaClientIdRef.current,
          matchState
        );
        if (!res) return;
        setMatchState(res.updated);
        if (phase === 'lobby' && res.remoteStatus === 'playing') {
          setPhase('playing');
        }
      })();
    }, 2200);
    return () => clearInterval(timer);
  }, [phase, matchState]);

  const effectiveUserName = playerNameInput.trim() || session?.displayName || 'متسابق نفسي';

  const handleJoinPublicRoom = async (room: PublicRoomSummary, asSpectator: boolean): Promise<void> => {
    void playSoftFeedback('alert');
    const cid = await getArenaClientId();
    arenaClientIdRef.current = cid;
    const { lobby, remoteStatus } = await joinCloudMajlisRoom({
      roomCode: room.roomCode,
      userName: effectiveUserName,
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
    pushSessionAlert(
      lobby.isSpectator
        ? `انضممت إلى «${room.roomName}» كزائر مشاهد.`
        : `دخلت «${room.roomName}» كلاعب أونلاين — اضغط استعد للبدء.`
    );
  };

  const handleCreateNewRoom = (): void => {
    void playSoftFeedback('alert');
    const lobby = createMajlisLobby({
      mode,
      questionCountTarget: questionCount,
      difficulty,
      category,
      userName: effectiveUserName,
      roomName: roomNameInput,
      isPublic: isPublicRoom,
      isSpectator: false,
      clientId: arenaClientIdRef.current,
    });
    setMatchState(lobby);
    setPhase('lobby');
    pushSessionAlert(
      isPublicRoom
        ? `تم فتح الغرفة العامة «${lobby.roomName}» للجميع.`
        : `تم إنشاء الغرفة الخاصة برمز: ${lobby.roomCode}.`
    );
    void syncMajlisRoomCloud(lobby, effectiveUserName, arenaClientIdRef.current, 'waiting');
  };

  const handleJoinByPrivateCode = async (asSpectator: boolean): Promise<void> => {
    const clean = privateCodeInput.trim().toUpperCase();
    if (clean.length < 3) {
      pushSessionAlert('يرجى كتابة رمز الغرفة (3 أحرف على الأقل).');
      return;
    }
    void playSoftFeedback('alert');
    const cid = await getArenaClientId();
    arenaClientIdRef.current = cid;
    const found = await lookupCloudRoom(clean);
    const { lobby, remoteStatus } = await joinCloudMajlisRoom({
      roomCode: clean,
      userName: effectiveUserName,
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
    pushSessionAlert(
      lobby.isSpectator ? `دخلت الغرفة ${clean} بوضع المشاهدة.` : `انضممت إلى الغرفة ${clean} كلاعب أونلاين.`
    );
  };

  const handleStartLiveMatch = (): void => {
    if (!matchState) {
      return;
    }
    void playSoftFeedback('alert');
    pushSessionAlert(`بدأت الجلسة الآن (${matchState.questions.length} سؤالا)`);
    void syncMajlisRoomCloud(matchState, effectiveUserName, arenaClientIdRef.current, 'playing');
    setPhase('playing');
  };

  const handleFinishMatch = async (finalMatch: MajlisMatchState): Promise<void> => {
    const finishedMatch: MajlisMatchState = { ...finalMatch, isFinished: true };
    setMatchState(finishedMatch);
    void syncMajlisRoomCloud(finishedMatch, effectiveUserName, arenaClientIdRef.current, 'finished');
    setPhase('result');
    void playSoftFeedback('success');

    if (!finishedMatch.isSpectator) {
      const didWin = didUserWinMatch(finishedMatch);
      const updated = await recordArenaMatchResult(finishedMatch.userEarnedPoints, didWin);
      setSession(updated);
      void refreshAll();
    }
  };

  const handleAbandonMatch = async (): Promise<void> => {
    void playSoftFeedback('wrong');
    const updated = await recordArenaMatchResult(0, false);
    setSession(updated);
    setMatchState(null);
    setPhase('setup');
    pushSessionAlert('تم تسجيل انسحابك كخسارة تلقائيا في السجل.');
    void refreshAll();
  };

  const bankQuestions = useMemo(() => {
    return QUIZ_QUESTIONS.filter((q) => {
      const dOk = difficulty === 'all' || q.difficulty === difficulty;
      const cOk = category === 'الكل' || q.category === category;
      return dOk && cOk;
    });
  }, [difficulty, category]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 24 : 0}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.scrollFlex}
        contentContainerStyle={[
          styles.content,
          {
            padding: moderateScale(14),
            paddingBottom: Math.max(40, keyboardHeight + 28),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {sessionAlert && (
          <View style={[styles.alertBanner, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}>
            <Text style={[styles.alertBannerText, { color: colors.primary }]}>{sessionAlert}</Text>
          </View>
        )}

        <View style={[styles.accountBar, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
          <TouchableOpacity
            style={[styles.accountBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}
            onPress={() => setIsAuthOpen(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.accountBtnText, { color: colors.primary }]}>
              {session ? 'إدارة الحساب' : 'تسجيل الدخول'}
            </Text>
          </TouchableOpacity>
          <View style={styles.accountMeta}>
            <Text style={[styles.accountName, { color: colors.textPrimary }]}>
              {`${effectiveUserName} • ${session?.rankTitle ?? 'طالب معرفة'}`}
            </Text>
            <Text style={[styles.accountSub, { color: colors.textSecondary }]}>
              {`النقاط: ${session?.totalPoints ?? 0} • انتصارات: ${session?.gamesWon ?? 0} • 100 سؤال`}
            </Text>
          </View>
        </View>

        <View style={styles.tabsRow}>
          {[
            { key: 'play' as ArenaTab, label: 'الغرف والمجالس' },
            { key: 'leaderboard' as ArenaTab, label: 'لوحة الصدارة' },
            { key: 'bank' as ArenaTab, label: 'بنك الـ 100 سؤال' },
          ].map((t) => {
            const active = activeTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[
                  styles.tabBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceCard,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setActiveTab(t.key)}
                activeOpacity={0.82}
              >
                <Text style={[styles.tabText, { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeTab === 'play' && phase === 'setup' && (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.secondary }]}>
              <View style={styles.boardHeader}>
                <TouchableOpacity onPress={() => void refreshAll()} activeOpacity={0.75}>
                  <Text style={[styles.refreshLink, { color: colors.secondary }]}>تحديث</Text>
                </TouchableOpacity>
                <Text style={[styles.sectionTitle, { color: colors.secondary }]}>
                  الغرف العامة المباشرة (دون رمز)
                </Text>
              </View>

              {publicRooms.map((room) => (
                <View
                  key={room.roomCode}
                  style={[styles.publicRoomRow, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
                >
                  <View style={styles.roomActionsCol}>
                    <TouchableOpacity
                      style={[styles.roomJoinBtn, { backgroundColor: colors.primary }]}
                      onPress={() => void handleJoinPublicRoom(room, false)}
                      activeOpacity={0.82}
                    >
                      <Text style={[styles.roomBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                        لعب
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.roomWatchBtn, { borderColor: colors.secondary, backgroundColor: colors.surface }]}
                      onPress={() => void handleJoinPublicRoom(room, true)}
                      activeOpacity={0.82}
                    >
                      <Text style={[styles.roomBtnText, { color: colors.secondary }]}>مشاهدة</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.roomInfoCol}>
                    <Text style={[styles.publicRoomName, { color: colors.textPrimary }]}>{room.roomName}</Text>
                    <Text style={[styles.publicRoomMeta, { color: colors.textSecondary }]}>
                      {`${room.mode} • ${room.questionCount} سؤال • ${room.playersCount}/${room.maxPlayers} لاعبين • ${room.spectatorsCount} مشاهد`}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>إنشاء مجلس جديد</Text>

              <TextInput
                value={playerNameInput}
                onChangeText={setPlayerNameInput}
                placeholder="اختر اسمك داخل المجلس..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.surfaceCard, borderColor: colors.border, color: colors.textPrimary }]}
                textAlign="right"
              />

              <TextInput
                value={roomNameInput}
                onChangeText={setRoomNameInput}
                placeholder="اسم الغرفة..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.surfaceCard, borderColor: colors.border, color: colors.textPrimary }]}
                textAlign="right"
              />

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow} keyboardShouldPersistTaps="handled">
                {ROOM_NAME_SUGGESTIONS.map((nameSug) => {
                  const picked = roomNameInput === nameSug;
                  return (
                    <TouchableOpacity
                      key={nameSug}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: picked ? colors.primary : colors.surfaceCard,
                          borderColor: picked ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setRoomNameInput(nameSug)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, { color: picked ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                        {nameSug}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.visibilityRow}>
                {[
                  { val: true, label: 'غرفة عامة (مفتوحة للجميع)' },
                  { val: false, label: 'غرفة خاصة (برمز دعوة)' },
                ].map((v) => {
                  const active = isPublicRoom === v.val;
                  return (
                    <TouchableOpacity
                      key={String(v.val)}
                      style={[
                        styles.visBtn,
                        {
                          backgroundColor: active ? colors.secondary : colors.surfaceCard,
                          borderColor: active ? colors.secondary : colors.border,
                        },
                      ]}
                      onPress={() => setIsPublicRoom(v.val)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                        {v.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.subTitle, { color: colors.textPrimary }]}>نمط اللعب:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow} keyboardShouldPersistTaps="handled">
                {MODE_OPTIONS.map((m) => {
                  const selected = mode === m.key;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      style={[
                        styles.modePill,
                        {
                          backgroundColor: selected ? colors.primary : colors.surfaceCard,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setMode(m.key)}
                      activeOpacity={0.82}
                    >
                      <Text style={[styles.modeLabel, { color: selected ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                        {m.label}
                      </Text>
                      <Text style={[styles.modeDesc, { color: selected ? (isDark ? '#1E293B' : '#F1F5F9') : colors.textSecondary }]}>
                        {m.desc}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[styles.subTitle, { color: colors.textPrimary }]}>عدد الأسئلة:</Text>
              <View style={styles.countRow}>
                {QUESTION_COUNT_OPTIONS.map((cnt) => {
                  const active = questionCount === cnt;
                  return (
                    <TouchableOpacity
                      key={`cnt-${cnt}`}
                      style={[
                        styles.countChip,
                        {
                          backgroundColor: active ? colors.sectionAccents.tahseen : colors.surfaceCard,
                          borderColor: active ? colors.sectionAccents.tahseen : colors.border,
                        },
                      ]}
                      onPress={() => setQuestionCount(cnt)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                        {`${cnt} سؤال`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.subTitle, { color: colors.textPrimary }]}>الصعوبة والمجال:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow} keyboardShouldPersistTaps="handled">
                {DIFF_OPTIONS.map((d) => {
                  const active = difficulty === d.key;
                  return (
                    <TouchableOpacity
                      key={d.key}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.secondary : colors.surfaceCard,
                          borderColor: active ? colors.secondary : colors.border,
                        },
                      ]}
                      onPress={() => setDifficulty(d.key)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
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
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.sectionAccents.tasbih : colors.surfaceCard,
                          borderColor: active ? colors.sectionAccents.tasbih : colors.border,
                        },
                      ]}
                      onPress={() => setCategory(cat)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary }]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <TouchableOpacity
                style={[styles.startBtn, { backgroundColor: colors.primary }]}
                onPress={handleCreateNewRoom}
                activeOpacity={0.85}
              >
                <Text style={[styles.startBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                  {isPublicRoom ? 'إنشاء وفتح الغرفة العامة' : 'إنشاء غرفة خاصة برمز'}
                </Text>
              </TouchableOpacity>

              <View style={[styles.joinBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
                <Text style={[styles.joinTitle, { color: colors.textSecondary }]}>دخول غرفة خاصة برمز:</Text>
                <View style={styles.joinRow}>
                  <TouchableOpacity
                    style={[styles.joinSmallBtn, { backgroundColor: colors.secondary }]}
                    onPress={() => void handleJoinByPrivateCode(false)}
                    activeOpacity={0.82}
                  >
                    <Text style={[styles.roomBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>لعب</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.joinSmallBtnOutline, { borderColor: colors.primary }]}
                    onPress={() => void handleJoinByPrivateCode(true)}
                    activeOpacity={0.82}
                  >
                    <Text style={[styles.roomBtnText, { color: colors.primary }]}>مشاهدة</Text>
                  </TouchableOpacity>
                  <TextInput
                    value={privateCodeInput}
                    onChangeText={setPrivateCodeInput}
                    placeholder="الرمز..."
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="characters"
                    style={[styles.codeInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                    textAlign="right"
                  />
                </View>
              </View>
            </View>
          </>
        )}

        {activeTab === 'play' && phase === 'lobby' && matchState && (
          <MajlisLobbyView
            lobby={matchState}
            userName={effectiveUserName}
            onUpdateLobby={(next) => {
              setMatchState(next);
              void syncMajlisRoomCloud(next, effectiveUserName, arenaClientIdRef.current, 'waiting');
            }}
            onStartMatch={handleStartLiveMatch}
            onLeaveLobby={() => {
              setMatchState(null);
              setPhase('setup');
            }}
            onChatFocus={(bottomY) => {
              lastChatBottomYRef.current = bottomY;
              scrollChatAboveKeyboard(bottomY, keyboardHeight);
            }}
            onChatSendOrBlur={resetScrollAfterChat}
          />
        )}

        {activeTab === 'play' && phase === 'playing' && matchState && (
          <MajlisLiveMatchView
            match={matchState}
            userName={effectiveUserName}
            onUpdateMatch={(next) => {
              setMatchState(next);
              void syncMajlisRoomCloud(next, effectiveUserName, arenaClientIdRef.current, next.isFinished ? 'finished' : 'playing');
            }}
            onFinishMatch={(done) => void handleFinishMatch(done)}
            onAbandonMatch={() => void handleAbandonMatch()}
            onExitSpectator={() => {
              setMatchState(null);
              setPhase('setup');
            }}
            onChatFocus={(bottomY) => {
              lastChatBottomYRef.current = bottomY;
              scrollChatAboveKeyboard(bottomY, keyboardHeight);
            }}
            onChatSendOrBlur={resetScrollAfterChat}
          />
        )}

        {activeTab === 'play' && phase === 'result' && matchState && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
            <Text style={[styles.resultTitle, { color: colors.primary }]}>
              {matchState.isSpectator
                ? 'انتهى المجلس المباشر'
                : matchState.mode === 'solo'
                  ? 'اكتمل التدريب بنجاح'
                  : didUserWinMatch(matchState) ? 'انتصار فريقك بحمد الله' : matchState.teamAScore === matchState.teamBScore ? 'تعادل مشرف ومنافسة طيبة' : 'منافسة طيبة وحصيلة علمية وافرة'}
            </Text>
            {!matchState.isSpectator && (
              <Text style={[styles.resultSummary, { color: colors.textPrimary }]}>
                {`إجاباتك الصحيحة: ${matchState.userCorrectCount} من ${matchState.questions.length} • النقاط: +${matchState.userEarnedPoints}`}
              </Text>
            )}
            {matchState.mode !== 'solo' && (
              <Text style={[styles.resultSummary, { color: colors.textSecondary }]}>
                {`النتيجة — فريق اليقين: ${matchState.teamAScore} | فريق الهمة: ${matchState.teamBScore}`}
              </Text>
            )}
            <TouchableOpacity
              style={[styles.startBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
          void triggerNafsiSoundAndHaptic("tap", "arena");
                setMatchState(null);
                setPhase('setup');
              }}
              activeOpacity={0.85}
            >
              <Text style={[styles.startBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                العودة إلى قائمة المجالس
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'leaderboard' && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.boardHeader}>
              <TouchableOpacity onPress={() => void refreshAll()} activeOpacity={0.75}>
                <Text style={[styles.refreshLink, { color: colors.primary }]}>تحديث</Text>
              </TouchableOpacity>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                {`لوحة الصدارة (${leaderSource === 'cloud' ? 'سحابي' : 'محلي'})`}
              </Text>
            </View>
            {isLoadingData ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              leaderboard.map((entry, idx) => (
                <View
                  key={`${entry.id}-${idx}`}
                  style={[
                    styles.leaderRow,
                    {
                      backgroundColor: entry.isCurrentUser ? colors.surfaceCard : colors.background,
                      borderColor: entry.isCurrentUser ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.leaderPoints, { color: colors.primary }]}>{`${entry.totalPoints} نقطة`}</Text>
                  <View style={styles.leaderNameCol}>
                    <Text style={[styles.leaderName, { color: colors.textPrimary }]}>
                      {`${idx + 1}. ${entry.displayName}`}
                    </Text>
                    <Text style={[styles.leaderRank, { color: colors.textSecondary }]}>
                      {`${entry.rankTitle} • انتصارات: ${entry.gamesWon}`}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'bank' && (
          <View>
            <Text style={[styles.bankCounter, { color: colors.textSecondary }]}>
              {`إجمالي الأسئلة: ${bankQuestions.length} من 100 سؤال موثق`}
            </Text>
            {bankQuestions.map((q) => (
              <View key={q.id} style={[styles.bankCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.bankMeta, { color: colors.secondary }]}>
                  {`${q.category} • +${q.points} نقطة`}
                </Text>
                <Text style={[styles.bankQ, { color: colors.textPrimary }]}>{q.question}</Text>
                <Text style={[styles.bankAns, { color: colors.primary }]}>{`الإجابة: ${q.options[q.correctIndex]}`}</Text>
                <Text style={[styles.bankExp, { color: colors.textSecondary }]}>{q.explanation}</Text>
                <Text style={[styles.bankRef, { color: colors.textMuted }]}>{q.sourceRef}</Text>
              </View>
            ))}
          </View>
        )}

        <AccountAuthModal
          visible={isAuthOpen}
          session={session}
          onSessionChange={(next) => {
            setSession(next);
            void refreshAll();
          }}
          onClose={() => setIsAuthOpen(false)}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollFlex: { flex: 1 },
  content: { paddingBottom: 34, gap: 10 },
  alertBanner: { borderRadius: 12, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center' },
  alertBannerText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  accountBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 16, borderWidth: 1.2, padding: 12 },
  accountBtn: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  accountBtnText: { fontSize: 11.5, fontWeight: '700' },
  accountMeta: { flex: 1, alignItems: 'flex-end', marginLeft: 8 },
  accountName: { fontSize: 13.5, fontWeight: '700', textAlign: 'right' },
  accountSub: { fontSize: 10.5, textAlign: 'right', marginTop: 2 },
  tabsRow: { flexDirection: 'row-reverse', gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  tabText: { fontSize: 11.5, fontWeight: '700' },
  card: { borderRadius: 20, borderWidth: 1.2, padding: 14 },
  sectionTitle: { fontSize: 14.5, fontWeight: '700', textAlign: 'right', marginBottom: 8 },
  boardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  refreshLink: { fontSize: 12, fontWeight: '700' },
  publicRoomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 13, borderWidth: 1, padding: 10, marginBottom: 8, gap: 8 },
  roomActionsCol: { flexDirection: 'row', gap: 5 },
  roomJoinBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9 },
  roomWatchBtn: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9, borderWidth: 1 },
  roomBtnText: { fontSize: 11.5, fontWeight: '700' },
  roomInfoCol: { flex: 1, alignItems: 'flex-end' },
  publicRoomName: { fontSize: 13.5, fontWeight: '700', textAlign: 'right' },
  publicRoomMeta: { fontSize: 10.5, textAlign: 'right', marginTop: 2 },
  input: { borderRadius: 11, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, marginBottom: 8 },
  visibilityRow: { flexDirection: 'row-reverse', gap: 8, marginBottom: 8 },
  visBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  subTitle: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 6, marginTop: 4 },
  chipsRow: { flexDirection: 'row-reverse', paddingBottom: 8, gap: 6 },
  modePill: { borderRadius: 12, borderWidth: 1.2, paddingHorizontal: 13, paddingVertical: 7, marginLeft: 6, alignItems: 'center' },
  modeLabel: { fontSize: 12.5, fontWeight: '700' },
  modeDesc: { fontSize: 10, marginTop: 1 },
  countRow: { flexDirection: 'row-reverse', gap: 6, marginBottom: 8 },
  countChip: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1, marginLeft: 6 },
  chipText: { fontSize: 11, fontWeight: '700' },
  startBtn: { paddingVertical: 13, borderRadius: 14, alignItems: 'center', marginTop: 6 },
  startBtnText: { fontSize: 14, fontWeight: '700' },
  joinBox: { borderRadius: 14, borderWidth: 1, padding: 10, marginTop: 12 },
  joinTitle: { fontSize: 11.5, fontWeight: '700', textAlign: 'right', marginBottom: 6 },
  joinRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  codeInput: { flex: 1, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7, fontSize: 12.5 },
  joinSmallBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  joinSmallBtnOutline: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  resultTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  resultSummary: { fontSize: 13.5, textAlign: 'center', lineHeight: 21, marginBottom: 8 },
  leaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 12, borderWidth: 1, padding: 11, marginBottom: 8 },
  leaderPoints: { fontSize: 14, fontWeight: '700' },
  leaderNameCol: { alignItems: 'flex-end' },
  leaderName: { fontSize: 13.5, fontWeight: '700' },
  leaderRank: { fontSize: 11, marginTop: 2 },
  bankCounter: { fontSize: 12, fontWeight: '700', textAlign: 'right', marginBottom: 6 },
  bankCard: { borderRadius: 16, borderWidth: 1, padding: 13, marginBottom: 10 },
  bankMeta: { fontSize: 11, fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  bankQ: { fontSize: 14, fontWeight: '700', textAlign: 'right', lineHeight: 22, marginBottom: 6 },
  bankAns: { fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  bankExp: { fontSize: 12, textAlign: 'right', lineHeight: 19, marginBottom: 3 },
  bankRef: { fontSize: 11, textAlign: 'right' },
});
