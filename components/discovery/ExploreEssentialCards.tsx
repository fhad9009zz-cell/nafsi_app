import { useRouter } from 'expo-router';
import { Bell, BookOpen, Compass, HandHeart, Lock, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useState } from 'react';
import { OemAdhanGuideModal } from '@/components/settings/OemAdhanGuideModal';
import { Pressable, Text, View } from 'react-native';
import { useNafsiCardShapeClass, useNafsiTheme } from '@/constants/theme';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';

export function ExploreEssentialCards({ leftForAllahCount = 0 }: { leftForAllahCount?: number }) {
  const theme = useNafsiTheme();
  const cardShape = useNafsiCardShapeClass();
  const [oemGuideOpen, setOemGuideOpen] = useState(false);
  const router = useRouter();
  const { notificationsGranted, exactAlarmGranted } = useAndroidAlarmReadiness();
  void cardShape;
  const alarmReady = notificationsGranted && exactAlarmGranted;

  return (
    <View className="gap-3">
      <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1">
        رحلتك اليومية والتحقق الموثوق
      </Text>

      <Pressable onPress={() => router.push('/verify' as never)} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2.5 active:opacity-85">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">اسأل وتحقق (منهج موثوق)</Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              فحص الأحاديث المنتشرة والشبهات وأحكام العبادات بمرجعية الدرر السنية وابن باز وابن عثيمين واللجنة الدائمة
            </Text>
          </View>
          <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
            <ShieldCheck size={22} color={theme.gold} />
          </View>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/verify', params: { cat: 'fiqh_worship' } } as never); }} style={{ backgroundColor: theme.sageSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">دليلك في الطهارة والصلاة</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/verify', params: { cat: 'shubuhat' } } as never); }} style={{ backgroundColor: theme.surfaceElevated, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.textPrimary }} className="text-[10px] font-bold">الشبهات والردود</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/verify', params: { cat: 'hadith_check' } } as never); }} style={{ backgroundColor: theme.goldSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">فحص الأحاديث</Text>
          </Pressable>
        </View>
      </Pressable>

      <Pressable onPress={() => router.push({ pathname: '/duas', params: { tab: 'adhkar' } })} style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-3xl border p-4 flex-row items-center justify-between gap-3 active:opacity-85">
        <View className="flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">سنن النبي ﷺ في اليوم والليلة</Text>
          <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
            أذكار الاستيقاظ والوضوء والأذان والمسجد والطعام واللباس وكفارة المجلس والسفر وسنن الفصول والأيام
          </Text>
        </View>
        <View style={{ backgroundColor: theme.sageSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
          <Compass size={22} color={theme.sage} />
        </View>
      </Pressable>

      <View className="flex-row gap-2.5">
        <Pressable onPress={() => router.push({ pathname: '/duas', params: { tab: 'asma' } })} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-1 rounded-3xl border p-3.5 gap-2 active:opacity-85">
          <View style={{ backgroundColor: theme.goldSoftBg }} className="w-10 h-10 rounded-2xl items-center justify-center self-end">
            <Sparkles size={18} color={theme.gold} />
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">تدبر أسماء الله الحسنى</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">99 اسماً من كلام السعدي وابن عثيمين والبدر مع أدعيتها</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/quran')} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-1 rounded-3xl border p-3.5 gap-2 active:opacity-85">
          <View style={{ backgroundColor: theme.sageSoftBg }} className="w-10 h-10 rounded-2xl items-center justify-center self-end">
            <BookOpen size={18} color={theme.sage} />
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">رحلة القارئ المتقن</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">التجويد ووردك اليومي والمراجعة المتدرجة</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-2.5">
        <Pressable onPress={() => router.push('/' as never)} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-1 rounded-3xl border p-3.5 gap-2 active:opacity-85">
          <View className="flex-row items-center justify-between">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">{leftForAllahCount} سرية</Text>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="w-9 h-9 rounded-2xl items-center justify-center">
              <Lock size={16} color={theme.sage} />
            </View>
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">خلوتي مع الله (سجل سري)</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">متابعة محلية خاصة بلا نقاط علنية أو مقارنة</Text>
        </Pressable>

        <Pressable onPress={() => setOemGuideOpen(true)} style={{ backgroundColor: theme.surface, borderColor: alarmReady ? theme.sage : theme.coral }} className="flex-1 rounded-3xl border p-3.5 gap-2 active:opacity-85">
          <View className="flex-row items-center justify-between">
            <Text style={{ color: alarmReady ? theme.sage : theme.coral }} className="text-[10px] font-bold">{alarmReady ? 'مُؤمّن' : 'يحتاج ضبطاً'}</Text>
            <View style={{ backgroundColor: alarmReady ? theme.sageSoftBg : theme.coralSoftBg }} className="w-9 h-9 rounded-2xl items-center justify-center">
              <Bell size={16} color={alarmReady ? theme.sage : theme.coral} />
            </View>
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">تأكد من وصول الأذان</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">{alarmReady ? 'اضغط لمراجعة استثناء البطارية' : 'اضغط لتفعيل الإشعارات والمنبه'}</Text>
        </Pressable>
      </View>
    <OemAdhanGuideModal visible={oemGuideOpen} onClose={() => setOemGuideOpen(false)} />
    </View>
  );
}
