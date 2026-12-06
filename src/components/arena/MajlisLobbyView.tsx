import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Share,
  Keyboard,
} from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { useTheme } from '../../theme';
import {
  CHEER_MESSAGES,
  MajlisMatchState,
  applyReadyTimeoutToLobby,
  getTeamSize,
  moveUserToSpectatorSeat,
  sanitizeChatMessage,
  takeOpenSeatAsPlayer,
} from '../../services/majalisArenaService';
import { playSoftFeedback } from '../../utils/soundEffects';

interface MajlisLobbyViewProps {
  lobby: MajlisMatchState;
  userName: string;
  onUpdateLobby: (next: MajlisMatchState) => void;
  onStartMatch: () => void;
  onLeaveLobby: () => void;
  onChatFocus?: (chatBottomY: number) => void;
  onChatSendOrBlur?: () => void;
}

const READY_WINDOW_SECONDS = 15;

export const MajlisLobbyView: React.FC<MajlisLobbyViewProps> = ({
  lobby,
  userName,
  onUpdateLobby,
  onStartMatch,
  onLeaveLobby,
  onChatFocus,
  onChatSendOrBlur,
}) => {
  const { colors, isDark } = useTheme();

  const [readyDeadlineSec, setReadyDeadlineSec] = useState<number | null>(null);
  const [startCountdownSec, setStartCountdownSec] = useState<number | null>(null);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatBoxLayoutY, setChatBoxLayoutY] = useState<number>(0);
  const [chatBoxHeight, setChatBoxHeight] = useState<number>(180);

  const lobbyRef = useRef<MajlisMatchState>(lobby);
  lobbyRef.current = lobby;

  const userPlayer = lobby.players.find((p) => p.isUser);
  const isUserReady = Boolean(userPlayer?.isReady);
  const teamSize = getTeamSize(lobby.mode);
  const visibleLobbyPlayers = lobby.players.filter((p) => {
      if (lobby.mode === "solo") return true;
      const rec = p as typeof p & { isBot?: boolean; isAI?: boolean; id?: string; name?: string };
      const idVal = String(rec?.id ?? "").toLowerCase();
      const nameVal = String(rec?.name ?? "").toLowerCase();
      return !rec?.isBot && !rec?.isAI && !idVal.startsWith("bot") && !nameVal.includes("بوت") && !nameVal.includes("زائر");
    });
  const teamAPlayers = visibleLobbyPlayers.filter((p) => p.team === 'A');
  const teamBPlayers = visibleLobbyPlayers.filter((p) => p.team === 'B');
  const hasJoinedPlayers = visibleLobbyPlayers.length > 0;
  const requiredPlayersCount = lobby.mode === 'solo' ? 1 : teamSize * 2;
  const isRosterFull = visibleLobbyPlayers.length >= requiredPlayersCount;
  const areAllJoinedReady =
    visibleLobbyPlayers.length > 0 && visibleLobbyPlayers.every((player) => Boolean(player.isReady));
  const shouldAutoStartCountdown = isRosterFull && areAllJoinedReady;
  const emptyASeats = Math.max(0, teamSize - teamAPlayers.length);
  const emptyBSeats = lobby.mode === 'solo' ? 0 : Math.max(0, teamSize - teamBPlayers.length);

  useEffect(() => {
    if (!hasJoinedPlayers || lobby.isSpectator || isUserReady || startCountdownSec !== null) {
      return;
    }
    if (readyDeadlineSec === null || readyDeadlineSec <= 0) {
      return;
    }
    const timer = setTimeout(() => {
      setReadyDeadlineSec((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [hasJoinedPlayers, isUserReady, lobby.isSpectator, onUpdateLobby, readyDeadlineSec, startCountdownSec]);

  useEffect(() => {
    if (startCountdownSec === null) {
      return;
    }
    if (startCountdownSec <= 0) {
      void playSoftFeedback('success');
      onStartMatch();
      return;
    }
    const timer = setTimeout(() => {
      setStartCountdownSec((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [onStartMatch, startCountdownSec]);

  const handleToggleReady = (): void => {
    if (lobby.isSpectator) {
      void playSoftFeedback('alert');
      onStartMatch();
      return;
    }
    const nextReady = !isUserReady;
    void playSoftFeedback(nextReady ? 'alert' : 'tap');

    const updatedPlayers = lobby.players.map((p) =>
      p.isUser ? { ...p, isReady: nextReady } : p
    );
    const noteText = nextReady
      ? `${userPlayer?.name || userName}: مستعد للبدء`
      : `${userPlayer?.name || userName}: ألغى الاستعداد`;

    onUpdateLobby({
      ...lobby,
      players: updatedPlayers,
      feed: [
        { id: `f-${Date.now()}`, sender: 'إدارة المجلس', role: 'system' as const, text: noteText },
        ...lobby.feed,
      ].slice(0, 18),
    });

    if (!nextReady) {
      setStartCountdownSec(null);
      setReadyDeadlineSec(null);
    } else if (isRosterFull && updatedPlayers.every((player) => Boolean(player.isReady))) {
      setStartCountdownSec(3);
    }
  };

  const handleMoveToSpectator = (): void => {
    void playSoftFeedback('tap');
    setStartCountdownSec(null);
    onUpdateLobby(moveUserToSpectatorSeat(lobby, userName));
  };

  const handleTakeEmptySeat = (team: 'A' | 'B'): void => {
    void playSoftFeedback('alert');
    const nextLobby = takeOpenSeatAsPlayer(lobby, team, userName);
    const nextVisible = nextLobby.players.filter((player) => {
      if (nextLobby.mode === 'solo') return true;
      const rec = player as typeof player & { isBot?: boolean; isAI?: boolean; id?: string; name?: string };
      const idVal = String(rec?.id ?? '').toLowerCase();
      const nameVal = String(rec?.name ?? '').toLowerCase();
      return !rec?.isBot && !rec?.isAI && !idVal.startsWith('bot') && !nameVal.includes('بوت') && !nameVal.includes('زائر');
    });
    onUpdateLobby(nextLobby);
    if (nextVisible.length >= requiredPlayersCount && nextVisible.every((player) => Boolean(player.isReady))) {
      setStartCountdownSec(3);
    }
  };

  const handleManualStartNow = (): void => {
    void playSoftFeedback('alert');
    setStartCountdownSec(null);
    onStartMatch();
  };

  const handleToggleCountdownControl = (): void => {
    void playSoftFeedback('tap');
    if (startCountdownSec !== null) {
      setStartCountdownSec(null);
    } else {
      setStartCountdownSec(3);
    }
  };

  const handleSendChat = (textToSend?: string): void => {
    const clean = sanitizeChatMessage(textToSend ?? chatInput);
    if (!clean) {
      return;
    }
    void playSoftFeedback('tap');
    if (!textToSend) {
      setChatInput('');
    }
    const sender = userPlayer?.name || userName || 'ضيف';
    const role: 'spectator' | 'player' = lobby.isSpectator ? 'spectator' : 'player';
    onUpdateLobby({
      ...lobby,
      feed: [{ id: `c-${Date.now()}`, sender, role, text: clean }, ...lobby.feed].slice(0, 18),
    });
    Keyboard.dismiss();
    onChatSendOrBlur?.();
  };

  const handleInviteShare = async (): Promise<void> => {
    void playSoftFeedback('tap');
    try {
      await Share.share({
        message: `انضم معي في «${lobby.roomName}» بتطبيق نَفْسِي!\nرمز الغرفة: ${lobby.roomCode}\nالنمط: ${lobby.mode} • عدد الأسئلة: ${lobby.questions.length}`,
      });
    } catch {
      // تجاهل صامت
    }
  };

  const renderSeat = (
    name: string,
    ready: boolean,
    accent: string,
    isSelf: boolean,
    idx: number
  ): React.ReactElement => (
    <View
      key={`${name}-${idx}`}
      style={[
        styles.seatItem,
        {
          backgroundColor: colors.surfaceCard,
          borderColor: isSelf ? colors.primary : ready ? accent : colors.border,
        },
      ]}
    >
      <View style={styles.medallionWrap}>
        <Svg width="34" height="34" viewBox="0 0 40 40">
          <Circle cx="20" cy="20" r="17" fill={colors.background} stroke={accent} strokeWidth="1.8" />
          <Polygon points="20,10 29,20 20,30 11,20" fill={accent} fillOpacity="0.25" stroke={accent} strokeWidth="1.2" />
          <Circle cx="20" cy="20" r="4" fill={accent} />
        </Svg>
        {ready && (
          <View style={styles.readyDot}>
            <Text style={styles.readyTick}>✓</Text>
          </View>
        )}
      </View>
      <Text style={[styles.seatName, { color: colors.textPrimary }]} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );

  const renderEmptySeat = (team: 'A' | 'B', accent: string, idx: number): React.ReactElement => (
    <TouchableOpacity
      key={`empty-${team}-${idx}`}
      style={[
        styles.seatItem,
        styles.emptySeatItem,
        {
          backgroundColor: colors.background,
          borderColor: accent,
        },
      ]}
      onPress={() => handleTakeEmptySeat(team)}
      activeOpacity={0.78}
    >
      <View style={[styles.plusCircle, { borderColor: accent, backgroundColor: colors.surfaceCard }]}>
        <Text style={[styles.plusGlyph, { color: accent }]}>+</Text>
      </View>
      <Text style={[styles.emptySeatLabel, { color: accent }]} numberOfLines={1}>
        مقعد شاغر • اجلس
      </Text>
    </TouchableOpacity>
  );

  const modeTitle =
    lobby.mode === 'solo'
      ? 'فردي'
      : lobby.mode === '1v1'
        ? '1 ضد 1'
        : lobby.mode === '2v2'
          ? '2 ضد 2'
          : lobby.mode === '3v3'
            ? '3 ضد 3'
            : '5 ضد 5';

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
      <View style={[styles.spectatorsStrip, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
        <Text style={[styles.spectatorsStripTitle, { color: colors.secondary }]}>
          {`الزوار المشاهدون (${lobby.spectatorNames.length})`}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.spectatorsRow} keyboardShouldPersistTaps="handled">
          {lobby.spectatorNames.map((specName, idx) => (
            <View key={`spec-top-${idx}`} style={[styles.spectatorChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.spectatorAvatar, { backgroundColor: colors.secondary }]}>
                <Text style={styles.spectatorAvatarText}>{specName.trim().slice(0, 1)}</Text>
              </View>
              <Text style={[styles.spectatorChipText, { color: colors.textPrimary }]} numberOfLines={1}>
                {specName}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.topRow}>
        <View style={[styles.metaPill, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
          <Text style={[styles.metaPillText, { color: colors.secondary }]}>
            {`${lobby.isPublic ? 'عامة' : 'خاصة'} • ${modeTitle} • ${lobby.questions.length} س`}
          </Text>
        </View>
        <View style={styles.titleCol}>
          <Text style={[styles.roomNameTitle, { color: colors.primary }]}>{lobby.roomName}</Text>
          <Text style={[styles.roomCodeSub, { color: colors.textSecondary }]}>
            {`رمز الغرفة: ${lobby.roomCode}`}
          </Text>
        </View>
      </View>

      <View style={[styles.countdownBar, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}>
        <Text
          style={[
            styles.countdownText,
            {
              color:
                startCountdownSec !== null
                  ? '#10B981'
                  : colors.primary,
            },
          ]}
        >
          {startCountdownSec !== null
            ? `الجميع مستعد • ينطلق المجلس تلقائياً خلال ${startCountdownSec} ثانية`
            : lobby.isSpectator
              ? 'أنت في خانة المشاهدة • اضغط على أي دائرة (+) للجلوس في مقعد اللعب'
              : hasJoinedPlayers
                  ? isUserReady ? 'أنت مستعد • بانتظار اكتمال اللاعبين أو ابدأ الآن' : 'اضغط «استعد للبدء» أو اختر «انتقال للمشاهدة»'
                  : 'المقاعد فارغة حالياً — اضغط على (+) للجلوس أو انتظر دخول لاعبين حقيقيين'}
        </Text>
      </View>

      <View style={styles.teamsWrap}>
        <View style={styles.teamColumn}>
          <Text style={[styles.teamHeading, { color: colors.primary }]}>فريق اليقين</Text>
          <View style={styles.seatsGrid}>
            {teamAPlayers.map((p, idx) => renderSeat(p.name, p.isReady, colors.primary, p.isUser, idx))}
            {Array.from({ length: emptyASeats }).map((_, idx) => renderEmptySeat('A', colors.primary, idx))}
          </View>
        </View>
        {teamBPlayers.length > 0 || emptyBSeats > 0 ? (
          <View style={styles.teamColumn}>
            <Text style={[styles.teamHeading, { color: colors.secondary }]}>فريق الهمة</Text>
            <View style={styles.seatsGrid}>
              {teamBPlayers.map((p, idx) => renderSeat(p.name, p.isReady, colors.secondary, p.isUser, idx))}
              {Array.from({ length: emptyBSeats }).map((_, idx) => renderEmptySeat('B', colors.secondary, idx))}
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.centerActions}>
        <TouchableOpacity
          style={[styles.readyBtn, { backgroundColor: isUserReady ? '#10B981' : colors.primary }]}
          onPress={handleToggleReady}
          activeOpacity={0.84}
        >
          <Text style={[styles.readyBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
            {lobby.isSpectator
              ? 'بدء المشاهدة المباشرة'
              : isUserReady
                ? 'مستعد ✓ (ينطلق تلقائياً)'
                : 'استعد للبدء'}
          </Text>
        </TouchableOpacity>

        {!lobby.isSpectator && lobby.mode !== 'solo' && (
          <TouchableOpacity
            style={[styles.inviteBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}
            onPress={handleMoveToSpectator}
            activeOpacity={0.82}
          >
            <Text style={[styles.inviteBtnText, { color: colors.secondary }]}>
              انتقال إلى خانة المشاهدين (إتاحة المقعد)
            </Text>
          </TouchableOpacity>
        )}

        {!lobby.isPublic && (
          <TouchableOpacity
            style={[styles.inviteBtn, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}
            onPress={() => void handleInviteShare()}
            activeOpacity={0.82}
          >
            <Text style={[styles.inviteBtnText, { color: colors.primary }]}>دعوة ومشاركة الرمز</Text>
          </TouchableOpacity>
        )}
      </View>

      <View
        onLayout={(e) => {
          setChatBoxLayoutY(e.nativeEvent.layout.y);
          setChatBoxHeight(e.nativeEvent.layout.height);
        }}
        style={[styles.feedBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
      >
        <ScrollView style={styles.chatScroll} nestedScrollEnabled={true} showsVerticalScrollIndicator={true} keyboardShouldPersistTaps="handled">
          {lobby.feed.map((msg) => (
            <Text key={msg.id} style={[styles.feedLine, { color: colors.textPrimary }]}>
              <Text style={{ color: msg.role === 'spectator' ? colors.secondary : colors.primary, fontWeight: '700' }}>
                {msg.role === 'spectator' ? `[مشاهد] ${msg.sender}: ` : `${msg.sender}: `}
              </Text>
              {msg.text}
            </Text>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cheersRow} keyboardShouldPersistTaps="handled">
          {CHEER_MESSAGES.map((c, idx) => (
            <TouchableOpacity
              key={`ch-${idx}`}
              style={[styles.cheerChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => handleSendChat(c)}
              activeOpacity={0.8}
            >
              <Text style={[styles.cheerText, { color: colors.primary }]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.chatInputRow}>
          <TouchableOpacity
            style={[styles.sendChatBtn, { backgroundColor: colors.primary }]}
            onPress={() => handleSendChat()}
            activeOpacity={0.82}
          >
            <Text style={[styles.sendChatText, { color: isDark ? '#050914' : '#FFFFFF' }]}>إرسال</Text>
          </TouchableOpacity>
          <TextInput
            value={chatInput}
            onChangeText={setChatInput}
            onFocus={() => onChatFocus?.(chatBoxLayoutY + chatBoxHeight)}
            onBlur={() => onChatSendOrBlur?.()}
            onSubmitEditing={() => handleSendChat()}
            returnKeyType="send"
            placeholder="اكتب رسالة للمجلس..."
            placeholderTextColor={colors.textMuted}
            maxLength={140}
            style={[styles.chatInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
            textAlign="right"
          />
        </View>
      </View>

      <TouchableOpacity onPress={onLeaveLobby} style={styles.leaveBtn} activeOpacity={0.75}>
        <Text style={[styles.leaveText, { color: colors.textSecondary }]}>مغادرة الصالة</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1.4, padding: 14 },
  spectatorsStrip: { borderRadius: 14, borderWidth: 1, padding: 8, marginBottom: 10 },
  spectatorsStripTitle: { fontSize: 11, fontWeight: '700', textAlign: 'right', marginBottom: 6 },
  spectatorsRow: { flexDirection: 'row-reverse', gap: 6, alignItems: 'center' },
  spectatorChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  spectatorAvatar: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  spectatorAvatarText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  spectatorChipText: { fontSize: 10.5, fontWeight: '600', maxWidth: 110 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  titleCol: { alignItems: 'flex-end', flex: 1, marginLeft: 8 },
  roomNameTitle: { fontSize: 15.5, fontWeight: '700', textAlign: 'right' },
  roomCodeSub: { fontSize: 11, marginTop: 2 },
  metaPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  metaPillText: { fontSize: 10.5, fontWeight: '700' },
  countdownBar: { borderRadius: 12, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 10, marginBottom: 12, alignItems: 'center' },
  countdownText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  teamsWrap: { flexDirection: 'row-reverse', gap: 10, marginBottom: 12 },
  teamColumn: { flex: 1 },
  teamHeading: { fontSize: 12.5, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  seatsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  seatItem: { width: '47%', borderRadius: 12, borderWidth: 1, paddingVertical: 7, paddingHorizontal: 4, alignItems: 'center' },
  emptySeatItem: { borderStyle: 'dashed' },
  plusCircle: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  plusGlyph: { fontSize: 18, fontWeight: '700', lineHeight: 20 },
  emptySeatLabel: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  medallionWrap: { position: 'relative', marginBottom: 4 },
  readyDot: { position: 'absolute', bottom: -2, right: -2, width: 15, height: 15, borderRadius: 8, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center' },
  readyTick: { fontSize: 9, fontWeight: '700', color: '#FFFFFF' },
  seatName: { fontSize: 10.5, fontWeight: '600', textAlign: 'center' },
  centerActions: { gap: 8, marginBottom: 12 },
  readyBtn: { borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  readyBtnText: { fontSize: 14, fontWeight: '700' },
  manualControlRow: { flexDirection: 'row-reverse', gap: 8, width: '100%', marginTop: 4 },
  manualStartBtn: { flex: 1.4, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 12, alignItems: 'center' },
  manualStartBtnText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  manualStopBtn: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1.2, alignItems: 'center' },
  manualStopBtnText: { fontSize: 11.5, fontWeight: '700', textAlign: 'center' },
  inviteBtn: { borderRadius: 12, borderWidth: 1.2, paddingVertical: 10, alignItems: 'center' },
  inviteBtnText: { fontSize: 12.5, fontWeight: '700' },
  feedBox: { borderRadius: 14, borderWidth: 1, padding: 10, gap: 6 },
  chatScroll: { maxHeight: 88 },
  feedLine: { fontSize: 11.5, textAlign: 'right', lineHeight: 18, marginBottom: 2 },
  cheersRow: { flexDirection: 'row-reverse', gap: 6 },
  cheerChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, marginLeft: 4 },
  cheerText: { fontSize: 10.5, fontWeight: '700' },
  chatInputRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  chatInput: { flex: 1, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7, fontSize: 12 },
  sendChatBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  sendChatText: { fontSize: 12, fontWeight: '700' },
  leaveBtn: { alignItems: 'center', marginTop: 10, paddingVertical: 6 },
  leaveText: { fontSize: 12, fontWeight: '600' },
});
