import React, { useImperativeHandle } from 'react';
import { StyleSheet, View } from 'react-native';
import { SkiaHeroStage } from '@/components/stage/SkiaHeroStage.native';
import type { CameraPresetMode, NafsiSerenityStageHandle, NafsiSerenityStageProps, SceneInteractionTarget, StageActionType } from '@/components/stage/stageTypes';

export type { CameraPresetMode, NafsiSerenityStageHandle, NafsiSerenityStageProps, SceneInteractionTarget, StageActionType };

export const NafsiSerenityStage = React.forwardRef<NafsiSerenityStageHandle, NafsiSerenityStageProps>(function NafsiSerenityStage(
  { phase, evolutionLevel, auraBoost, transitiveStarsCount, latitude, isQuranPlaying, isDuaWindow, sunnahDone, dayProgressRatio, isRaining, onSceneTap }, ref
) {
  useImperativeHandle(ref, () => ({ playAction: () => {}, setCameraPreset: () => {}, setAutoRotate: () => {} }));
  return (
    <View style={StyleSheet.absoluteFill}>
      <SkiaHeroStage gender="male" phase={phase} posture="sitting" evolutionLevel={evolutionLevel} auraBoost={auraBoost} transitiveStarsCount={transitiveStarsCount} cameraPreset="hero" latitude={latitude} isQuranPlaying={isQuranPlaying} isDuaWindow={isDuaWindow} sunnahDone={sunnahDone} dayProgressRatio={dayProgressRatio} isRaining={isRaining} actionTrigger={null} onSceneTap={onSceneTap} />
    </View>
  );
});
