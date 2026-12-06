import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, Flame, RefreshCw, Timer, X } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { VOID_BREAK_MISSIONS } from '../../data/propheticLiveSchedule';
import { playNafsiInteraction } from '../../services/soundEngine';

interface VoidEmergencyModalProps {
  visible: boolean;
  onCompleteMission: () => void;
  onClose: () => void;
}

export const VoidEmergencyModal: React.FC<VoidEmergencyModalProps> = ({
  visible,
  onCompleteMission,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const [missionIndex, setMissionIndex] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(120);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const mission = VOID_BREAK_MISSIONS[missionIndex % VOID_BREAK_MISSIONS.length];

  useEffect(() => {
    if (!visible) return;
    setSecondsLeft(mission.durationSec);
    setIsRunning(true);
    setIsCompleted(false);
    void playNafsiInteraction('modalOpen');
  }, [visible, mission.durationSec, missionIndex]);

  useEffect(() => {
    if (!visible || !isRunning || isCompleted) return;
    if (secondsLeft <= 0) {
      setIsRunning(false);
      setIsCompleted(true);
      void playNafsiInteraction('cycleComplete');
      onCompleteMission();
      return;
    }
    const id = setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(id);
  }, [visible, isRunning, isCompleted, secondsLeft, onCompleteMission]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleManualFinish = (): void => {
    if (isCompleted) {
      onClose();
      return;
    }
    setIsRunning(false);
    setIsCompleted(true);
    void playNafsiInteraction('cycleComplete');
    onCompleteMission();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-center items-center px-4">
        <Pressable
          style={{ backgroundColor: colors.overlay }}
          className="absolute inset-0"
          onPress={onClose}
        />
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: isCompleted ? '#34D399' : '#FB923C',
            borderWidth: 1.5,
          }}
          className="w-full max-w-md rounded-3xl p-5"
        >
          <View className="flex-row items-center justify-between mb-3">
            <TouchableOpacity onPress={onClose} activeOpacity={0.75}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <View className="flex-row-reverse items-center gap-2">
              <Flame size={18} color="#FB923C" />
              <Text style={{ color: '#FB923C' }} className="text-sm font-bold">
                طوارئ كسر الفراغ والضيق (دقيقتان)
              </Text>
            </View>
          </View>

          <View
            style={{
              backgroundColor: colors.surfaceCard,
              borderColor: isCompleted ? '#34D399' : colors.border,
              borderWidth: 1,
            }}
            className="rounded-2xl py-3 px-4 items-center mb-3"
          >
            <View className="flex-row-reverse items-center gap-2">
              {isCompleted ? (
                <CheckCircle2 size={22} color="#34D399" />
              ) : (
                <Timer size={22} color={colors.primary} />
              )}
              <Text
                style={{ color: isCompleted ? '#34D399' : colors.primary }}
                className="text-3xl font-bold"
              >
                {isCompleted ? 'أحسنت!' : `${mins}:${secs}`}
              </Text>
            </View>
            <Text style={{ color: colors.textSecondary }} className="text-xs mt-1">
              {isCompleted
                ? 'تم كسر الفراغ وتهدئة النفس؛ نسأل الله أن يشرح صدرك.'
                : 'اغلق المشتتات الآن وركز في هذه الخطوة البسيطة فقط'}
            </Text>
          </View>

          <Text
            style={{ color: colors.textPrimary }}
            className="text-base font-bold text-right mb-1.5"
          >
            {mission.title}
          </Text>
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-right leading-5 mb-3"
          >
            {mission.instruction}
          </Text>

          <View
            style={{
              backgroundColor: colors.surfaceCard,
              borderRightColor: colors.primary,
              borderRightWidth: 3,
            }}
            className="rounded-xl p-3 mb-4"
          >
            <Text style={{ color: colors.primary }} className="text-xs font-bold text-right leading-5">
              {mission.propheticAnchor}
            </Text>
            <Text style={{ color: colors.textMuted }} className="text-[11px] text-right mt-1">
              {mission.sourceRef}
            </Text>
          </View>

          <View className="flex-row-reverse gap-2">
            <TouchableOpacity
              onPress={handleManualFinish}
              activeOpacity={0.85}
              style={{
                backgroundColor: isCompleted ? '#34D399' : colors.primary,
              }}
              className="flex-1 py-3 rounded-2xl items-center"
            >
              <Text
                style={{ color: isDark ? '#050914' : '#FFFFFF' }}
                className="text-xs font-bold"
              >
                {isCompleted ? 'العودة بسكينة' : 'أتممت المهمة الآن ✓'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                void playNafsiInteraction('navigate');
                setMissionIndex((i) => i + 1);
              }}
              activeOpacity={0.82}
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="px-3.5 py-3 rounded-2xl flex-row-reverse items-center gap-1"
            >
              <RefreshCw size={14} color={colors.secondary} />
              <Text style={{ color: colors.secondary }} className="text-xs font-bold">
                مهمة أخرى
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
