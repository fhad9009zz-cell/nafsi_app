import { BookOpen } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

interface QuranEntranceVeilProps {
  ready: boolean;
  surahName: string;
  pageNumber: number;
  paperBg: string;
  paperSurface: string;
  inkColor: string;
  accentSage: string;
  accentGold: string;
  borderCol: string;
}

export function QuranEntranceVeil({
  ready,
  surahName,
  pageNumber,
  paperBg,
  paperSurface,
  inkColor,
  accentSage,
  accentGold,
  borderCol,
}: QuranEntranceVeilProps) {
  const [dismissed, setDismissed] = useState(false);
  const [minDelayPassed, setMinDelayPassed] = useState(false);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0.96);

  useEffect(() => {
    scale.value = withTiming(1, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
    const minT = setTimeout(() => setMinDelayPassed(true), 220);
    const maxT = setTimeout(() => setDismissed(true), 1200);
    return () => {
      clearTimeout(minT);
      clearTimeout(maxT);
    };
  }, [scale]);

  useEffect(() => {
    if (!ready || !minDelayPassed || dismissed) return;
    opacity.value = withTiming(0, {
      duration: 250,
      easing: Easing.out(Easing.quad),
    });
    scale.value = withTiming(1.03, {
      duration: 250,
      easing: Easing.out(Easing.quad),
    });
    const doneT = setTimeout(() => setDismissed(true), 265);
    return () => clearTimeout(doneT);
  }, [ready, minDelayPassed, dismissed, opacity, scale]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (dismissed) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        animStyle,
        {
          backgroundColor: paperBg,
          zIndex: 40,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
        },
      ]}
    >
      <View
        style={{ backgroundColor: paperSurface, borderColor: accentGold }}
        className="w-full max-w-sm rounded-3xl border px-6 py-7 items-center"
      >
        <View
          style={{ backgroundColor: paperBg, borderColor: borderCol }}
          className="w-16 h-16 rounded-2xl border items-center justify-center mb-4"
        >
          <BookOpen size={30} color={accentGold} />
        </View>
        <Text
          style={{
            color: accentGold,
            fontFamily: 'UthmanicHafs',
            fontSize: 23,
            lineHeight: 40,
          }}
          className="text-center mb-2"
        >
          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
        </Text>
        <Text style={{ color: inkColor }} className="text-base font-black text-center">
          {surahName}
        </Text>
        <Text style={{ color: accentSage }} className="text-xs font-bold text-center mt-1">
          مصحف المدينة • صفحة {pageNumber}
        </Text>
      </View>
    </Animated.View>
  );
}
