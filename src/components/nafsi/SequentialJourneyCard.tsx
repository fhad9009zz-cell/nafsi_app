import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, ChevronLeft, RotateCcw } from 'lucide-react-native';
import { useTheme } from '../../theme';
import type { PropheticLiveWindow } from '../../data/propheticLiveSchedule';
import { playNafsiInteraction } from '../../services/soundEngine';

interface SequentialJourneyCardProps {
  liveWindow: PropheticLiveWindow;
  completedSteps: number[];
  onCompleteStep: (stepNumber: 1 | 2 | 3) => void;
  onResetSteps: () => void;
}

export const SequentialJourneyCard: React.FC<SequentialJourneyCardProps> = ({
  liveWindow,
  completedSteps,
  onCompleteStep,
  onResetSteps,
}) => {
  const { colors, isDark } = useTheme();

  const firstIncomplete =
    liveWindow.steps.find((s) => !completedSteps.includes(s.stepNumber))
      ?.stepNumber ?? 3;

  const [focusedStep, setFocusedStep] = useState<1 | 2 | 3>(firstIncomplete);

  useEffect(() => {
    const nextPending = liveWindow.steps.find(
      (s) => !completedSteps.includes(s.stepNumber)
    );
    if (nextPending) {
      setFocusedStep(nextPending.stepNumber);
    }
  }, [completedSteps, liveWindow]);

  const allCompleted = liveWindow.steps.every((s) =>
    completedSteps.includes(s.stepNumber)
  );
  const currentStep =
    liveWindow.steps.find((s) => s.stepNumber === focusedStep) ??
    liveWindow.steps[0];
  const isCurrentDone = completedSteps.includes(currentStep.stepNumber);

  const handleCompleteCurrent = (): void => {
    const nextIncompleteAfterThis = liveWindow.steps.find(
      (s) => s.stepNumber !== currentStep.stepNumber && !completedSteps.includes(s.stepNumber)
    );
    onCompleteStep(currentStep.stepNumber);

    if (nextIncompleteAfterThis) {
      void playNafsiInteraction('tasbih');
      setFocusedStep(nextIncompleteAfterThis.stepNumber);
    } else {
      void playNafsiInteraction('cycleComplete');
    }
  };

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: allCompleted ? '#34D399' : colors.border,
        borderWidth: 1.2,
      }}
      className="rounded-3xl p-4"
    >
      <View className="flex-row items-center justify-between mb-3">
        {completedSteps.length > 0 ? (
          <TouchableOpacity
            onPress={() => {
              void playNafsiInteraction('navigate');
              onResetSteps();
              setFocusedStep(1);
            }}
            activeOpacity={0.75}
            className="flex-row-reverse items-center gap-1"
          >
            <RotateCcw size={13} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted }} className="text-[11px]">
              إعادة
            </Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
        <Text style={{ color: colors.primary }} className="text-sm font-bold">
          الرحلة اليومية المتسلسلة (1 ← 2 ← 3)
        </Text>
      </View>

      {/* شريط الخطوات 1 - 2 - 3 */}
      <View className="flex-row-reverse items-center justify-between gap-2 mb-3">
        {liveWindow.steps.map((step) => {
          const done = completedSteps.includes(step.stepNumber);
          const active = focusedStep === step.stepNumber;
          return (
            <TouchableOpacity
              key={step.stepNumber}
              onPress={() => {
                void playNafsiInteraction('navigate');
                setFocusedStep(step.stepNumber);
              }}
              activeOpacity={0.82}
              style={{
                backgroundColor: done
                  ? 'rgba(52, 211, 153, 0.16)'
                  : active
                    ? colors.surfaceCard
                    : colors.background,
                borderColor: done
                  ? '#34D399'
                  : active
                    ? colors.primary
                    : colors.border,
                borderWidth: active ? 1.5 : 1,
              }}
              className="flex-1 rounded-2xl py-2 px-1.5 items-center"
            >
              <Text
                style={{
                  color: done
                    ? '#34D399'
                    : active
                      ? colors.primary
                      : colors.textSecondary,
                }}
                className="text-xs font-bold"
              >
                {done ? `الخطوة ${step.stepNumber} ✓` : `الخطوة ${step.stepNumber}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {allCompleted ? (
        <View
          style={{
            backgroundColor: colors.surfaceCard,
            borderColor: '#34D399',
            borderWidth: 1,
          }}
          className="rounded-2xl p-3.5 items-center"
        >
          <CheckCircle2 size={24} color="#34D399" />
          <Text style={{ color: '#34D399' }} className="text-sm font-bold mt-1.5">
            تم إتمام خطوات هذه المرحلة بحمد الله
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-xs text-center mt-1">
            العمل القليل الدائم أحب إلى الله؛ استعد للفترة القادمة بسكينة.
          </Text>
        </View>
      ) : (
        <View
          style={{
            backgroundColor: colors.surfaceCard,
            borderColor: colors.border,
            borderWidth: 1,
          }}
          className="rounded-2xl p-3.5"
        >
          <Text style={{ color: colors.textPrimary }} className="text-sm font-bold text-right">
            {`${currentStep.stepNumber}. ${currentStep.title}`}
          </Text>
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-right leading-5 mt-1"
          >
            {currentStep.actionHint}
          </Text>
          <Text style={{ color: colors.secondary }} className="text-[11px] text-right mt-1.5">
            {`المصدر: ${currentStep.evidence}`}
          </Text>

          <TouchableOpacity
            onPress={handleCompleteCurrent}
            disabled={isCurrentDone}
            activeOpacity={0.85}
            style={{
              backgroundColor: isCurrentDone ? '#34D399' : colors.primary,
            }}
            className="mt-3 py-2.5 rounded-xl flex-row-reverse items-center justify-center gap-1.5"
          >
            <Text
              style={{ color: isDark ? '#050914' : '#FFFFFF' }}
              className="text-xs font-bold"
            >
              {isCurrentDone
                ? 'تمت هذه الخطوة ✓'
                : currentStep.stepNumber < 3
                  ? `أتممت الخطوة ${currentStep.stepNumber} • انتقل للتالية`
                  : 'أتممت الخطوة الأخيرة ✓'}
            </Text>
            {!isCurrentDone && currentStep.stepNumber < 3 && (
              <ChevronLeft size={15} color={isDark ? '#050914' : '#FFFFFF'} />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
