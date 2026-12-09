import { useRouter } from 'expo-router';
import { Eye, Moon, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

interface ExploreShieldCardsProps {
  leftForAllahCount?: number;
}

export function ExploreShieldCards({ leftForAllahCount = 0 }: ExploreShieldCardsProps) {
  const theme = useNafsiTheme();
  const router = useRouter();

  return (
    <View className="gap-3">
      <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1 mt-1">
        العفة وغض البصر
      </Text>

      <Pressable
        onPress={() => router.push({ pathname: '/gaze', params: { tab: 'covenant' } } as never)}
        style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
        className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <View className="flex-row items-center justify-between gap-2 mb-0.5">
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                غض البصر وحفظ الجوارح
              </Text>
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold shrink-0">
                {leftForAllahCount} ثبات
              </Text>
            </View>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              توثيق «تركتُه لله» والعوض النبوي، آيات وسنن غض البصر، وضوابط
              العفة والخلوة، ونافذة «حوار هادئ»
            </Text>
          </View>
          <View style={{ backgroundColor: theme.sageSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
            <Eye size={22} color={theme.sage} />
          </View>
        </View>

        <View className="flex-row flex-wrap gap-1.5">
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/gaze', params: { tab: 'covenant' } } as never); }} style={{ backgroundColor: theme.sageSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">تركتُه لله والعوض</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/gaze', params: { tab: 'verses' } } as never); }} style={{ backgroundColor: theme.surfaceElevated, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.textPrimary }} className="text-[10px] font-bold">آيات وسنن غض البصر</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/gaze', params: { tab: 'dialogue' } } as never); }} style={{ backgroundColor: theme.goldSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">حوار هادئ</Text>
          </Pressable>
        </View>
      </Pressable>

      <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1 mt-2">
        الحجاب والستر الشرعي
      </Text>

      <Pressable
        onPress={() => router.push({ pathname: '/modesty', params: { tab: 'quran' } })}
        style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
        className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">الحجاب والستر الشرعي</Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              آيات الحجاب بالتفاسير السلفية الـ 5 (النور والأحزاب)، سنة الصحابيات، وأحكام النقاب والمحارم والزينة
            </Text>
          </View>
          <View style={{ backgroundColor: theme.goldSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
            <ShieldCheck size={22} color={theme.gold} />
          </View>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/modesty', params: { tab: 'quran' } }); }} style={{ backgroundColor: theme.goldSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">آيات الحجاب والتفاسير الـ 5</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/modesty', params: { tab: 'sunnah' } }); }} style={{ backgroundColor: theme.surfaceElevated, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.textPrimary }} className="text-[10px] font-bold">سنة الصحابيات</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/modesty', params: { tab: 'fiqh' } }); }} style={{ backgroundColor: theme.sageSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">أحكام الحجاب والستر</Text>
          </Pressable>
        </View>
      </Pressable>

      <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1 mt-2">
        السحر والرقية الشرعية
      </Text>

      <Pressable
        onPress={() => router.push({ pathname: '/ruqyah', params: { tab: 'ruqyah' } } as never)}
        style={{ backgroundColor: theme.surface, borderColor: theme.coral }}
        className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">السحر والرقية الشرعية</Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              متتبع الرقية التفاعلي ووصفة 7 ورقات السدر عند ابن باز، حقيقة السحر، وبروتوكول التحصين والبدع الـ 7 المحرمة
            </Text>
          </View>
          <View style={{ backgroundColor: theme.coralSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
            <ShieldAlert size={22} color={theme.coral} />
          </View>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/ruqyah', params: { tab: 'ruqyah' } } as never); }} style={{ backgroundColor: theme.sageSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">متتبع الرقية والسدر</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/ruqyah', params: { tab: 'bidah' } } as never); }} style={{ backgroundColor: theme.coralSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.coral }} className="text-[10px] font-bold">السحر والتحصين والبدع</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/duas', params: { tab: 'radar' } }); }} style={{ backgroundColor: theme.goldSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">مرصد التحذير</Text>
          </Pressable>
        </View>
      </Pressable>

      <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1 mt-2">
        آداب الرؤيا والتحصين الليلي
      </Text>

      <Pressable
        onPress={() => router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never)}
        style={{ backgroundColor: theme.surface, borderColor: theme.violet }}
        className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">آداب الرؤيا والحلم والإسعاف الليلي</Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              فئة مستقلة: زر «أفزعتني رؤيا» بالخطوات النبوية الست، التقسيم الثلاثي، وفتاوى العلماء ومنع أي مفسر آلي أو رموز
            </Text>
          </View>
          <View style={{ backgroundColor: 'rgba(126, 107, 158, 0.14)' }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
            <Moon size={22} color={theme.violet} />
          </View>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never); }} style={{ backgroundColor: theme.coralSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.coral }} className="text-[10px] font-bold">إسعاف «أفزعتني رؤيا»</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/dreams', params: { tab: 'types' } } as never); }} style={{ backgroundColor: 'rgba(126, 107, 158, 0.14)', minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.violet }} className="text-[10px] font-bold">التقسيم الثلاثي</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/dreams', params: { tab: 'scholars' } } as never); }} style={{ backgroundColor: theme.goldSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">الفتاوى والشواهد</Text>
          </Pressable>
        </View>
      </Pressable>

      <Text style={{ color: theme.textMuted }} className="text-xs font-black text-right px-1 mt-2">
        الأنبياء والمتون الموثوقة
      </Text>

      <Pressable
        onPress={() => router.push({ pathname: '/prophets', params: { tab: 'timeline' } } as never)}
        style={{ backgroundColor: theme.surface, borderColor: theme.sky }}
        className="rounded-3xl border p-4 gap-2.5 active:opacity-85"
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mb-0.5">موسوعة الأنبياء والمتون السلفية</Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
              سير الرسل الـ 25، خصائص النبي ﷺ وتحريم التجسيد، تنقية الإسرائيليات والأعداد الضعيفة، وخريطة المتون الأوفلاين
            </Text>
          </View>
          <View style={{ backgroundColor: 'rgba(78, 128, 152, 0.14)' }} className="w-12 h-12 rounded-2xl items-center justify-center shrink-0">
            <Sparkles size={22} color={theme.sky} />
          </View>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/prophets', params: { tab: 'timeline' } } as never); }} style={{ backgroundColor: 'rgba(78, 128, 152, 0.14)', minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.sky }} className="text-[10px] font-bold">الأنبياء (25)</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/prophets', params: { tab: 'muhammad' } } as never); }} style={{ backgroundColor: theme.coralSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.coral }} className="text-[10px] font-bold">تحريم التجسيد</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/prophets', params: { tab: 'purification' } } as never); }} style={{ backgroundColor: theme.goldSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">تنقية الإسرائيليات</Text>
          </Pressable>
          <Pressable onPress={(e) => { e.stopPropagation(); router.push({ pathname: '/prophets', params: { tab: 'books' } } as never); }} style={{ backgroundColor: theme.sageSoftBg, minHeight: 32 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold">المتون الأوفلاين</Text>
          </Pressable>
        </View>
      </Pressable>
    </View>
  );
}
