import React, { useEffect } from 'react';
import { Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { FILTERED_WEAK_AND_FABRICATED_HADITHS } from '../../data/hadithFilterData';
import { playNafsiInteraction } from '../../services/soundEngine';

interface HadithWarningModalProps {
  visible: boolean;
  onClose: () => void;
}

export const HadithWarningModal: React.FC<HadithWarningModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    if (visible) {
      void playNafsiInteraction('modalOpen');
    }
  }, [visible]);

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
            borderColor: '#FB923C',
            borderWidth: 1.5,
            maxHeight: '86%',
          }}
          className="w-full max-w-md rounded-3xl p-4"
        >
          <View className="flex-row items-center justify-between mb-2">
            <TouchableOpacity onPress={onClose} activeOpacity={0.75}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <View className="flex-row-reverse items-center gap-2">
              <AlertTriangle size={18} color="#FB923C" />
              <Text style={{ color: '#FB923C' }} className="text-sm font-bold">
                تنبيه: أحاديث موضوعة وضعيفة لا تصح
              </Text>
            </View>
          </View>

          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs text-right leading-5 mb-3"
          >
            نحرص في «نفسي» على نقاء المصدر والالتزام بالصحيح الثابت فقط؛ احذر من نسبة هذه العبارات المنتشرة إلى النبي ﷺ:
          </Text>

          <ScrollView showsVerticalScrollIndicator={false} className="mb-3">
            <View className="gap-3">
              {FILTERED_WEAK_AND_FABRICATED_HADITHS.map((item) => (
                <View
                  key={item.id}
                  style={{
                    backgroundColor: colors.surfaceCard,
                    borderColor: colors.border,
                    borderWidth: 1,
                  }}
                  className="rounded-2xl p-3.5 items-end"
                >
                  <View
                    style={{ backgroundColor: 'rgba(239, 68, 68, 0.16)' }}
                    className="px-2.5 py-0.5 rounded-full mb-1.5"
                  >
                    <Text style={{ color: '#EF4444' }} className="text-[10.5px] font-bold">
                      {item.rulingLabel}
                    </Text>
                  </View>

                  <Text
                    style={{ color: colors.textPrimary }}
                    className="text-xs font-bold text-right leading-5"
                  >
                    {item.spreadPhrase}
                  </Text>

                  <Text
                    style={{ color: colors.textSecondary }}
                    className="text-[11.5px] text-right leading-5 mt-1"
                  >
                    {item.scholarlyNotes}
                  </Text>

                  <View
                    style={{
                      backgroundColor: colors.background,
                      borderRightColor: '#34D399',
                      borderRightWidth: 3,
                    }}
                    className="w-full rounded-xl p-2.5 mt-2 items-end"
                  >
                    <View className="flex-row-reverse items-center gap-1 mb-0.5">
                      <CheckCircle2 size={13} color="#34D399" />
                      <Text style={{ color: '#34D399' }} className="text-[11px] font-bold">
                        البديل الصحيح الثابت:
                      </Text>
                    </View>
                    <Text
                      style={{ color: colors.textPrimary }}
                      className="text-[11.5px] text-right leading-5"
                    >
                      {item.authenticAlternative}
                    </Text>
                    <Text
                      style={{ color: colors.textMuted }}
                      className="text-[10.5px] text-right mt-0.5"
                    >
                      {item.authenticSource}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.85}
            style={{ backgroundColor: colors.primary }}
            className="py-3 rounded-2xl items-center"
          >
            <Text style={{ color: isDark ? '#050914' : '#FFFFFF' }} className="text-sm font-bold">
              فهمت • الالتزام بالصحيح فقط
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
