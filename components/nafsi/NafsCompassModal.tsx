import { Compass, HeartHandshake, Sparkles, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { NAFS_THREE_STATES_META } from '@/data/propheticSunan';
import type { NafsState } from '@/types/nafsi';

interface NafsCompassModalProps {
  visible: boolean;
  currentNafsState: NafsState;
  onTriggerMuhasabah: () => void;
  onClose: () => void;
}

const ORDERED_STATES: readonly NafsState[] = [
  'ammara',
  'lawwama',
  'mutmainna',
];

export function NafsCompassModal({
  visible,
  currentNafsState,
  onTriggerMuhasabah,
  onClose,
}: NafsCompassModalProps) {
  const theme = useNafsiTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/55 justify-end sm:justify-center px-4 pb-6 pt-12">
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="w-full max-w-lg self-center rounded-3xl border overflow-hidden max-h-[86%]"
        >
          <View
            style={{ borderBottomColor: theme.border }}
            className="flex-row items-center justify-between px-5 py-4 border-b"
          >
            <Pressable
              onPress={onClose}
              style={{ backgroundColor: theme.surfaceElevated }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <X size={18} color={theme.textPrimary} />
            </Pressable>

            <View className="flex-row items-center gap-2">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                بوصلة النفس الواحدة (3 أحوال)
              </Text>
              <Compass size={18} color={theme.sage} />
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Text
              style={{ color: theme.textSecondary }}
              className="text-xs text-right leading-5 mb-4"
            >
              النفس البشرية نفسٌ واحدة لا ثلاث أنفس منفصلة، وإنما تتقلب بين ثلاث
              أحوال نصّ عليها القرآن الكريم بحسب غفلتها أو محاسبتها أو طمأنينتها
              بذكر الله.
            </Text>

            <View className="gap-3 mb-5">
              {ORDERED_STATES.map((stateKey) => {
                const meta = NAFS_THREE_STATES_META[stateKey];
                const isActive = currentNafsState === stateKey;

                return (
                  <View
                    key={stateKey}
                    style={{
                      backgroundColor: isActive
                        ? theme.sageSoftBg
                        : theme.surfaceElevated,
                      borderColor: isActive ? theme.sage : theme.border,
                    }}
                    className="rounded-2xl border p-4"
                  >
                    <View className="flex-row items-center justify-between mb-1.5">
                      {isActive ? (
                        <View
                          style={{ backgroundColor: theme.sage }}
                          className="rounded-full px-2.5 py-0.5 flex-row items-center gap-1"
                        >
                          <Sparkles size={11} color="#FFFFFF" />
                          <Text className="text-[10px] font-bold text-white">
                            حالك الآن
                          </Text>
                        </View>
                      ) : (
                        <View />
                      )}

                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-sm font-bold"
                      >
                        {meta.titleAr}
                      </Text>
                    </View>

                    <Text
                      style={{ color: theme.gold }}
                      className="text-xs font-semibold text-right mb-1.5"
                    >
                      {meta.verseRefAr}
                    </Text>

                    <Text
                      style={{ color: theme.textSecondary }}
                      className="text-xs text-right leading-5 mb-1.5"
                    >
                      {meta.summaryAr}
                    </Text>

                    <Text
                      style={{ color: theme.textMuted }}
                      className="text-[11px] text-right leading-5"
                    >
                      {meta.guidanceAr}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Pressable
              onPress={() => {
                onTriggerMuhasabah();
                onClose();
              }}
              style={{ backgroundColor: theme.sage }}
              className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 active:opacity-85"
            >
              <HeartHandshake size={18} color="#FFFFFF" />
              <Text className="text-white text-sm font-bold">
                توبة ومحاسبة صادقة (تفعيل النفس اللوامة)
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
