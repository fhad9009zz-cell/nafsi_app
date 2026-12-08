import * as Haptics from 'expo-haptics';
import React, { memo, useEffect } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SCENE_ASSETS } from '@/constants/sceneAssets';
import type { SkiaHeroStageProps } from '@/components/stage/SkiaHeroStage.native';
import type { SceneInteractionTarget } from '@/components/stage/threeSceneHtml';
import type { DayAtmospherePhase } from '@/types/phase2';

const PHASE_TINTS: Record<DayAtmospherePhase, string> = {
  last_third_night: 'rgba(10, 16, 36, 0.45)',
  fajr_dawn: 'rgba(28, 42, 72, 0.25)',
  morning_duha: 'rgba(255, 248, 225, 0.04)',
  midday_asr: 'rgba(218, 165, 85, 0.08)',
  maghrib_sunset: 'rgba(140, 68, 48, 0.16)',
  night: 'rgba(11, 17, 32, 0.48)',
};

export const Hero3DBackdrop = memo(function Hero3DBackdrop({
  phase,
  cameraPreset,
  actionTrigger,
  onSceneTap,
}: SkiaHeroStageProps) {
  const scale = useSharedValue(cameraPreset === 'hero' ? 1.04 : 1);
  const pulse = useSharedValue(1);

  useEffect(() => {
    scale.value = withTiming(cameraPreset === 'hero' ? 1.04 : 1, {
      duration: 450,
      easing: Easing.out(Easing.cubic),
    });
  }, [cameraPreset, scale]);

  useEffect(() => {
    if (!actionTrigger) return;
    pulse.value = withSequence(
      withTiming(1.025, { duration: 150 }),
      withTiming(1, { duration: 220 })
    );
  }, [actionTrigger, pulse]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value * pulse.value }],
  }));

  const tapZone = (target: SceneInteractionTarget, whisper: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    pulse.value = withSequence(
      withTiming(1.018, { duration: 120 }),
      withTiming(1, { duration: 180 })
    );
    onSceneTap(target, whisper);
  };

  if (!SCENE_ASSETS.hero_oasis) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, animStyle]}>
        <Image
          source={SCENE_ASSETS.hero_oasis}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      </Animated.View>

      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: PHASE_TINTS[phase] },
        ]}
      />

      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Pressable
          style={{ position: 'absolute', top: '12%', left: '10%', width: '80%', height: '28%' }}
          onPress={() =>
            tapZone('sky', '﴿أَفَلَا يَنظُرُونَ إِلَى السَّمَاءِ كَيْفَ خُلِقَتْ﴾ — سبحان الله')
          }
        />
        <Pressable
          style={{ position: 'absolute', top: '42%', left: '66%', width: '28%', height: '24%' }}
          onPress={() =>
            tapZone('flora', 'غراس الجنة: سبحان الله والحمد لله ولا إله إلا الله والله أكبر')
          }
        />
        <Pressable
          style={{ position: 'absolute', top: '52%', left: '62%', width: '20%', height: '16%' }}
          onPress={() => tapZone('lantern', 'اللهم اجعل في قلبي نوراً وفي بصري نوراً')}
        />
        <Pressable
          style={{ position: 'absolute', top: '58%', left: '4%', width: '32%', height: '24%' }}
          onPress={() => tapZone('water', 'ألا بذكر الله تطمئن القلوب — سبحان الله وبحمده')}
        />
        <Pressable
          style={{ position: 'absolute', top: '40%', left: '34%', width: '32%', height: '34%' }}
          onPress={() => tapZone('hero', 'سبحان الله وبحمده، سبحان الله العظيم')}
        />
      </View>
    </View>
  );
});
