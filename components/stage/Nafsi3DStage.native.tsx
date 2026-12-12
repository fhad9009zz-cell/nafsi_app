import React, { useImperativeHandle, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Hero3DBackdrop } from '@/components/stage/Hero3DBackdrop.native';
import { LottieSerenityScene } from '@/components/stage/LottieSerenityScene';
import { SkiaHeroStage } from '@/components/stage/SkiaHeroStage.native';
import type {
  CameraPresetMode,
  Nafsi3DStageHandle,
  Nafsi3DStageProps,
  SceneInteractionTarget,
  StageActionType,
} from '@/components/stage/stageTypes';
import { SCENE_ASSETS } from '@/constants/sceneAssets';
import { shouldPreferLightSkia } from '@/lib/deviceCapability';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

export type {
  CameraPresetMode,
  Nafsi3DStageHandle,
  Nafsi3DStageProps,
  SceneInteractionTarget,
  StageActionType,
};

export const Nafsi3DStage = React.forwardRef<
  Nafsi3DStageHandle,
  Nafsi3DStageProps
>(function Nafsi3DStage(
  {
    gender,
    phase,
    posture,
    evolutionLevel,
    auraBoost,
    transitiveStarsCount,
    latitude,
    isQuranPlaying,
    isDuaWindow,
    sunnahDone,
    onSceneTap,
  },
  ref
) {
  const graphicsQuality = useAppPrefsStore((s) => s.graphicsQuality);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const preferLightSkia = shouldPreferLightSkia(graphicsQuality, reduceMotion);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetMode>('hero');
  const [actionTrigger, setActionTrigger] = useState<{
    type: StageActionType;
    seq: number;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    playAction: (action) => {
      setActionTrigger((prev) => ({
        type: action,
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    setCameraPreset: (preset) => {
      setCameraPreset(preset);
    },
    setAutoRotate: () => {},
  }));

  const useDarkBackdrop =
    !preferLightSkia &&
    Boolean(SCENE_ASSETS.hero_oasis) &&
    (phase === 'night' || phase === 'last_third_night');

  return (
    <View style={StyleSheet.absoluteFill}>
      {useDarkBackdrop ? (
        <Hero3DBackdrop
          gender={gender}
          phase={phase}
          posture={posture}
          evolutionLevel={evolutionLevel}
          auraBoost={auraBoost}
          transitiveStarsCount={transitiveStarsCount}
          cameraPreset={cameraPreset}
          actionTrigger={actionTrigger}
          onSceneTap={onSceneTap}
        />
      ) : (
        <SkiaHeroStage
          gender={gender}
          phase={phase}
          posture={posture}
          evolutionLevel={evolutionLevel}
          auraBoost={auraBoost}
          transitiveStarsCount={transitiveStarsCount}
          cameraPreset={cameraPreset}
          latitude={latitude}
          isQuranPlaying={isQuranPlaying}
          isDuaWindow={isDuaWindow}
          sunnahDone={sunnahDone}
          actionTrigger={actionTrigger}
          onSceneTap={onSceneTap}
        />
      )}
      <LottieSerenityScene
        phase={phase}
        evolutionLevel={evolutionLevel}
        isQuranPlaying={isQuranPlaying}
        isDuaWindow={isDuaWindow}
        sunnahDone={sunnahDone}
        actionTrigger={actionTrigger}
      />
    </View>
  );
});
