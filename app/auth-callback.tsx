import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { completeOAuthCallbackUrl } from '@/lib/auth';
import { useAuthStore } from '@/store/useAuthStore';

export default function AuthCallbackScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const incomingUrl = Linking.useURL();
  const refreshSecurityStatus = useAuthStore((s) => s.refreshSecurityStatus);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const processCallback = async () => {
      let targetUrl = incomingUrl;
      if (!targetUrl && Platform.OS === 'web' && typeof window !== 'undefined') {
        targetUrl = window.location.href;
      }
      if (!targetUrl) {
        targetUrl = await Linking.getInitialURL();
      }

      if (!targetUrl) {
        if (active) {
          router.replace('/');
        }
        return;
      }

      const result = await completeOAuthCallbackUrl(targetUrl);
      if (!active) return;

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      await refreshSecurityStatus();
      if (active) {
        router.replace('/');
      }
    };

    void processCallback();

    return () => {
      active = false;
    };
  }, [incomingUrl, refreshSecurityStatus, router]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View className="flex-1 items-center justify-center px-6">
        {errorMessage ? (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="w-full max-w-sm rounded-3xl border p-6 items-center"
          >
            <Text
              style={{ color: theme.coral }}
              className="text-base font-bold mb-2 text-center"
            >
              تعذر إكمال تسجيل الدخول
            </Text>
            <Text
              style={{ color: theme.textSecondary }}
              className="text-sm text-center mb-5"
            >
              {errorMessage}
            </Text>
            <Pressable
              onPress={() => router.replace('/auth')}
              style={{ backgroundColor: theme.sage }}
              className="w-full rounded-2xl py-3 items-center"
            >
              <Text className="text-white font-bold text-sm">
                العودة لصفحة الدخول
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="items-center">
            <ActivityIndicator size="large" color={theme.sage} />
            <Text
              style={{ color: theme.textSecondary }}
              className="mt-4 text-sm font-semibold"
            >
              جارٍ توثيق حسابك والعودة إلى «نفسي»...
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
