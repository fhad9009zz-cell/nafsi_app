import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Pressable,
  Keyboard,
} from 'react-native';
import { useTheme } from '../../theme';
import { useResponsive } from '../../utils/responsive';
import {
  CHEER_MESSAGES,
  MajlisMatchState,
  advanceMajlisMatchRound,
  moveUserToSpectatorSeat,
  sanitizeChatMessage,
  simulateRoundScores,
  syncMajlisRoomCloud,
} from '../../services/majalisArenaService';
import { MajlisVisualScene } from './MajlisVisualScene';
import { playSoftFeedback } from '../../utils/soundEffects';

interface MajlisLiveMatchViewProps {
  match: MajlisMatchState;
  userName: string;
  onUpdateMatch: (next: MajlisMatchState) => void;
  onFinishMatch: (finalMatch: MajlisMatchState) => void;
  onAbandonMatch: () => void;
  onExitSpectator: () => void;
  onChatFocus?: (chatBottomY: number) => void;
  onChatSendOrBlur?: () => void;
}

const QUESTION_TIME_SEC = 20;
const AUTO_NEXT_DELAY_SEC = 2;

export const MajlisLiveMatchView: React.FC<MajlisLiveMatchViewProps> = ({
  match,
  userName,
  onUpdateMatch,
  onFinishMatch,
  onAbandonMatch,
  onExitSpectator,
  onChatFocus,
  onChatSendOrBlur,
}) => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(QUESTION_TIME_SEC);
  const [roundResolved, setRoundResolved] = useState<boolean>(false);
  const [autoAdvanceSec, setAutoAdvanceSec] = useState<number | null>(null);
  const [chatInput, setChatInput] = useState<string>('');
  const [isForfeitModalOpen, setIsForfeitModalOpen] = useState<boolean>(false);
  const [chatBoxLayoutY, setChatBoxLayoutY] = useState<number>(0);
  const [chatBoxHeight, setChatBoxHeight] = useState<number>(170);

  const currentQuestion = match.questions[match.currentIndex];

  const handleAdvance = useCallback((): void => {
    const nextState = advanceMajlisMatchRound(match);
    if (nextState.isFinished) {
      onFinishMatch({ ...match, isFinished: true });
      return;
    }
    onUpdateMatch(nextState);
  }, [match, onFinishMatch, onUpdateMatch]);

  const resolveRound = useCallback(
    (pickedIndex: number | null, autoJumpAfter: boolean) => {
      if (roundResolved || !currentQuestion) {
        return;
      }
      const isCorrect =
        !match.isSpectator && pickedIndex !== null && pickedIndex === currentQuestion.correctIndex;
      setSelectedOption(pickedIndex);
      setRoundResolved(true);
      setAutoAdvanceSec(autoJumpAfter || match.isSpectator ? AUTO_NEXT_DELAY_SEC : null);

      if (!match.isSpectator) {
        void playSoftFeedback(isCorrect ? 'success' : 'wrong');
      } else {
        void playSoftFeedback('tap');
      }

      const updated = simulateRoundScores(match, isCorrect);
      onUpdateMatch(updated);
      void syncMajlisRoomCloud(updated, userName);
    },
    [currentQuestion, match, onUpdateMatch, roundResolved, userName]
  );

  useEffect(() => {
    setSelectedOption(null);
    setRoundResolved(false);
    setAutoAdvanceSec(null);
    setTimeLeftSec(match.isSpectator ? 4 : QUESTION_TIME_SEC);
  }, [match.currentIndex, match.isSpectator]);

  useEffect(() => {
    if (roundResolved || !currentQuestion || isForfeitModalOpen) {
      return;
    }
    if (timeLeftSec <= 0) {
      resolveRound(null, true);
      return;
    }
    const timer = setTimeout(() => {
      setTimeLeftSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [currentQuestion, isForfeitModalOpen, resolveRound, roundResolved, timeLeftSec]);

  useEffect(() => {
    if (!roundResolved || autoAdvanceSec === null || isForfeitModalOpen) {
      return;
    }
    if (autoAdvanceSec <= 0) {
      handleAdvance();
      return;
    }
    const timer = setTimeout(() => {
      setAutoAdvanceSec((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoAdvanceSec, handleAdvance, isForfeitModalOpen, roundResolved]);

  const handleSwitchToSpectatorMode = (): void => {
    void playSoftFeedback('tap');
    onUpdateMatch(moveUserToSpectatorSeat(match, userName));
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
    const role: 'spectator' | 'player' = match.isSpectator ? 'spectator' : 'player';
    onUpdateMatch({
      ...match,
      feed: [
        {
          id: `live-${Date.now()}`,
          sender: userName || 'أنت',
          role,
          text: clean,
        },
        ...match.feed,
      ].slice(0, 20),
    });
    Keyboard.dismiss();
    onChatSendOrBlur?.();
  };

  if (!currentQuestion) {
    return null;
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
      <View style={[styles.spectatorsStrip, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
        <Text style={[styles.spectatorsStripTitle, { color: colors.secondary }]}>
          {`الزوار المشاهدون (${match.spectatorNames.length})`}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.spectatorsRow} keyboardShouldPersistTaps="handled">
          {match.spectatorNames.map((specName, idx) => (
            <View key={`live-spec-${idx}`} style={[styles.spectatorChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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

      {match.isSpectator && (
        <View style={[styles.spectatorBanner, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
          <Text style={[styles.spectatorText, { color: colors.secondary }]}>
            وضع المشاهدة المباشرة • ينتقل المجلس تلقائياً بين الأسئلة
          </Text>
        </View>
      )}

      <View style={styles.scoreHeader}>
        {match.mode !== 'solo' ? (
          <>
            <View style={[styles.teamBox, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
              <Text style={[styles.teamLabel, { color: colors.secondary }]}>فريق الهمة</Text>
              <Text style={[styles.teamScore, { color: colors.textPrimary }]}>{match.teamBScore}</Text>
            </View>
            <View style={styles.centerMeta}>
              <Text style={[styles.roomTag, { color: colors.textSecondary }]}>{match.roomName}</Text>
              <Text style={[styles.progressTag, { color: colors.primary }]}>
                {`${match.currentIndex + 1} / ${match.questions.length}`}
              </Text>
              <Text style={[styles.timerText, { color: timeLeftSec <= 5 ? '#EF4444' : colors.secondary }]}>
                {roundResolved
                  ? autoAdvanceSec !== null
                    ? `التالي خلال ${autoAdvanceSec} ث`
                    : 'تم الحل'
                  : `${timeLeftSec} ث`}
              </Text>
            </View>
            <View style={[styles.teamBox, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}>
              <Text style={[styles.teamLabel, { color: colors.primary }]}>فريق اليقين</Text>
              <Text style={[styles.teamScore, { color: colors.textPrimary }]}>{match.teamAScore}</Text>
            </View>
          </>
        ) : (
          <View style={styles.soloRow}>
            <Text style={[styles.timerText, { color: timeLeftSec <= 5 ? '#EF4444' : colors.secondary }]}>
              {roundResolved
                ? autoAdvanceSec !== null
                  ? `التالي خلال ${autoAdvanceSec} ث`
                  : 'تم الحل'
                : `${timeLeftSec} ث`}
            </Text>
            <Text style={[styles.progressTag, { color: colors.primary }]}>
              {`نقاطك: ${match.userEarnedPoints}`}
            </Text>
            <Text style={[styles.progressTag, { color: colors.textSecondary }]}>
              {`سؤال ${match.currentIndex + 1} / ${match.questions.length}`}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.qBadge, { backgroundColor: colors.surfaceCard }]}>
        <Text style={[styles.qBadgeText, { color: colors.secondary }]}>
          {`${currentQuestion.category} • +${currentQuestion.points} نقطة`}
        </Text>
      </View>

      <Text style={[styles.questionText, { color: colors.textPrimary, fontSize: moderateScale(16) }]}>
        {currentQuestion.question}
      </Text>

      {currentQuestion.sceneKey && (
        <MajlisVisualScene
          sceneKey={currentQuestion.sceneKey}
          onUseHint={(clue) => {
            onUpdateMatch({
              ...match,
              feed: [
                {
                  id: "hint-" + Date.now(),
                  sender: "إدارة المجلس",
                  role: "system" as const,
                  text: clue,
                },
                ...match.feed,
              ].slice(0, 20),
            });
          }}
        />
      )}

      {currentQuestion.options.map((opt, idx) => {
        const isPicked = selectedOption === idx;
        const isCorrect = idx === currentQuestion.correctIndex;
        const borderColor = roundResolved
          ? isCorrect
            ? '#10B981'
            : isPicked
              ? '#EF4444'
              : colors.border
          : colors.border;
        const bgColor =
          roundResolved && isCorrect
            ? 'rgba(16, 185, 129, 0.16)'
            : roundResolved && isPicked && !isCorrect
              ? 'rgba(239, 68, 68, 0.16)'
              : colors.surfaceCard;

        return (
          <TouchableOpacity
            key={`opt-${idx}`}
            style={[styles.optionBtn, { backgroundColor: bgColor, borderColor }]}
            onPress={() => resolveRound(idx, false)}
            disabled={roundResolved || match.isSpectator}
            activeOpacity={0.82}
          >
            <Text style={[styles.optionText, { color: colors.textPrimary }]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}

      {roundResolved && (
        <View style={[styles.explainBox, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
          <Text style={[styles.explainTitle, { color: colors.secondary }]}>
            {match.isSpectator
              ? 'انتهت الجولة • ينتقل للسؤال التالي تلقائياً'
              : selectedOption === null
                ? 'انتهى الوقت • ينتقل تلقائياً للسؤال التالي'
                : 'الفائدة والتوثيق:'}
          </Text>
          <Text style={[styles.explainText, { color: colors.textPrimary }]}>{currentQuestion.explanation}</Text>
          <Text style={[styles.explainRef, { color: colors.textSecondary }]}>{currentQuestion.sourceRef}</Text>

          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: colors.primary }]}
            onPress={handleAdvance}
            activeOpacity={0.85}
          >
            <Text style={[styles.nextBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
              {match.currentIndex + 1 >= match.questions.length ? 'عرض النتيجة الآن' : 'السؤال التالي الآن'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View
        onLayout={(e) => {
          setChatBoxLayoutY(e.nativeEvent.layout.y);
          setChatBoxHeight(e.nativeEvent.layout.height);
        }}
        style={[styles.chatBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}
      >
        <Text style={[styles.chatTitle, { color: colors.textSecondary }]}>المحادثة الفورية للمجلس</Text>
        <ScrollView style={styles.chatScroll} nestedScrollEnabled={true} showsVerticalScrollIndicator={true} keyboardShouldPersistTaps="handled">
          {match.feed.slice(0, 6).map((msg) => (
            <Text key={msg.id} style={[styles.chatLine, { color: colors.textPrimary }]}>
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
              key={`live-ch-${idx}`}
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
            style={[styles.sendBtn, { backgroundColor: colors.primary }]}
            onPress={() => handleSendChat()}
            activeOpacity={0.82}
          >
            <Text style={[styles.sendBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>إرسال</Text>
          </TouchableOpacity>
          <TextInput
            value={chatInput}
            onChangeText={setChatInput}
            onFocus={() => onChatFocus?.(chatBoxLayoutY + chatBoxHeight)}
            onBlur={() => onChatSendOrBlur?.()}
            onSubmitEditing={() => handleSendChat()}
            returnKeyType="send"
            placeholder="شارك بكلمة طيبة أثناء الجلسة..."
            placeholderTextColor={colors.textMuted}
            maxLength={140}
            style={[styles.chatInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
            textAlign="right"
          />
        </View>
      </View>

      <View style={styles.footerActions}>
        {!match.isSpectator && match.mode !== 'solo' && (
          <TouchableOpacity
            style={styles.switchSpecBtn}
            onPress={handleSwitchToSpectatorMode}
            activeOpacity={0.78}
          >
            <Text style={[styles.switchSpecText, { color: colors.secondary }]}>
              الانتقال للمشاهدة (إخلاء المقعد)
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.quitBtn}
          onPress={() => {
            if (match.isSpectator) {
              onExitSpectator();
            } else {
              setIsForfeitModalOpen(true);
            }
          }}
          activeOpacity={0.75}
        >
          <Text style={[styles.quitText, { color: match.isSpectator ? colors.textSecondary : '#EF4444' }]}>
            {match.isSpectator ? 'مغادرة المشاهدة' : 'الانسحاب من المجلس'}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isForfeitModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsForfeitModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
            onPress={() => setIsForfeitModalOpen(false)}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: '#EF4444' }]}>
            <Text style={[styles.modalTitle, { color: '#EF4444' }]}>تأكيد الانسحاب من المجلس</Text>
            <Text style={[styles.modalDesc, { color: colors.textPrimary }]}>
              انسحابك أثناء جريان المباراة سيُحتسب عليك خسارةً تلقائياً في سجلك (دون احتساب نقاط)، وتؤول النتيجة للفريق المنافس. هل تريد الانسحاب؟
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalStayBtn, { backgroundColor: colors.primary }]}
                onPress={() => setIsForfeitModalOpen(false)}
                activeOpacity={0.85}
              >
                <Text style={[styles.modalBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                  متابعة اللعب
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalForfeitBtn, { borderColor: '#EF4444', backgroundColor: colors.surfaceCard }]}
                onPress={() => {
                  setIsForfeitModalOpen(false);
                  onAbandonMatch();
                }}
                activeOpacity={0.85}
              >
                <Text style={[styles.modalBtnText, { color: '#EF4444' }]}>تأكيد الانسحاب</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  spectatorBanner: { borderRadius: 10, borderWidth: 1, paddingVertical: 6, paddingHorizontal: 10, marginBottom: 10 },
  spectatorText: { fontSize: 11.5, fontWeight: '700', textAlign: 'center' },
  scoreHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 },
  teamBox: { flex: 1, borderRadius: 12, borderWidth: 1.2, paddingVertical: 7, alignItems: 'center' },
  teamLabel: { fontSize: 11, fontWeight: '700' },
  teamScore: { fontSize: 17, fontWeight: '700' },
  centerMeta: { alignItems: 'center', maxWidth: 115 },
  roomTag: { fontSize: 10, fontWeight: '600', textAlign: 'center' },
  progressTag: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  timerText: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  soloRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  qBadge: { alignSelf: 'flex-end', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginBottom: 8 },
  qBadgeText: { fontSize: 11, fontWeight: '700' },
  questionText: { fontWeight: '700', textAlign: 'right', lineHeight: 25, marginBottom: 12 },
  optionBtn: { borderRadius: 12, borderWidth: 1.2, paddingVertical: 12, paddingHorizontal: 13, marginBottom: 8 },
  optionText: { fontSize: 13.5, fontWeight: '600', textAlign: 'right' },
  explainBox: { borderRadius: 14, borderWidth: 1, padding: 12, marginTop: 6 },
  explainTitle: { fontSize: 12.5, fontWeight: '700', textAlign: 'right', marginBottom: 4 },
  explainText: { fontSize: 12.5, textAlign: 'right', lineHeight: 20, marginBottom: 4 },
  explainRef: { fontSize: 11, textAlign: 'right', marginBottom: 10 },
  nextBtn: { paddingVertical: 11, borderRadius: 11, alignItems: 'center' },
  nextBtnText: { fontSize: 13, fontWeight: '700' },
  chatBox: { borderRadius: 14, borderWidth: 1, padding: 10, marginTop: 12, gap: 6 },
  chatTitle: { fontSize: 11, fontWeight: '700', textAlign: 'right' },
  chatScroll: { maxHeight: 72 },
  chatLine: { fontSize: 11.5, textAlign: 'right', lineHeight: 18 },
  cheersRow: { flexDirection: 'row-reverse', gap: 6 },
  cheerChip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, borderWidth: 1, marginLeft: 4 },
  cheerText: { fontSize: 10.5, fontWeight: '700' },
  chatInputRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  chatInput: { flex: 1, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7, fontSize: 12 },
  sendBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  sendBtnText: { fontSize: 12, fontWeight: '700' },
  footerActions: { alignItems: 'center', marginTop: 8, gap: 4 },
  switchSpecBtn: { paddingVertical: 5 },
  switchSpecText: { fontSize: 12, fontWeight: '700' },
  quitBtn: { paddingVertical: 5 },
  quitText: { fontSize: 12.5, fontWeight: '700' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', borderRadius: 20, borderWidth: 1.5, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  modalDesc: { fontSize: 13, textAlign: 'center', lineHeight: 21, marginBottom: 16 },
  modalActions: { flexDirection: 'row-reverse', gap: 8 },
  modalStayBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  modalForfeitBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, borderWidth: 1.2, alignItems: 'center' },
  modalBtnText: { fontSize: 13, fontWeight: '700' },
});
