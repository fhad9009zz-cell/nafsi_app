import { useRouter, useSegments } from 'expo-router';
import { BookOpen, ChevronLeft, ChevronRight, Pause, Play, Square, Volume2 } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { getReciterMeta } from '@/lib/quranAudioTimings';
import { getSurahMeta } from '@/lib/quranDb';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';

export function FloatingQuranMiniPlayer() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const segments = useSegments();
  const insets = useSafeAreaInsets();

  const isActive = useQuranAudioStore((s) => s.isActive);
  const isPlaying = useQuranAudioStore((s) => s.isPlaying);
  const isLoading = useQuranAudioStore((s) => s.isLoading);
  const isFullSurahMode = useQuranAudioStore((s) => s.isFullSurahMode);
  const reciterId = useQuranAudioStore((s) => s.reciterId);
  const activeAyah = useQuranAudioStore((s) => s.activeAyah);
  const togglePlayPause = useQuranAudioStore((s) => s.togglePlayPause);
  const skipAyah = useQuranAudioStore((s) => s.skipAyah);
  const stopAudio = useQuranAudioStore((s) => s.stopAudio);

  const firstSeg = segments[0];
  if (!isActive || !activeAyah || firstSeg === 'quran' || firstSeg === 'welcome' || firstSeg === 'auth' || firstSeg === 'auth-callback') {
    return null;
  }

  const inTabs = firstSeg === '(tabs)';
  const bottomOffset = inTabs ? 68 + insets.bottom : 14 + insets.bottom;
  const surahName = getSurahMeta(activeAyah.surah).name;
  const reciterLabel = getReciterMeta(reciterId).label;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: bottomOffset,
        zIndex: 50,
      }}
    >
      <View
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.gold,
          shadowColor: '#000000',
          shadowOpacity: 0.14,
          shadowRadius: 10,
          elevation: 6,
        }}
        className="flex-row items-center justify-between rounded-2xl border px-3 py-2 gap-2"
      >
        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={stopAudio}
            accessibilityRole="button"
            accessibilityLabel="إيقاف التلاوة"
            style={{ backgroundColor: theme.coralSoftBg }}
            className="w-10 h-10 rounded-xl items-center justify-center"
          >
            <Square size={14} color={theme.coral} />
          </Pressable>

          <Pressable
            onPress={togglePlayPause}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'إيقاف مؤقت للتلاوة' : 'استئناف التلاوة'}
            style={{ backgroundColor: theme.sage }}
            className="w-10 h-10 rounded-xl items-center justify-center"
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : isPlaying ? (
              <Pause size={15} color="#FFFFFF" />
            ) : (
              <Play size={15} color="#FFFFFF" />
            )}
          </Pressable>

          <Pressable
            onPress={() => skipAyah(-1)}
            accessibilityRole="button"
            accessibilityLabel="الآية السابقة"
            style={{ backgroundColor: theme.surfaceElevated }}
            className="w-8 h-9 rounded-xl items-center justify-center"
          >
            <ChevronRight size={15} color={theme.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() => skipAyah(1)}
            accessibilityRole="button"
            accessibilityLabel="الآية التالية"
            style={{ backgroundColor: theme.surfaceElevated }}
            className="w-8 h-9 rounded-xl items-center justify-center"
          >
            <ChevronLeft size={15} color={theme.textPrimary} />
          </Pressable>
        </View>

        <Pressable
          onPress={() =>
            router.push({
              pathname: '/quran',
              params: {
                page: String(activeAyah.page),
                surah: String(activeAyah.surah),
                ayah: String(activeAyah.ayah),
              },
            })
          }
          className="flex-1 flex-row items-center justify-end gap-2"
        >
          <View className="items-end flex-1">
            <Text
              numberOfLines={1}
              style={{ color: theme.textPrimary }}
              className="text-xs font-bold"
            >
              {surahName}
              {isFullSurahMode ? ' (تلاوة السورة)' : ` • آية ${activeAyah.ayah}`}
            </Text>
            <Text
              numberOfLines={1}
              style={{ color: theme.textMuted }}
              className="text-[10px]"
            >
              {reciterLabel} • اضغط للرجوع للآية
            </Text>
          </View>
          <View
            style={{ backgroundColor: theme.goldSoftBg }}
            className="w-9 h-9 rounded-xl items-center justify-center"
          >
            {isPlaying ? (
              <Volume2 size={16} color={theme.gold} />
            ) : (
              <BookOpen size={16} color={theme.gold} />
            )}
          </View>
        </Pressable>
      </View>
    </View>
  );
}
