import '../global.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  I18nManager,
  Platform,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BannedGate } from '@/components/BannedGate';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FloatingQuranMiniPlayer } from '@/components/quran/FloatingQuranMiniPlayer';
import { GlobalQuranAudioHost } from '@/components/quran/GlobalQuranAudioHost';
import { GOOGLE_OAUTH_CONFIG } from '@/constants/config';
import { useNafsiTheme } from '@/constants/theme';
import { completeOAuthCallbackUrl } from '@/lib/auth';
import { ensureQuranDatabaseReady } from '@/lib/quranDb';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

if (Platform.OS !== 'web' && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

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
  const banInfo = useAuthStore((s) => s.banInfo);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const refreshSecurityStatus = useAuthStore((s) => s.refreshSecurityStatus);
  const initializePresenceLifecycle = usePresenceStore(
    (s) => s.initializePresenceLifecycle
  );

  useEffect(() => {
    const unsubscribeAuth = initializeAuth();
    const unsubscribePresence = initializePresenceLifecycle();
    const dbWarmTimer = setTimeout(() => {
      void ensureQuranDatabaseReady();
    }, 120);

    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      if (url.includes(GOOGLE_OAUTH_CONFIG.callbackPath)) {
        void (async () => {
          const result = await completeOAuthCallbackUrl(url);
          if (!result.error) {
            await refreshSecurityStatus();
            router.replace('/');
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
          جارٍ تهيئة «نفسي» والمصحف المحلي...
        </Text>
      </View>
    );
  }

  if (banInfo.isBanned) {
    return <BannedGate />;
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="quran"
          options={{
            headerShown: false,
            animation: 'fade_from_bottom',
            animationDuration: 240,
          }}
        />
        <Stack.Screen
          name="tasbih"
          options={{
            headerShown: false,
            animation: 'fade',
            animationDuration: 180,
          }}
        />
        <Stack.Screen
          name="duas"
          options={{
            headerShown: false,
            animation: 'fade',
            animationDuration: 180,
          }}
        />
        <Stack.Screen
          name="modesty"
          options={{
            headerShown: false,
            animation: 'fade',
            animationDuration: 180,
          }}
        />
        <Stack.Screen
          name="auth"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
      </Stack>
      <GlobalQuranAudioHost />
      <FloatingQuranMiniPlayer />
    </>
  );
}

export default function RootLayout() {
  const theme = useNafsiTheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ErrorBoundary>
            <StatusBar style={theme.isDark ? 'light' : 'dark'} />
            <RootNavigatorShell />
          </ErrorBoundary>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
