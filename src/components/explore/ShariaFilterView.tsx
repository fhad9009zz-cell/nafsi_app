import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, BookCheck, CheckCircle2, Scale, ShieldAlert } from 'lucide-react-native';
import { useTheme } from '../../theme';
import {
  FILTERED_WEAK_AND_FABRICATED_HADITHS,
  SHARIA_SOUL_FOUNDATION,
} from '../../data/hadithFilterData';
import { HadithWarningModal } from './HadithWarningModal';
import { playNafsiInteraction } from '../../services/soundEngine';

export const ShariaFilterView: React.FC = () => {
  const { colors, isDark } = useTheme();
  const [isAlertOpen, setIsAlertOpen] = useState<boolean>(false);

  return (
    <ScrollView
      contentContainerStyle={{ padding: 14, paddingBottom: 32, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        onPress={() => setIsAlertOpen(true)}
        activeOpacity={0.85}
        style={{
          backgroundColor: 'rgba(251, 146, 60, 0.16)',
          borderColor: '#FB923C',
          borderWidth: 1.4,
        }}
        className="rounded-3xl p-4 flex-row-reverse items-center justify-between gap-3"
      >
        <View className="flex-row-reverse items-center gap-2.5 flex-1">
          <AlertTriangle size={22} color="#FB923C" />
          <View className="items-end flex-1">
            <Text style={{ color: '#FB923C' }} className="text-sm font-bold">
              تنبيه: فلتر الأحاديث الموضوعة والضعيفة
            </Text>
            <Text style={{ color: colors.textSecondary }} className="text-xs text-right mt-0.5">
              اضغط لفتح نافذة التحذير الكاملة ومعرفة البديل الصحيح الموثق
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <View
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.primary,
          borderWidth: 1.2,
        }}
        className="rounded-3xl p-4 items-end gap-2"
      >
        <View className="flex-row-reverse items-center gap-2">
          <BookCheck size={18} color={colors.primary} />
          <Text style={{ color: colors.primary }} className="text-sm font-bold">
            {SHARIA_SOUL_FOUNDATION.title}
          </Text>
        </View>

        <Text style={{ color: colors.textPrimary }} className="text-xs text-right leading-5">
          {SHARIA_SOUL_FOUNDATION.summary}
        </Text>

        <View
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderColor: '#EF4444',
            borderWidth: 1,
          }}
          className="w-full rounded-2xl p-3 flex-row-reverse items-start gap-2 mt-1"
        >
          <ShieldAlert size={16} color="#EF4444" />
          <Text style={{ color: colors.textPrimary }} className="text-[11.5px] text-right leading-5 flex-1">
            {SHARIA_SOUL_FOUNDATION.bidahWarning}
          </Text>
        </View>

        <View className="w-full gap-2 mt-1">
          {SHARIA_SOUL_FOUNDATION.states.map((st) => (
            <View
              key={st.name}
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="rounded-2xl p-3 items-end"
            >
              <Text style={{ color: colors.secondary }} className="text-xs font-bold">
                {st.name}
              </Text>
              <Text style={{ color: colors.primary }} className="text-xs font-bold text-right mt-0.5">
                {st.ayah}
              </Text>
              <Text style={{ color: colors.textSecondary }} className="text-[11.5px] text-right mt-1 leading-4">
                {st.note}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.secondary,
          borderWidth: 1.2,
        }}
        className="rounded-3xl p-4 items-end gap-1.5"
      >
        <View className="flex-row-reverse items-center gap-2">
          <Scale size={18} color={colors.secondary} />
          <Text style={{ color: colors.secondary }} className="text-sm font-bold">
            {SHARIA_SOUL_FOUNDATION.balancePrinciple.title}
          </Text>
        </View>
        <Text style={{ color: colors.textPrimary }} className="text-xs font-bold text-right leading-5">
          {SHARIA_SOUL_FOUNDATION.balancePrinciple.hadith}
        </Text>
        <Text style={{ color: colors.textSecondary }} className="text-xs text-right leading-5">
          {SHARIA_SOUL_FOUNDATION.balancePrinciple.explanation}
        </Text>
      </View>

      <Text style={{ color: colors.textPrimary }} className="text-sm font-bold text-right mt-1">
        أشهر الأحاديث التي لا تصح في باب النفس (مع البديل الصحيح):
      </Text>

      {FILTERED_WEAK_AND_FABRICATED_HADITHS.map((item) => (
        <View
          key={item.id}
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
          }}
          className="rounded-2xl p-3.5 items-end gap-1.5"
        >
          <View className="flex-row-reverse items-center justify-between w-full">
            <View
              style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)' }}
              className="px-2.5 py-0.5 rounded-full"
            >
              <Text style={{ color: '#EF4444' }} className="text-[10.5px] font-bold">
                {item.rulingLabel}
              </Text>
            </View>
          </View>
          <Text style={{ color: colors.textPrimary }} className="text-xs font-bold text-right leading-5">
            {item.spreadPhrase}
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-[11.5px] text-right leading-5">
            {item.scholarlyNotes}
          </Text>
          <View
            style={{
              backgroundColor: colors.surfaceCard,
              borderRightColor: '#34D399',
              borderRightWidth: 3,
            }}
            className="w-full rounded-xl p-2.5 mt-1 items-end"
          >
            <View className="flex-row-reverse items-center gap-1">
              <CheckCircle2 size={13} color="#34D399" />
              <Text style={{ color: '#34D399' }} className="text-[11px] font-bold">
                الصحيح الثابت:
              </Text>
            </View>
            <Text style={{ color: colors.textPrimary }} className="text-[11.5px] text-right leading-5 mt-0.5">
              {item.authenticAlternative}
            </Text>
            <Text style={{ color: colors.textMuted }} className="text-[10.5px] text-right">
              {item.authenticSource}
            </Text>
          </View>
        </View>
      ))}

      <TouchableOpacity
        onPress={() => {
          void playNafsiInteraction('modalOpen');
          setIsAlertOpen(true);
        }}
        activeOpacity={0.85}
        style={{ backgroundColor: colors.primary }}
        className="py-3 rounded-2xl items-center"
      >
        <Text style={{ color: isDark ? '#050914' : '#FFFFFF' }} className="text-xs font-bold">
          فتح نافذة التنبيه المختصرة
        </Text>
      </TouchableOpacity>

      <HadithWarningModal visible={isAlertOpen} onClose={() => setIsAlertOpen(false)} />
    </ScrollView>
  );
};
