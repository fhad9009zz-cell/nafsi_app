import '../global.css';
import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { configureRTL } from '../src/utils/rtl';
import { ThemeProvider, useTheme } from '../src/theme';
import { NavigationProvider } from '../src/navigation/NavigationContext';
import { bindQueryAppState, queryClient } from '../src/lib/queryClient';
import { bindSupabaseAppStateRefresh } from '../src/lib/supabase';
import { initLocalDatabase } from '../src/db/localDb';
import { useAppStore } from '../src/store/useAppStore';
import { useAuthStore } from '../src/store/useAuthStore';
import { registerAdhanNotificationListeners } from '../src/services/adhanNotificationService';

function RootGuardNavigator(): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuest = useAuthStore((s) => s.isGuest);
  const isBanned = useAuthStore((s) => s.isBanned);

  if (!isInitialized) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.background,
          padding: 24,
        }}
      >
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text
          style={{
            marginTop: 14,
            color: colors.textSecondary,
            fontSize: 14,
            fontWeight: '600',
          }}
        >
          جارٍ تهيئة تطبيق نفسي بأمان...
        </Text>
      </View>
    );
  }

  const canEnterApp = (isAuthenticated || isGuest) && !isBanned;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={canEnterApp} redirectTo="/login">
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!canEnterApp} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

export default function RootLayout(): React.JSX.Element {
  useEffect(() => {
    try {
      configureRTL();
    } catch {
      // استمرار آمن
    }

    let cleanupAuth: (() => void) | undefined;
    const stopQuery = bindQueryAppState();
    const stopSupabase = bindSupabaseAppStateRefresh();
    const stopAdhanListeners = registerAdhanNotificationListeners();

    void (async () => {
      await initLocalDatabase();
      await useAppStore.getState().hydrateFromDb();
      cleanupAuth = await useAuthStore.getState().initializeAuth();
    })();

    return () => {
      stopQuery();
      stopSupabase();
      stopAdhanListeners();
      cleanupAuth?.();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <NavigationProvider>
              <RootGuardNavigator />
            </NavigationProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
