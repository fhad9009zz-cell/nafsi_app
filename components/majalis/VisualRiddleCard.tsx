import {
  BookOpen,
  CheckCircle2,
  Compass,
  Moon,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react-native';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import type { VisualRiddleItem } from '@/components/majalis/MajalisParts';
import { SCENE_ASSETS, type SceneAssetKey } from '@/constants/sceneAssets';
import type { NafsiThemePalette } from '@/constants/theme';

interface VisualRiddleCardProps {
  riddle: VisualRiddleItem;
  totalCount: number;
  score: number;
  selectedOption: number | null;
  onSelectOption: (idx: number) => void;
  onNextRiddle: () => void;
  theme: NafsiThemePalette;
}

export function VisualRiddleCard({
  riddle,
  totalCount,
  score,
  selectedOption,
  onSelectOption,
  onNextRiddle,
  theme,
}: VisualRiddleCardProps) {
  const IconComp =
    riddle.badgeIcon === 'book'
      ? BookOpen
      : riddle.badgeIcon === 'moon'
        ? Moon
        : riddle.badgeIcon === 'sun'
          ? Sun
          : riddle.badgeIcon === 'compass'
            ? Compass
            : Sparkles;

  const riddleImage = SCENE_ASSETS[riddle.id as SceneAssetKey];

  return (
    <View
      style={{
        backgroundColor: theme.surfaceElevated,
        borderColor: theme.gold,
      }}
      className="rounded-3xl border overflow-hidden mt-3"
    >
      {riddleImage ? (
        <Image
          source={riddleImage}
          style={{ width: '100%', height: 155 }}
          resizeMode="cover"
        />
      ) : null}

      <View
        style={{ backgroundColor: riddle.gradientColors[0] }}
        className="p-4"
      >
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-1 rounded-full bg-black/30 px-2.5 py-1">
            <Trophy size={12} color="#F8E3A3" />
            <Text className="text-[11px] font-bold text-amber-100">
              {score} نقطة
            </Text>
          </View>
          <Text className="text-[11px] font-bold text-amber-100">
            {riddle.categoryLabel} / {totalCount}
          </Text>
        </View>

        <View className="flex-row items-center justify-end gap-3 py-1">
          <View className="flex-1 items-end">
            <Text className="text-sm font-black text-white text-right leading-5">
              {riddle.visualSceneTitle}
            </Text>
            <Text className="text-[11px] text-white/80 text-right leading-4 mt-1">
              {riddle.visualClueSummary}
            </Text>
          </View>
          <View
            style={{ backgroundColor: riddle.gradientColors[1] }}
            className="w-12 h-12 rounded-2xl items-center justify-center border border-white/25"
          >
            <IconComp size={24} color="#FFF8E1" />
          </View>
        </View>
      </View>

      <View className="p-4">
        <Text
          style={{ color: theme.textPrimary }}
          className="text-xs font-black text-right leading-5 mb-2.5"
        >
          {riddle.question}
        </Text>

        <View className="gap-1.5">
          {riddle.options.map((opt, idx) => {
            const chosen = selectedOption === idx;
            const isCorrect = idx === riddle.correctIdx;
            const revealCorrect = selectedOption !== null && isCorrect;

            return (
              <Pressable
                key={opt}
                disabled={selectedOption !== null}
                onPress={() => onSelectOption(idx)}
                style={{
                  backgroundColor:
                    chosen || revealCorrect
                      ? isCorrect
                        ? theme.sageSoftBg
                        : theme.coralSoftBg
                      : theme.surface,
                  borderColor:
                    chosen || revealCorrect
                      ? isCorrect
                        ? theme.sage
                        : theme.coral
                      : theme.border,
                }}
                className="rounded-xl border px-3 py-2.5 flex-row items-center justify-between"
              >
                {revealCorrect ? (
                  <CheckCircle2 size={14} color={theme.sage} />
                ) : (
                  <View />
                )}
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold text-right flex-1 ml-2"
                >
                  {opt}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {selectedOption !== null ? (
          <View className="mt-3 gap-2">
            <View
              style={{ backgroundColor: theme.surface }}
              className="rounded-xl p-2.5"
            >
              <Text
                style={{ color: theme.textSecondary }}
                className="text-[11px] text-right leading-5"
              >
                {riddle.explanationAr}
              </Text>
            </View>
            <Pressable
              onPress={onNextRiddle}
              style={{ backgroundColor: theme.sage }}
              className="rounded-xl py-2.5 items-center"
            >
              <Text className="text-white text-xs font-bold">
                اللغز المصوّر التالي
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}
