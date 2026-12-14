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
  const onLayout = (e: LayoutChangeEvent) => { const rw = Math.round(e.nativeEvent.layout.width), rh = Math.round(e.nativeEvent.layout.height); if (rw > 0 && rh > 0) setBox((p) => (Math.abs(p.width - rw) < 2 && Math.abs(p.height - rh) < 2 ? p : { width: rw, height: rh })); };
  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      <SkiaAtmosphere width={box.width} height={box.height} phase={phase} evolutionLevel={evolutionLevel} auraBoost={auraBoost} />
    </View>
  );
});
