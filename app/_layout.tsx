import '../global.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  type Theme,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  AppState,
  I18nManager,
  Platform,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BannedGate } from '@/components/BannedGate';
import { BiometricLockGate } from '@/components/settings/BiometricLockGate';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FloatingQuranMiniPlayer } from '@/components/quran/FloatingQuranMiniPlayer';
import { GlobalQuranAudioHost } from '@/components/quran/GlobalQuranAudioHost';
import { GOOGLE_OAUTH_CONFIG } from '@/constants/config';
import { useNafsiTheme } from '@/constants/theme';
import { completeOAuthCallbackUrl } from '@/lib/auth';
import { startCloudSyncWatchers, syncUserProgressWithCloudAsync } from '@/lib/cloudSync';
import { registerTaskInteractiveCategoriesAsync, rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';
import { syncAutoLocationIfPermittedAsync } from '@/lib/autoLocation';
import { MAX_ARABIC_FONT_SCALE } from '@/lib/deviceCapability';
import { ensureQuranDatabaseReady } from '@/lib/quranDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

if (Platform.OS !== 'web' && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}
const TextDefaults = Text as unknown as { defaultProps?: { maxFontSizeMultiplier?: number } };
if (!TextDefaults.defaultProps) TextDefaults.defaultProps = {};
TextDefaults.defaultProps.maxFontSizeMultiplier = MAX_ARABIC_FONT_SCALE;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
    },
  },
});

function RootNavigatorShell() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [fontsLoaded, fontError] = useFonts({
    UthmanicHafs: require('../assets/fonts/UthmanicHafs.ttf'),
  });

  const isInitialized = useAuthStore((s) => s.isInitialized);
  const authUserId = useAuthStore((s) => s.user?.id ?? null);
  const syncedUidRef = React.useRef<string | null>(null);
  useEffect(() => {
    if (isInitialized && authUserId && syncedUidRef.current !== authUserId) {
      syncedUidRef.current = authUserId;
      void syncUserProgressWithCloudAsync(authUserId).catch(() => {});
    }
    if (!authUserId) syncedUidRef.current = null;
  }, [isInitialized, authUserId]);
  const startupPermissionsDone = useAppPrefsStore((s) => s.startupPermissionsDone);
  const welcomeRedirectedRef = React.useRef(false);
  useEffect(() => {
    if (isInitialized && !startupPermissionsDone && !welcomeRedirectedRef.current) {
      welcomeRedirectedRef.current = true;
      router.replace('/welcome' as never);
    }
  }, [isInitialized, startupPermissionsDone, router]);
  const banInfo = useAuthStore((s) => s.banInfo);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const refreshSecurityStatus = useAuthStore((s) => s.refreshSecurityStatus);
  const initializePresenceLifecycle = usePresenceStore(
    (s) => s.initializePresenceLifecycle
  );

  useEffect(() => {
    const unsubscribeAuth = initializeAuth();
    const unsubscribePresence = initializePresenceLifecycle();
    const unsubscribeCloudSync = startCloudSyncWatchers();
    const dbWarmTimer = setTimeout(() => {
      void ensureQuranDatabaseReady();
      void syncAutoLocationIfPermittedAsync().catch(() => {});
      void registerTaskInteractiveCategoriesAsync().catch(() => {});
      void rescheduleIfPermittedSilentAsync().catch(() => {});
    }, 120);
    const appSub = AppState.addEventListener('change', (st) => { if (st === 'active') void rescheduleIfPermittedSilentAsync().catch(() => {}); });

    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      if (url.includes(GOOGLE_OAUTH_CONFIG.callbackPath)) {
        void (async () => {
          const result = await completeOAuthCallbackUrl(url);
          if (!result.error) {
            await refreshSecurityStatus();
            if (result.isRecovery || useAuthStore.getState().isPasswordRecovery) {
              router.replace('/auth-callback');
            } else {
              router.replace('/(tabs)');
            }
          }
        })();
      }
    };

    void Linking.getInitialURL().then(handleDeepLink);
    const linkSub = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => {
      clearTimeout(dbWarmTimer);
      unsubscribeAuth();
      unsubscribePresence();
      unsubscribeCloudSync();
      appSub.remove();
      linkSub.remove();
    };
  }, [
    initializeAuth,
    initializePresenceLifecycle,
    refreshSecurityStatus,
    router,
  ]);

  if (!isInitialized || (!fontsLoaded && !fontError)) {
    return (
      <View
        style={{ backgroundColor: theme.background }}
        className="flex-1 items-center justify-center px-6"
      >
        <ActivityIndicator size="large" color={theme.sage} />
        <Text
          style={{ color: theme.textSecondary }}
          className="mt-4 text-sm font-medium"
        >
          جارٍ تهيئة «أفق التزكية» والمصحف المحلي...
        </Text>
      </View>
    );
  }

  if (banInfo.isBanned) {
    return <BannedGate />;
  }

  return (
    <BiometricLockGate>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          animation: 'fade_from_bottom',
        }}
      >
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
        <Stack.Screen
          name="auth"
          options={{
            presentation: 'modal',
            headerShown: false,
            contentStyle: { backgroundColor: theme.background },
          }}
        />
        <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
      </Stack>
      <GlobalQuranAudioHost />
      <FloatingQuranMiniPlayer />
    </BiometricLockGate>
  );
}

export default function RootLayout() {
  const theme = useNafsiTheme();
  const navTheme = useMemo<Theme>(() => {
    const base = theme.isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: theme.isDark,
      colors: {
        ...base.colors,
        primary: theme.sage,
        background: theme.background,
        card: theme.surface,
        text: theme.textPrimary,
        border: theme.border,
        notification: theme.gold,
      },
    };
  }, [theme]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.background }}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: theme.background }}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={navTheme}>
            <ErrorBoundary>
              <StatusBar
                style={theme.isDark ? 'light' : 'dark'}
              />
              <RootNavigatorShell />
            </ErrorBoundary>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
