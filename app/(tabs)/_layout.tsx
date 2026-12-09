import * as Haptics from 'expo-haptics';
import { Tabs, useRouter } from 'expo-router';
import { BookOpen, Compass, Sparkles, User, Users } from 'lucide-react-native';
import React from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

export default function TabsLayout() {
  const theme = useNafsiTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: false,
        freezeOnBlur: false,
        animation: 'none',
        sceneStyle: { backgroundColor: theme.background },
        tabBarActiveTintColor: theme.tabActive,
        tabBarInactiveTintColor: theme.tabInactive,
        tabBarStyle: {
          backgroundColor: theme.tabBarBg,
          borderTopColor: theme.tabBarBorder,
          borderTopWidth: 1,
          height: 66 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          lineHeight: 16,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="quran-tab"
        options={{
          title: 'القرآن',
          tabBarIcon: ({ color, size }) => (
            <View
              style={{
                backgroundColor: theme.goldSoftBg,
                borderColor: theme.gold,
              }}
              className="w-10 h-7 rounded-full border items-center justify-center"
            >
              <BookOpen color={theme.gold ?? color} size={size - 2} />
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            if (Platform.OS !== 'web') {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {}
              );
            }
            router.push('/quran');
          },
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'الاكتشاف',
          tabBarIcon: ({ color, size }) => (
            <Compass color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: 'نفسي',
          tabBarIcon: ({ color, size, focused }) => (
            <View
              style={{
                backgroundColor: focused
                  ? theme.sageSoftBg
                  : theme.surfaceElevated,
                borderColor: focused ? theme.sage : theme.border,
              }}
              className="w-10 h-7 rounded-full border items-center justify-center"
            >
              <Sparkles color={focused ? theme.sage : color} size={size - 1} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="majalis"
        options={{
          title: 'المجالس',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'أنا',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="support"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
