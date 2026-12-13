import { useRouter } from 'expo-router';
import { BookOpen, Heart, Info, Share2, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { getEncyclopediaGradeMeta } from '@/lib/arabicNormalize';
import { getAyahPageNumber } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';
import type { HadithGrade, QuranVerseRef } from '@/types/adhkar';

interface GradeAndQuranFooterProps {
  titleAr: string;
  shareBodyAr: string;
  grade: HadithGrade;
  sourceRef: string;
  quranRef?: QuranVerseRef;
  sourceRoute?: '/duas' | '/tasbih';
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onPressEvidence: () => void;
}

export function GradeAndQuranFooter({
  titleAr,
  shareBodyAr,
  grade,
  sourceRef,
  quranRef,
  sourceRoute = '/duas',
  isFavorite,
  onToggleFavorite,
  onPressEvidence,
}: GradeAndQuranFooterProps) {
  const theme = useNafsiTheme();
  const router = useRouter();
  const badge = getEncyclopediaGradeMeta(grade);

  const handleOpenInQuran = () => {
    if (!quranRef) return;
    const computedPage =
      quranRef.page ?? getAyahPageNumber(quranRef.surah, quranRef.ayah);
    const params = prepareQuranJumpAndReturn(
      { ...quranRef, page: computedPage },
      titleAr,
      sourceRoute
    );
    router.push({ pathname: '/quran', params });
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${titleAr}\n\n${shareBodyAr}\n\nالمصدر: ${sourceRef}\n— تطبيق أفق التزكية`,
      });
    } catch {
      // تجاهل آمن
    }
  };

  return (
    <View className="mt-3 pt-2.5 border-t" style={{ borderTopColor: theme.border }}>
      <View className="flex-row-reverse flex-wrap items-center justify-between gap-2">
        <View className="flex-row-reverse items-center gap-1.5 flex-wrap">
          <View style={{ backgroundColor: badge.bg }} className="rounded-xl px-2.5 py-1">
            <Text style={{ color: badge.color }} className="text-[10px] font-bold">
              {badge.shortLabelAr}
            </Text>
          </View>
          <Pressable
            onPress={onPressEvidence}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
            className="flex-row-reverse items-center gap-1 rounded-xl border px-2.5 py-1"
          >
            <Info size={12} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-[10px] font-bold">
              التأصيل الشرعي والدليل الموثق
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: '/verify', params: { q: titleAr } } as never)}
            style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
            className="flex-row-reverse items-center gap-1 rounded-xl border px-2.5 py-1"
          >
            <ShieldCheck size={12} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
              توثيق سريع
            </Text>
          </Pressable>
        </View>

        <View className="flex-row items-center gap-1.5">
          {quranRef ? (
            <Pressable
              onPress={handleOpenInQuran}
              style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
              className="flex-row-reverse items-center gap-1 rounded-xl border px-2.5 py-1"
            >
              <BookOpen size={12} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                افتحها في المصحف
              </Text>
            </Pressable>
          ) : null}

          {onToggleFavorite ? (
            <Pressable
              onPress={onToggleFavorite}
              style={{
                backgroundColor: isFavorite ? theme.coralSoftBg : theme.surfaceElevated,
                borderColor: isFavorite ? theme.coral : theme.border,
              }}
              className="w-7 h-7 rounded-xl border items-center justify-center"
            >
              <Heart size={13} color={isFavorite ? theme.coral : theme.textMuted} />
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              void handleShare();
            }}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
            className="w-7 h-7 rounded-xl border items-center justify-center"
          >
            <Share2 size={13} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
