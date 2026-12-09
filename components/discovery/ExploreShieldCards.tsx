import { useRouter } from 'expo-router';
import { HeartHandshake, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

export function ExploreShieldCards() {
  const theme = useNafsiTheme();
  const router = useRouter();

  return (
    <View className="gap-3">
      <Pressable
        onPress={() =>
          router.push({ pathname: '/modesty', params: { tab: 'shield' } })
        }
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.sage,
        }}
        className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-end gap-3">
          <View className="flex-1 items-end">
            <Text
              style={{ color: theme.textPrimary }}
              className="text-sm font-black mb-0.5"
            >
              درع العفاف والستر و«حوار هادئ»
            </Text>
            <Text
              style={{ color: theme.textMuted }}
              className="text-[11px] text-right leading-5"
            >
              آيات الستر بالتفاسير السلفية الـ 5 (يوسف 23 والقصص 25 والنور والأحزاب)،
              سنة الصحابة، فقه الرجل والمرأة، والتوعية الشبابية اللطيفة
            </Text>
          </View>
          <View
            style={{ backgroundColor: theme.sageSoftBg }}
            className="w-12 h-12 rounded-2xl items-center justify-center"
          >
            <HeartHandshake size={22} color={theme.sage} />
          </View>
        </View>
        <View className="flex-row-reverse flex-wrap gap-1.5">
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              router.push({ pathname: '/modesty', params: { tab: 'shield' } });
            }}
            style={{ backgroundColor: theme.sageSoftBg }}
            className="rounded-xl px-2.5 py-1"
          >
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
              الآيات والتفاسير الـ 5
            </Text>
          </Pressable>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              router.push({ pathname: '/modesty', params: { tab: 'dialogue' } });
            }}
            style={{ backgroundColor: theme.goldSoftBg }}
            className="rounded-xl px-2.5 py-1"
          >
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
              نافذة «حوار هادئ»
            </Text>
          </Pressable>
        </View>
      </Pressable>

      <Pressable
        onPress={() =>
          router.push({ pathname: '/modesty', params: { tab: 'ruqyah' } })
        }
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.coral,
        }}
        className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-end gap-3">
          <View className="flex-1 items-end">
            <Text
              style={{ color: theme.textPrimary }}
              className="text-sm font-black mb-0.5"
            >
              حصن التوحيد من السحر والرقية ووصفة السدر
            </Text>
            <Text
              style={{ color: theme.textMuted }}
              className="text-[11px] text-right leading-5"
            >
              بروتوكول الإبطال، 7 ورقات السدر عند ابن باز، متتبع الرقية التفاعلي
              (الأعراف ويونس وطه والمعوذات)، التنبيه الطبي، والبدع الـ 7
            </Text>
          </View>
          <View
            style={{ backgroundColor: theme.coralSoftBg }}
            className="w-12 h-12 rounded-2xl items-center justify-center"
          >
            <ShieldCheck size={22} color={theme.coral} />
          </View>
        </View>
        <View className="flex-row-reverse flex-wrap gap-1.5">
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              router.push({ pathname: '/modesty', params: { tab: 'ruqyah' } });
            }}
            style={{ backgroundColor: theme.sageSoftBg }}
            className="rounded-xl px-2.5 py-1"
          >
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
              متتبع الرقية والسدر
            </Text>
          </Pressable>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              router.push({ pathname: '/modesty', params: { tab: 'bidah' } });
            }}
            style={{ backgroundColor: theme.coralSoftBg }}
            className="rounded-xl px-2.5 py-1"
          >
            <Text style={{ color: theme.coral }} className="text-[10px] font-bold">
              البدع الـ 7 وأصول السحر
            </Text>
          </Pressable>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              router.push({ pathname: '/duas', params: { tab: 'radar' } });
            }}
            style={{ backgroundColor: theme.goldSoftBg }}
            className="rounded-xl px-2.5 py-1"
          >
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
              مرصد التحذير
            </Text>
          </Pressable>
        </View>
      </Pressable>
    </View>
  );
}
