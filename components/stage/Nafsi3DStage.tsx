import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NafsiEnvironmentScene } from '@/components/stage/NafsiEnvironmentScene';
import {
  buildNafsiThreeHtml,
  type CameraPresetMode,
  type Nafsi3DStageHandle,
  type Nafsi3DStageProps,
  type SceneInteractionTarget,
  type StageActionType,
  type ThreeScenePropsPayload,
} from '@/components/stage/threeSceneHtml';

export type {
  CameraPresetMode,
  Nafsi3DStageHandle,
  Nafsi3DStageProps,
  SceneInteractionTarget,
  StageActionType,
};

interface BridgeWindow extends Window {
  nafsiBridge?: {
    updateState: (p: ThreeScenePropsPayload) => void;
    playAction: (a: StageActionType) => void;
    setCameraPreset: (preset: CameraPresetMode) => void;
    setAutoRotate: (enabled: boolean) => void;
  };
}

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
    glbUrl,
    onSceneTap,
  },
  ref
) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [tapPulseTrigger, setTapPulseTrigger] = useState(0);

  const initialHtml = useMemo(
    () =>
      buildNafsiThreeHtml({
        gender,
        phase,
        posture,
        evolutionLevel,
        auraBoost,
        transitiveStarsCount,
        glbUrl,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const win = iframeRef.current?.contentWindow as BridgeWindow | undefined;
    win?.nafsiBridge?.updateState({
      gender,
      phase,
      posture,
      evolutionLevel,
      auraBoost,
      transitiveStarsCount,
      glbUrl,
    });
  }, [gender, phase, posture, evolutionLevel, auraBoost, transitiveStarsCount, glbUrl]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleMessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data) as {
          type?: string;
          target?: SceneInteractionTarget;
          whisper?: string;
        };
        if (parsed.type === 'SCENE_TAP') {
          onSceneTap(parsed.target, parsed.whisper);
        } else if (parsed.type === 'ENGINE_FALLBACK') {
          setFallbackActive(true);
        }
      } catch {
        // تجاهل آمن
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onSceneTap]);

  useImperativeHandle(ref, () => ({
    playAction: (action) => {
      if (fallbackActive) {
        setTapPulseTrigger((p) => p + 1);
        return;
      }
      const win = iframeRef.current?.contentWindow as BridgeWindow | undefined;
      win?.nafsiBridge?.playAction(action);
    },
    setCameraPreset: (preset) => {
      const win = iframeRef.current?.contentWindow as BridgeWindow | undefined;
      win?.nafsiBridge?.setCameraPreset(preset);
    },
    setAutoRotate: (enabled) => {
      const win = iframeRef.current?.contentWindow as BridgeWindow | undefined;
      win?.nafsiBridge?.setAutoRotate(enabled);
    },
  }));

  if (fallbackActive) {
    return (
      <NafsiEnvironmentScene
        phase={phase}
        posture={posture}
        evolutionLevel={evolutionLevel}
        auraBoost={auraBoost}
        transitiveStarsCount={transitiveStarsCount}
        tapPulseTrigger={tapPulseTrigger}
      />
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      {React.createElement('iframe', {
        ref: iframeRef,
        srcDoc: initialHtml,
        style: {
          width: '100%',
          height: '100%',
          border: 'none',
          backgroundColor: '#0B0F14',
        },
        title: 'Nafsi 3D Stage',
      })}
    </View>
  );
});
