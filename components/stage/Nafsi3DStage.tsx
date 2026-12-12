import React, { useImperativeHandle, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { LottieSerenityScene } from '@/components/stage/LottieSerenityScene';
import { SkiaAtmosphere } from '@/components/stage/SkiaAtmosphere';
import type {
  CameraPresetMode,
  Nafsi3DStageHandle,
  Nafsi3DStageProps,
  SceneInteractionTarget,
  StageActionType,
} from '@/components/stage/stageTypes';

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
    phase,
    evolutionLevel,
    auraBoost,
    isQuranPlaying,
    isDuaWindow,
    sunnahDone,
  },
  ref
) {
  const { width, height } = useWindowDimensions();
  const [box, setBox] = useState({ width: width || 390, height: height || 800 });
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
    setCameraPreset: () => {},
    setAutoRotate: () => {},
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w > 0 && h > 0) setBox({ width: w, height: h });
  };

  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      <SkiaAtmosphere
        width={box.width}
        height={box.height}
        phase={phase}
        evolutionLevel={evolutionLevel}
        auraBoost={auraBoost}
      />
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
