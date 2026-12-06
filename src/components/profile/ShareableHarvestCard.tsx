import React from 'react';
import { Share, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Share2 } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { SHARIA_SOUL_STATES } from '../../data/propheticLiveSchedule';
import type { NafsiShariaState } from '../../store/useAppStore';
import { playNafsiInteraction } from '../../services/soundEngine';

interface ShareableHarvestCardProps {
  displayName: string;
  hijriFormatted: string;
  weekdayAr: string;
  nafsiState: NafsiShariaState;
  prayersDone: number;
  dhikrCount: number;
  journeyStepsDone: number;
  emergencyCount: number;
}

export const ShareableHarvestCard: React.FC<ShareableHarvestCardProps> = ({
  displayName,
  hijriFormatted,
  weekdayAr,
  nafsiState,
  prayersDone,
  dhikrCount,
  journeyStepsDone,
  emergencyCount,
}) => {
  const { colors, isDark } = useTheme();
  const soulMeta =
    SHARIA_SOUL_STATES.find((s) => s.key === nafsiState) ?? SHARIA_SOUL_STATES[1];

  const commitmentScore = Math.min(
    100,
    prayersDone * 12 + Math.min(25, dhikrCount) + journeyStepsDone * 5
  );

  const handleShareHarvest = async (): Promise<void> => {
    void playNafsiInteraction('send');
    const summaryText = [
      `حصاد يومي في تطبيق «نَفْسِي»`,
      `${weekdayAr} • ${hijriFormatted}`,
      `الاسم: ${displayName}`,
      `حال النفس: ${soulMeta.label}`,
      `الصلوات المسجلة: ${prayersDone} من 5`,
      `أذكار اليوم: ${dhikrCount}`,
      `خطوات الرحلة: ${journeyStepsDone} من 3`,
      `نسبة الالتزام اليومي: ${commitmentScore}%`,
      `«ألا بذكر الله تطمئن القلوب»`,
    ].join('\n');

    try {
      await Share.share({ message: summaryText });
    } catch {
      // تجاهل آمن عند إلغاء المشاركة
    }
  };

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: soulMeta.auraColor,
        borderWidth: 1.4,
      }}
      className="rounded-3xl p-4"
    >
      <View className="flex-row-reverse items-center justify-between mb-3">
        <View className="flex-row-reverse items-center gap-2.5">
          <View
            style={{
              backgroundColor: colors.surfaceCard,
              borderColor: soulMeta.auraColor,
              borderWidth: 1.2,
            }}
            className="w-10 h-10 rounded-full items-center justify-center"
          >
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path
                d="M 14.5 4 A 7.5 7.5 0 1 0 20 16.5 A 6 6 0 1 1 14.5 4 Z"
                fill={soulMeta.auraColor}
              />
              <Circle cx="17" cy="7" r="1.4" fill={colors.secondary} />
            </Svg>
          </View>
          <View className="items-end">
            <Text style={{ color: soulMeta.auraColor }} className="text-sm font-bold">
              بطاقة حصاد اليوم
            </Text>
            <Text style={{ color: colors.textSecondary }} className="text-[11px]">
              {`${weekdayAr} • ${hijriFormatted}`}
            </Text>
          </View>
        </View>

        <View
          style={{ backgroundColor: colors.surfaceCard }}
          className="px-2.5 py-1 rounded-full"
        >
          <Text style={{ color: soulMeta.auraColor }} className="text-xs font-bold">
            {`${commitmentScore}% التزام`}
          </Text>
        </View>
      </View>

      <View className="flex-row-reverse gap-2 mb-3">
        <View
          style={{ backgroundColor: colors.surfaceCard }}
          className="flex-1 rounded-2xl py-2.5 items-center"
        >
          <Text style={{ color: '#34D399' }} className="text-base font-bold">
            {`${prayersDone}/5`}
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-[10.5px]">
            الصلوات
          </Text>
        </View>

        <View
          style={{ backgroundColor: colors.surfaceCard }}
          className="flex-1 rounded-2xl py-2.5 items-center"
        >
          <Text style={{ color: colors.primary }} className="text-base font-bold">
            {dhikrCount}
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-[10.5px]">
            الأذكار
          </Text>
        </View>

        <View
          style={{ backgroundColor: colors.surfaceCard }}
          className="flex-1 rounded-2xl py-2.5 items-center"
        >
          <Text style={{ color: colors.secondary }} className="text-base font-bold">
            {`${journeyStepsDone}/3`}
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-[10.5px]">
            الرحلة
          </Text>
        </View>

        <View
          style={{ backgroundColor: colors.surfaceCard }}
          className="flex-1 rounded-2xl py-2.5 items-center"
        >
          <Text style={{ color: '#FB923C' }} className="text-base font-bold">
            {emergencyCount}
          </Text>
          <Text style={{ color: colors.textSecondary }} className="text-[10.5px]">
            كسر فراغ
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => void handleShareHarvest()}
        activeOpacity={0.85}
        style={{ backgroundColor: soulMeta.auraColor }}
        className="rounded-2xl py-3 flex-row-reverse items-center justify-center gap-2"
      >
        <Share2 size={16} color={isDark ? '#050914' : '#FFFFFF'} />
        <Text
          style={{ color: isDark ? '#050914' : '#FFFFFF' }}
          className="text-xs font-bold"
        >
          مشاركة حصاد اليوم
        </Text>
      </TouchableOpacity>
    </View>
  );
};
