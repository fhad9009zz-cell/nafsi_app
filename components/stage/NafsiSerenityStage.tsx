import React, { useImperativeHandle, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { SkiaAtmosphere } from '@/components/stage/SkiaAtmosphere';
import type { CameraPresetMode, NafsiSerenityStageHandle, NafsiSerenityStageProps, SceneInteractionTarget, StageActionType } from '@/components/stage/stageTypes';

export type { CameraPresetMode, NafsiSerenityStageHandle, NafsiSerenityStageProps, SceneInteractionTarget, StageActionType };

export const NafsiSerenityStage = React.forwardRef<NafsiSerenityStageHandle, NafsiSerenityStageProps>(function NafsiSerenityStage(
  { phase, evolutionLevel, auraBoost }, ref
) {
  const { width, height } = useWindowDimensions();
  const [box, setBox] = useState({ width: width || 390, height: height || 800 });
  useImperativeHandle(ref, () => ({ playAction: () => {}, setCameraPreset: () => {}, setAutoRotate: () => {} }));
  const onLayout = (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (w > 0 && h > 0) setBox({ width: w, height: h }); };
  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      <SkiaAtmosphere width={box.width} height={box.height} phase={phase} evolutionLevel={evolutionLevel} auraBoost={auraBoost} />
    </View>
  );
});
