import { useRouter } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

export default function QuranTabBridgeScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();

  useEffect(() => {
    router.push('/quran');
  }, [router]);

  return (
    <View
      style={{ backgroundColor: theme.background }}
      className="flex-1 items-center justify-center px-6 gap-3"
    >
      <BookOpen size={32} color={theme.gold} />
      <Text style={{ color: theme.textPrimary }} className="text-base font-bold">
        المصحف الشريف
      </Text>
      <Pressable
        onPress={() => router.push('/quran')}
        style={{ backgroundColor: theme.sage }}
        className="rounded-2xl px-5 py-2.5"
      >
        <Text className="text-white text-xs font-bold">فتح المصحف</Text>
      </Pressable>
    </View>
  );
}
