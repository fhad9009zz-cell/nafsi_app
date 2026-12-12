import LottieView from 'lottie-react-native';
import { Sparkles } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { StageActionType } from '@/components/stage/stageTypes';
import type { DayAtmospherePhase } from '@/types/phase2';

const SERENITY_LOTTIE_SOURCE = require('../../assets/lottie/serenity_halo.json');

class LottieErrorBoundary extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() { return this.state.hasError ? this.props.fallback : this.props.children; }
}

interface LottieSerenitySceneProps {
  phase: DayAtmospherePhase;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  isQuranPlaying?: boolean;
  isDuaWindow?: boolean;
  sunnahDone?: boolean;
  actionTrigger?: { type: StageActionType; seq: number } | null;
}

export function LottieSerenityScene({
  phase,
  evolutionLevel,
  isQuranPlaying = false,
  isDuaWindow = false,
  sunnahDone = false,
}: LottieSerenitySceneProps) {
  const theme = useNafsiTheme();
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const [lottieFailed, setLottieFailed] = useState(false);
  const size = 128 + evolutionLevel * 8;
  const speed = isQuranPlaying ? 1.25 : isDuaWindow || sunnahDone ? 1.05 : 0.78;
  const isNight = phase === 'night' || phase === 'last_third_night';
  const fallbackIcon = <Sparkles size={34} color={theme.gold} />;

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: '23%', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size + 24, height: size + 24, borderRadius: 999,
          backgroundColor: isNight ? 'rgba(200, 164, 93, 0.08)' : 'rgba(255, 255, 255, 0.34)',
          borderColor: isNight ? 'rgba(200, 164, 93, 0.22)' : 'rgba(184, 146, 74, 0.25)',
          borderWidth: 1, alignItems: 'center', justifyContent: 'center',
        }}
      >
        <LottieErrorBoundary fallback={fallbackIcon}>
          {!lottieFailed ? (
            <LottieView
              source={SERENITY_LOTTIE_SOURCE}
              autoPlay={!reduceMotion}
              loop={!reduceMotion}
              speed={speed}
              resizeMode="contain"
              style={{ width: size, height: size }}
              onAnimationFailure={() => setLottieFailed(true)}
            />
          ) : fallbackIcon}
        </LottieErrorBoundary>
      </View>
    </View>
  );
}
