import { useFocusEffect } from 'expo-router';
import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, StyleSheet, View, type AppStateStatus } from 'react-native';
import {
  WebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';
import { NafsiEnvironmentScene } from '@/components/stage/NafsiEnvironmentScene';
import {
  buildNafsiThreeHtml,
  type CameraPresetMode,
  type Nafsi3DStageHandle,
  type Nafsi3DStageProps,
  type SceneInteractionTarget,
  type StageActionType,
} from '@/components/stage/threeSceneHtml';

export type {
  CameraPresetMode,
  Nafsi3DStageHandle,
  Nafsi3DStageProps,
  SceneInteractionTarget,
  StageActionType,
};

const SafeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & React.RefAttributes<WebView>
>;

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
  const webViewRef = useRef<WebView>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [tapPulseTrigger, setTapPulseTrigger] = useState(0);
  const [isScreenFocused, setIsScreenFocused] = useState(true);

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
    if (engineReady || fallbackActive) return;
    const timeout = setTimeout(() => {
      if (!engineReady) {
        setFallbackActive(true);
      }
    }, 6000);
    return () => clearTimeout(timeout);
  }, [engineReady, fallbackActive]);

  const sendPauseCommand = useCallback((paused: boolean) => {
    const js = `window.nafsiBridge && window.nafsiBridge.setPaused(${paused ? 'true' : 'false'}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      sendPauseCommand(false);
      return () => {
        setIsScreenFocused(false);
        sendPauseCommand(true);
      };
    }, [sendPauseCommand])
  );

  useEffect(() => {
    const sub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const shouldPause =
          nextState === 'background' ||
          nextState === 'inactive' ||
          !isScreenFocused;
        sendPauseCommand(shouldPause);
      }
    );
    return () => sub.remove();
  }, [isScreenFocused, sendPauseCommand]);

  useEffect(() => {
    if (!engineReady || fallbackActive) return;
    const payloadJson = JSON.stringify({
      gender,
      phase,
      posture,
      evolutionLevel,
      auraBoost,
      transitiveStarsCount,
      glbUrl: glbUrl ?? '',
    });
    const js = `window.nafsiBridge && window.nafsiBridge.updateState(${payloadJson}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, [
    engineReady,
    fallbackActive,
    gender,
    phase,
    posture,
    evolutionLevel,
    auraBoost,
    transitiveStarsCount,
    glbUrl,
  ]);

  useImperativeHandle(ref, () => ({
    playAction: (action) => {
      if (fallbackActive) {
        setTapPulseTrigger((p) => p + 1);
        return;
      }
      const js = `window.nafsiBridge && window.nafsiBridge.playAction(${JSON.stringify(action)}); true;`;
      webViewRef.current?.injectJavaScript(js);
    },
    setCameraPreset: (preset) => {
      const js = `window.nafsiBridge && window.nafsiBridge.setCameraPreset(${JSON.stringify(preset)}); true;`;
      webViewRef.current?.injectJavaScript(js);
    },
    setAutoRotate: (enabled) => {
      const js = `window.nafsiBridge && window.nafsiBridge.setAutoRotate(${enabled ? 'true' : 'false'}); true;`;
      webViewRef.current?.injectJavaScript(js);
    },
  }));

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        target?: SceneInteractionTarget;
        whisper?: string;
      };
      if (parsed.type === 'ENGINE_READY') {
        setEngineReady(true);
      } else if (parsed.type === 'ENGINE_FALLBACK') {
        setFallbackActive(true);
      } else if (parsed.type === 'SCENE_TAP') {
        onSceneTap(parsed.target, parsed.whisper);
      }
    } catch {
      // تجاهل آمن
    }
  };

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
      <SafeWebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: initialHtml, baseUrl: 'https://nafsi.app/' }}
        style={{ flex: 1, backgroundColor: '#0B0F14' }}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        androidLayerType="hardware"
        onMessage={handleMessage}
        onError={() => setFallbackActive(true)}
      />
    </View>
  );
});
