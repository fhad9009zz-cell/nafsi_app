import '../global.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, I18nManager, Platform, Text, View, type AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FloatingQuranMiniPlayer } from '@/components/quran/FloatingQuranMiniPlayer';
import { AdhanFullScreenOverlay } from '@/components/settings/AdhanFullScreenOverlay';
import { GlobalQuranAudioHost } from '@/components/quran/GlobalQuranAudioHost';
import { BiometricLockGate } from '@/components/settings/BiometricLockGate';
import { useNafsiTheme } from '@/constants/theme';
import { markSilentRescheduleRecentlyTriggered, runSingleFlightSilentReschedule } from '@/hooks/useAndroidAlarmReadiness';
import { initInteractiveNotificationListener, setNotificationNavigationHandler, registerTaskInteractiveCategoriesAsync } from '@/lib/adhanNotifications';
import { syncAutoLocationIfPermittedAsync } from '@/lib/autoLocation';
import { MAX_ARABIC_FONT_SCALE } from '@/lib/deviceCapability';
import { startProactiveEngineLifecycle } from '@/lib/proactiveEngine';
import { ensureQuranDatabaseReady } from '@/lib/quranDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { usePrayerStreakStore } from '@/store/usePrayerStreakStore';

if (Platform.OS !== 'web' && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}
const TextDefaults = Text as unknown as { defaultProps?: { maxFontSizeMultiplier?: number } };
if (!TextDefaults.defaultProps) TextDefaults.defaultProps = {};
TextDefaults.defaultProps.maxFontSizeMultiplier = MAX_ARABIC_FONT_SCALE;

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 60_000 } } });

function RootNavigatorShell() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [fontsLoaded, fontError] = useFonts({ UthmanicHafs: require('../assets/fonts/UthmanicHafs.ttf') });
  const [prefsReady, setPrefsReady] = useState(() => useAppPrefsStore.persist.hasHydrated() && usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated());
  const startupPermissionsDone = useAppPrefsStore((s) => s.startupPermissionsDone);
  const welcomeRedirectedRef = useRef(false);
  const didWarmStartupRef = useRef(false);

  useEffect(() => {
    const check = () => { if (useAppPrefsStore.persist.hasHydrated() && usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated()) setPrefsReady(true); };
    check();
    const u1 = useAppPrefsStore.persist.onFinishHydration(check);
    const u2 = usePrayerStreakStore.persist.onFinishHydration(check);
    const u3 = useNafsiStore.persist.onFinishHydration(check);
    return () => { u1?.(); u2?.(); u3?.(); };
  }, []);

  useEffect(() => {
    if (prefsReady && !startupPermissionsDone && !welcomeRedirectedRef.current) {
      welcomeRedirectedRef.current = true;
      router.replace('/welcome' as never);
    }
  }, [prefsReady, startupPermissionsDone, router]);

  useEffect(() => {
    const unsubscribeProactive = startProactiveEngineLifecycle();
    setNotificationNavigationHandler((route, params) => { try { router.push({ pathname: route as never, ...(params ? { params } : {}) } as never); } catch {} });
    const unsubscribeNotifResp = initInteractiveNotificationListener();
    let lastAppState = (AppState.currentState ?? 'active') as AppStateStatus;
    const appStateSub = Platform.OS !== 'web' ? AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && lastAppState !== 'active') {
        // startProactiveEngineLifecycle already runs a single reschedule on resume; record cooldown to prevent overlap
        markSilentRescheduleRecentlyTriggered();
      }
      lastAppState = nextState;
    }) : null;
    return () => {
      appStateSub?.remove();
      unsubscribeProactive();
      setNotificationNavigationHandler(null);
      unsubscribeNotifResp();
    };
  }, []);

  useEffect(() => {
    if (!prefsReady || didWarmStartupRef.current) return;
    didWarmStartupRef.current = true;
    const dbWarmTimer = setTimeout(() => {
      void ensureQuranDatabaseReady().catch(() => {});
      void syncAutoLocationIfPermittedAsync().catch(() => {});
      void registerTaskInteractiveCategoriesAsync().catch(() => {});
      void runSingleFlightSilentReschedule(false).catch(() => {});
    }, 120);
    return () => {
      clearTimeout(dbWarmTimer);
    };
  }, [prefsReady]);

  if (!prefsReady || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ backgroundColor: theme.background }} className="flex-1 items-center justify-center px-6">
        <ActivityIndicator size="large" color={theme.sage} />
        <Text style={{ color: theme.textSecondary }} className="mt-4 text-sm font-medium">جارٍ تهيئة «صحبة القرآن» والمصحف المحلي...</Text>
      </View>
    );
  }

  return (
    <BiometricLockGate>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background }, animation: 'fade_from_bottom' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="quran" options={{ headerShown: false }} />
        <Stack.Screen name="tajweed" options={{ headerShown: false }} />
        <Stack.Screen name="fasting" options={{ headerShown: false }} />
        <Stack.Screen name="tasbih" options={{ headerShown: false }} />
        <Stack.Screen name="duas" options={{ headerShown: false }} />
        <Stack.Screen name="gaze" options={{ headerShown: false }} />
        <Stack.Screen name="modesty" options={{ headerShown: false }} />
        <Stack.Screen name="ruqyah" options={{ headerShown: false }} />
        <Stack.Screen name="dreams" options={{ headerShown: false }} />
        <Stack.Screen name="prophets" options={{ headerShown: false }} />
        <Stack.Screen name="verify" options={{ headerShown: false }} />
        <Stack.Screen name="sadaqah" options={{ headerShown: false }} />
        <Stack.Screen name="privacy" options={{ headerShown: false }} />
        <Stack.Screen name="licenses" options={{ headerShown: false }} />
        <Stack.Screen name="support" options={{ headerShown: false }} />
      </Stack>
      <GlobalQuranAudioHost />
      <FloatingQuranMiniPlayer />
      <AdhanFullScreenOverlay />
    </BiometricLockGate>
  );
}

export default function RootLayout() {
  const theme = useNafsiTheme();
  const navTheme = useMemo<Theme>(() => {
    const base = theme.isDark ? DarkTheme : DefaultTheme;
    return { ...base, dark: theme.isDark, colors: { ...base.colors, primary: theme.sage, background: theme.background, card: theme.surface, text: theme.textPrimary, border: theme.border, notification: theme.gold } };
  }, [theme]);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.background }}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: theme.background }}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={navTheme}><ErrorBoundary><StatusBar style={theme.isDark ? 'light' : 'dark'} /><RootNavigatorShell /></ErrorBoundary></ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}