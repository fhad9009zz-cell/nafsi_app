import * as Haptics from 'expo-haptics';
import { Tabs, useRouter } from 'expo-router';
import { BookOpen, Compass, HelpCircle, Sparkles, User } from 'lucide-react-native';
import React from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

function TabPill({ focused, children, bg, border }: { focused: boolean; children: React.ReactNode; bg: string; border: string }) {
  return (
    <View style={{ backgroundColor: focused ? bg : 'transparent', borderColor: focused ? border : 'transparent' }} className="w-11 h-7 rounded-full border items-center justify-center">
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const theme = useNafsiTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const bottomPad = Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false, lazy: true, freezeOnBlur: false, animation: 'fade',
        sceneStyle: { backgroundColor: theme.background },
        tabBarActiveTintColor: theme.tabActive, tabBarInactiveTintColor: theme.tabInactive,
        tabBarAllowFontScaling: false,
        tabBarStyle: { backgroundColor: theme.tabBarBg, borderTopColor: theme.tabBarBorder, borderTopWidth: 1, height: 64 + bottomPad, paddingBottom: bottomPad, paddingTop: 7,
          paddingHorizontal: 6 },
        tabBarItemStyle: { paddingVertical: 2, justifyContent: 'center' },
        tabBarLabelStyle: { fontSize: 10.5, lineHeight: 14, fontWeight: '700', marginTop: 2 },
      }}
    >
      <Tabs.Screen name="quran-tab" options={{ title: 'القرآن', tabBarIcon: ({ color, focused }) => <TabPill focused={focused} bg={theme.goldSoftBg} border={theme.gold}><BookOpen color={focused ? theme.gold : color} size={19} /></TabPill> }} listeners={{ tabPress: (e) => { e.preventDefault(); if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); router.push('/quran'); } }} />
      <Tabs.Screen name="explore" options={{ title: 'الاكتشاف', tabBarIcon: ({ color, focused }) => <TabPill focused={focused} bg={theme.sageSoftBg} border={theme.sage}><Compass color={focused ? theme.sage : color} size={19} /></TabPill> }} />
      <Tabs.Screen name="index" options={{ title: 'نفسي', tabBarIcon: ({ color, focused }) => <TabPill focused={focused} bg={theme.sageSoftBg} border={theme.sage}><Sparkles color={focused ? theme.sage : color} size={19} /></TabPill> }} />
      <Tabs.Screen name="majalis" options={{ title: 'سؤال وجواب', tabBarIcon: ({ color, focused }) => <TabPill focused={focused} bg={theme.sageSoftBg} border={theme.sage}><HelpCircle color={focused ? theme.sage : color} size={19} /></TabPill> }} />
      <Tabs.Screen name="profile" options={{ title: 'أنا', tabBarIcon: ({ color, focused }) => <TabPill focused={focused} bg={theme.sageSoftBg} border={theme.sage}><User color={focused ? theme.sage : color} size={19} /></TabPill> }} />
    </Tabs>
  );
}
