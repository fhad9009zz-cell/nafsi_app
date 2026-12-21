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

  const baseTabBarStyle = {
    height: 64 + bottomPad,
    paddingBottom: bottomPad,
    paddingTop: 7,
    paddingHorizontal: 6,
    borderTopWidth: 0,
    borderTopColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  };

  return (
    <Tabs
      screenOptions={({ route }) => {
        const isHome = route.name === 'index';

        return {
          headerShown: false,
          lazy: true,
          freezeOnBlur: false,
          animation: 'fade',
          sceneStyle: { backgroundColor: theme.background },
          tabBarActiveTintColor: isHome ? '#FFFFFF' : theme.tabActive,
          tabBarInactiveTintColor: isHome ? 'rgba(255, 255, 255, 0.82)' : theme.tabInactive,
          tabBarAllowFontScaling: false,
          tabBarStyle: isHome
            ? {
                ...baseTabBarStyle,
                position: 'absolute' as const,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'transparent',
              }
            : {
                ...baseTabBarStyle,
                backgroundColor: theme.background,
              },
          tabBarItemStyle: { paddingVertical: 2, justifyContent: 'center' },
          tabBarLabelStyle: { fontSize: 10.5, lineHeight: 14, fontWeight: '700', marginTop: 2 },
        };
      }}
    >
      <Tabs.Screen
        name="quran-tab"
        options={{
          title: 'القرآن',
          tabBarIcon: ({ color, focused }) => (
            <TabPill focused={focused} bg={theme.goldSoftBg} border={theme.gold}>
              <BookOpen color={focused ? theme.gold : color} size={19} />
            </TabPill>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            router.push('/quran');
          },
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'الاكتشاف',
          tabBarIcon: ({ color, focused }) => (
            <TabPill focused={focused} bg={theme.sageSoftBg} border={theme.sage}>
              <Compass color={focused ? theme.sage : color} size={19} />
            </TabPill>
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: 'نفسي',
          tabBarIcon: ({ color, focused }) => (
            <TabPill focused={focused} bg="rgba(255, 255, 255, 0.24)" border="rgba(255, 255, 255, 0.55)">
              <Sparkles color={focused ? '#FFFFFF' : color} size={19} />
            </TabPill>
          ),
        }}
      />
      <Tabs.Screen
        name="majalis"
        options={{
          title: 'سؤال وجواب',
          tabBarIcon: ({ color, focused }) => (
            <TabPill focused={focused} bg={theme.sageSoftBg} border={theme.sage}>
              <HelpCircle color={focused ? theme.sage : color} size={19} />
            </TabPill>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'أنا',
          tabBarIcon: ({ color, focused }) => (
            <TabPill focused={focused} bg={theme.sageSoftBg} border={theme.sage}>
              <User color={focused ? theme.sage : color} size={19} />
            </TabPill>
          ),
        }}
      />
    </Tabs>
  );
}