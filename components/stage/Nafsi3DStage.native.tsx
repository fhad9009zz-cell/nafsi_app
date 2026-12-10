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
import { Hero3DBackdrop } from '@/components/stage/Hero3DBackdrop.native';
import { SkiaHeroStage } from '@/components/stage/SkiaHeroStage.native';
import { SCENE_ASSETS } from '@/constants/sceneAssets';
import { shouldPreferLightSkia } from '@/lib/deviceCapability';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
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
    latitude,
    isQuranPlaying,
    isDuaWindow,
    sunnahDone,
    onSceneTap,
  },
  ref
) {
  const hasCustomGlb = Boolean(glbUrl && /^https:\/\//i.test(glbUrl.trim()));
  const webViewRef = useRef<WebView>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const graphicsQuality = useAppPrefsStore((s) => s.graphicsQuality);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const preferLightSkia = shouldPreferLightSkia(graphicsQuality, reduceMotion);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetMode>('hero');
  const [actionTrigger, setActionTrigger] = useState<{
    type: StageActionType;
    seq: number;
  } | null>(null);

  const shouldRenderWebView = hasCustomGlb && !fallbackActive && !preferLightSkia;

  const initialHtml = useMemo(
    () =>
      shouldRenderWebView
        ? buildNafsiThreeHtml({
            gender,
            phase,
            posture,
            evolutionLevel,
            auraBoost,
            transitiveStarsCount,
            glbUrl,
          })
        : '',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shouldRenderWebView, glbUrl]
  );

  useEffect(() => {
    setEngineReady(false);
    setFallbackActive(false);
  }, [glbUrl]);

  useEffect(() => {
    if (!shouldRenderWebView || engineReady) return;
    const timeout = setTimeout(() => {
      if (!engineReady) setFallbackActive(true);
    }, 1800);
    return () => clearTimeout(timeout);
  }, [engineReady, shouldRenderWebView]);

  const sendPauseCommand = useCallback(
    (paused: boolean) => {
      if (!shouldRenderWebView) return;
      const js = `window.nafsiBridge && window.nafsiBridge.setPaused(${paused ? 'true' : 'false'}); true;`;
      webViewRef.current?.injectJavaScript(js);
    },
    [shouldRenderWebView]
  );

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      sendPauseCommand(AppState.currentState !== 'active');
      return () => {
        setIsScreenFocused(false);
        sendPauseCommand(true);
      };
    }, [sendPauseCommand])
  );

  useEffect(() => {
    if (!shouldRenderWebView) return;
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
  }, [isScreenFocused, sendPauseCommand, shouldRenderWebView]);

  useEffect(() => {
    if (!shouldRenderWebView || !engineReady) return;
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
    shouldRenderWebView,
    engineReady,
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
      if (!shouldRenderWebView) {
        setActionTrigger((prev) => ({
          type: action,
          seq: (prev?.seq ?? 0) + 1,
        }));
        return;
      }
      const js = `window.nafsiBridge && window.nafsiBridge.playAction(${JSON.stringify(action)}); true;`;
      webViewRef.current?.injectJavaScript(js);
    },
    setCameraPreset: (preset) => {
      if (!shouldRenderWebView) {
        setCameraPreset(preset);
        return;
      }
      const js = `window.nafsiBridge && window.nafsiBridge.setCameraPreset(${JSON.stringify(preset)}); true;`;
      webViewRef.current?.injectJavaScript(js);
    },
    setAutoRotate: (enabled) => {
      if (!shouldRenderWebView) return;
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

  if (!shouldRenderWebView) {
    if (!preferLightSkia && SCENE_ASSETS.hero_oasis) {
      return (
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
      );
    }
    return (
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
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <SafeWebView
        ref={webViewRef}
        originWhitelist={['https://*', 'about:blank']}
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
