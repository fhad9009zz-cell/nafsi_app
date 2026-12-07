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
  type Nafsi3DStageHandle,
  type Nafsi3DStageProps,
} from '@/components/stage/threeSceneHtml';

export type { Nafsi3DStageHandle, Nafsi3DStageProps };

const SafeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & React.RefAttributes<WebView>
>;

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
  const webViewRef = useRef<WebView>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [tapPulseTrigger, setTapPulseTrigger] = useState(0);
  const [isScreenFocused, setIsScreenFocused] = useState(true);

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
      phase,
      posture,
      evolutionLevel,
      auraBoost,
      transitiveStarsCount,
    });
    const js = `window.nafsiBridge && window.nafsiBridge.updateState(${payloadJson}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, [
    engineReady,
    fallbackActive,
    phase,
    posture,
    evolutionLevel,
    auraBoost,
    transitiveStarsCount,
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
  }));

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as { type?: string };
      if (parsed.type === 'ENGINE_READY') {
        setEngineReady(true);
      } else if (parsed.type === 'ENGINE_FALLBACK') {
        setFallbackActive(true);
      } else if (parsed.type === 'SCENE_TAP') {
        onSceneTap();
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
