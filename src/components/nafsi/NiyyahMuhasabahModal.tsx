import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckSquare, Compass, Scale, ShieldAlert, Square, X } from 'lucide-react-native';
import { useTheme } from '../../theme';
import {
  FIVE_HEART_CORRUPTORS,
  MODERATION_PRINCIPLE,
  SEVEN_LIMBS_LIST,
} from '../../data/propheticLiveSchedule';
import { useAppStore } from '../../store/useAppStore';
import { playNafsiInteraction } from '../../services/soundEngine';

interface NiyyahMuhasabahModalProps {
  visible: boolean;
  onClose: () => void;
}

type ModalTab = 'niyyah' | 'limbs' | 'corruptors';

export const NiyyahMuhasabahModal: React.FC<NiyyahMuhasabahModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const checkedLimbs = useAppStore((s) => s.checkedLimbs);
  const toggleLimbCheck = useAppStore((s) => s.toggleLimbCheck);
  const recordMuhasabahDone = useAppStore((s) => s.recordMuhasabahDone);

  const [tab, setTab] = useState<ModalTab>('niyyah');
  const [preCheckPassed, setPreCheckPassed] = useState<boolean>(false);
  const [postCheckPassed, setPostCheckPassed] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      void playNafsiInteraction('modalOpen');
    }
  }, [visible]);

  const handleSaveMuhasabah = (): void => {
    void playNafsiInteraction('cycleComplete');
    recordMuhasabahDone();
    onClose();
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
            borderColor: colors.primary,
            borderWidth: 1.5,
            maxHeight: '86%',
          }}
          className="w-full max-w-md rounded-3xl p-4"
        >
          <View className="flex-row items-center justify-between mb-3">
            <TouchableOpacity onPress={onClose} activeOpacity={0.75}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <View className="flex-row-reverse items-center gap-2">
              <Compass size={18} color={colors.primary} />
              <Text style={{ color: colors.primary }} className="text-base font-bold">
                وقفة النية والمحاسبة
              </Text>
            </View>
          </View>

          <View className="flex-row-reverse gap-1.5 mb-3">
            {(
              [
                { key: 'niyyah', label: 'قبل وبعد العمل' },
                { key: 'limbs', label: 'الجوارح السبعة' },
                { key: 'corruptors', label: 'مفسدات القلب 5' },
              ] as const
            ).map((t) => {
              const active = tab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => {
                    void playNafsiInteraction('navigate');
                    setTab(t.key);
                  }}
                  activeOpacity={0.82}
                  style={{
                    backgroundColor: active ? colors.primary : colors.surfaceCard,
                    borderColor: active ? colors.primary : colors.border,
                    borderWidth: 1,
                  }}
                  className="flex-1 py-2 rounded-xl items-center"
                >
                  <Text
                    style={{
                      color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary,
                    }}
                    className="text-[11px] font-bold"
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="mb-3">
            {tab === 'niyyah' && (
              <View className="gap-3">
                <TouchableOpacity
                  onPress={() => {
                    void playNafsiInteraction('tasbih');
                    setPreCheckPassed((p) => !p);
                  }}
                  activeOpacity={0.84}
                  style={{
                    backgroundColor: colors.surfaceCard,
                    borderColor: preCheckPassed ? '#34D399' : colors.border,
                    borderWidth: 1.2,
                  }}
                  className="rounded-2xl p-3.5"
                >
                  <View className="flex-row-reverse items-center justify-between mb-1">
                    <Text style={{ color: colors.primary }} className="text-sm font-bold">
                      1. المحاسبة قبل العمل: «هل هذا لله؟»
                    </Text>
                    {preCheckPassed ? (
                      <CheckSquare size={18} color="#34D399" />
                    ) : (
                      <Square size={18} color={colors.textMuted} />
                    )}
                  </View>
                  <Text style={{ color: colors.textSecondary }} className="text-xs text-right leading-5">
                    قف لحظة قبل العمل أو الكلام أو تصفح الهاتف: هل يرضي الله؟ فإن كان لله فأمضه، وإلا فأمسك. («إنما الأعمال بالنيات» — البخاري 1).
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    void playNafsiInteraction('tasbih');
                    setPostCheckPassed((p) => !p);
                  }}
                  activeOpacity={0.84}
                  style={{
                    backgroundColor: colors.surfaceCard,
                    borderColor: postCheckPassed ? '#38BDF8' : colors.border,
                    borderWidth: 1.2,
                  }}
                  className="rounded-2xl p-3.5"
                >
                  <View className="flex-row-reverse items-center justify-between mb-1">
                    <Text style={{ color: colors.secondary }} className="text-sm font-bold">
                      2. المحاسبة بعد العمل: الإخلاص والاتباع
                    </Text>
                    {postCheckPassed ? (
                      <CheckSquare size={18} color="#38BDF8" />
                    ) : (
                      <Square size={18} color={colors.textMuted} />
                    )}
                  </View>
                  <Text style={{ color: colors.textSecondary }} className="text-xs text-right leading-5">
                    هل أخلصت فيه من الرياء؟ وهل وافق سنة النبي ﷺ؟ إن قصرت فاستغفر الله وتب، وإن وفقت فاحمده.
                  </Text>
                </TouchableOpacity>

                <View
                  style={{
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    borderWidth: 1,
                  }}
                  className="rounded-2xl p-3.5"
                >
                  <View className="flex-row-reverse items-center gap-1.5 mb-1">
                    <Scale size={15} color={colors.primary} />
                    <Text style={{ color: colors.primary }} className="text-xs font-bold">
                      التوازن والاعتدال بلا غلو ولا تفريط
                    </Text>
                  </View>
                  <Text style={{ color: colors.textPrimary }} className="text-xs text-right leading-5">
                    {MODERATION_PRINCIPLE.hadith}
                  </Text>
                  <Text style={{ color: colors.textSecondary }} className="text-[11px] text-right mt-1 leading-4">
                    {`${MODERATION_PRINCIPLE.summary} (${MODERATION_PRINCIPLE.source})`}
                  </Text>
                </View>
              </View>
            )}

            {tab === 'limbs' && (
              <View className="gap-2">
                <Text style={{ color: colors.textSecondary }} className="text-xs text-right mb-1">
                  راقب الجوارح السبعة يومياً وعلّم على ما راقبته وحفظته اليوم:
                </Text>
                {SEVEN_LIMBS_LIST.map((limb) => {
                  const checked = checkedLimbs.includes(limb.id);
                  return (
                    <TouchableOpacity
                      key={limb.id}
                      onPress={() => {
                        void playNafsiInteraction('tasbih');
                        toggleLimbCheck(limb.id);
                      }}
                      activeOpacity={0.82}
                      style={{
                        backgroundColor: colors.surfaceCard,
                        borderColor: checked ? '#34D399' : colors.border,
                        borderWidth: 1,
                      }}
                      className="rounded-2xl p-3 flex-row-reverse items-center justify-between gap-2"
                    >
                      <View className="flex-1 items-end">
                        <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                          {limb.name}
                        </Text>
                        <Text style={{ color: colors.textSecondary }} className="text-xs text-right mt-0.5">
                          {limb.guidance}
                        </Text>
                      </View>
                      {checked ? (
                        <CheckSquare size={19} color="#34D399" />
                      ) : (
                        <Square size={19} color={colors.textMuted} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {tab === 'corruptors' && (
              <View className="gap-2">
                <View className="flex-row-reverse items-center gap-1.5 mb-1">
                  <ShieldAlert size={15} color="#FB923C" />
                  <Text style={{ color: '#FB923C' }} className="text-xs font-bold">
                    تجنب مفسدات القلب الخمسة (من هدي السلف وابن القيم):
                  </Text>
                </View>
                {FIVE_HEART_CORRUPTORS.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      backgroundColor: colors.surfaceCard,
                      borderColor: colors.border,
                      borderWidth: 1,
                    }}
                    className="rounded-2xl p-3 items-end"
                  >
                    <Text style={{ color: colors.primary }} className="text-xs font-bold text-right">
                      {item.title}
                    </Text>
                    <Text style={{ color: colors.textSecondary }} className="text-xs text-right mt-1 leading-5">
                      {`العلاج: ${item.fix}`}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            onPress={handleSaveMuhasabah}
            activeOpacity={0.85}
            style={{ backgroundColor: colors.primary }}
            className="py-3 rounded-2xl items-center"
          >
            <Text style={{ color: isDark ? '#050914' : '#FFFFFF' }} className="text-sm font-bold">
              ثبّت النية وأكمل يومك بسكينة ✓
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
