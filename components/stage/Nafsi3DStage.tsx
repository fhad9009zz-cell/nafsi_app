import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NafsiEnvironmentScene } from '@/components/stage/NafsiEnvironmentScene';
import {
  buildNafsiThreeHtml,
  type Nafsi3DStageHandle,
  type Nafsi3DStageProps,
  type ThreeScenePropsPayload,
} from '@/components/stage/threeSceneHtml';

export type { Nafsi3DStageHandle, Nafsi3DStageProps };

export const Nafsi3DStage = React.forwardRef<
  Nafsi3DStageHandle,
  Nafsi3DStageProps
>(function Nafsi3DStage(
  {
    phase,
    posture,
    evolutionLevel,
    auraBoost,
    transitiveStarsCount,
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
        phase,
        posture,
        evolutionLevel,
        auraBoost,
        transitiveStarsCount,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const win = iframeRef.current?.contentWindow as
      | (Window & {
          nafsiBridge?: {
            updateState: (p: ThreeScenePropsPayload) => void;
          };
        })
      | undefined;
    win?.nafsiBridge?.updateState({
      phase,
      posture,
      evolutionLevel,
      auraBoost,
      transitiveStarsCount,
    });
  }, [phase, posture, evolutionLevel, auraBoost, transitiveStarsCount]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleMessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data) as { type?: string };
        if (parsed.type === 'SCENE_TAP') {
          onSceneTap();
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
      const win = iframeRef.current?.contentWindow as
        | (Window & {
            nafsiBridge?: {
              playAction: (a: 'Tasbeeh' | 'Jump') => void;
            };
          })
        | undefined;
      win?.nafsiBridge?.playAction(action);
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
