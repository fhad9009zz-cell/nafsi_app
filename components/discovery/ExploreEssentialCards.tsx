import { useRouter } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiCardShapeClass, useNafsiTheme } from '@/constants/theme';

export function ExploreEssentialCards() {
  const theme = useNafsiTheme();
  const cardShape = useNafsiCardShapeClass();
  const router = useRouter();

  return (
    <View className="gap-2.5 mt-1">
      <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1">
        التحقق والعلم الشرعي الموثوق
      </Text>

      <Pressable
        onPress={() => router.push('/verify' as never)}
        style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
        className={`${cardShape} p-4 gap-2.5 active:opacity-85`}
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">
              اسأل وتحقق (منهج موثوق)
            </Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              بحث مباشر عبر الدرر السنية والمكتبات السعودية الرسمية (ابن باز، اللجنة الدائمة، ابن عثيمين، الفوزان)
            </Text>
          </View>
          <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
            <ShieldCheck size={22} color={theme.gold} />
          </View>
        </View>

        <View className="flex-row flex-wrap gap-2">
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/verify', params: { cat: 'fiqh_worship' } } as never); }} style={{ backgroundColor: theme.sageSoftBg, minHeight: 36 }} className="rounded-xl px-3.5 py-2 justify-center">
            <Text style={{ color: theme.sage }} className="text-[11px] font-bold leading-4">دليلك في الطهارة والصلاة</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/verify', params: { cat: 'shubuhat' } } as never); }} style={{ backgroundColor: theme.surfaceElevated, minHeight: 36 }} className="rounded-xl px-3.5 py-2 justify-center">
            <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold leading-4">الشبهات والردود</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/verify', params: { cat: 'hadith_check' } } as never); }} style={{ backgroundColor: theme.goldSoftBg, minHeight: 36 }} className="rounded-xl px-3.5 py-2 justify-center">
            <Text style={{ color: theme.gold }} className="text-[11px] font-bold leading-4">فحص الأحاديث</Text>
          </Pressable>
        </View>
      </Pressable>
    </View>
  );
}
