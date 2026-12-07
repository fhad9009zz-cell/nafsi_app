import { useRouter } from 'expo-router';
import {
  BookOpen,
  Compass,
  HandHeart,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { getSurahMeta, searchQuranOffline } from '@/lib/quranDb';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranSearchHit } from '@/types/quran';

export default function ExploreTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const lastPage = useQuranStore((s) => s.lastPage);
  const lastSurah = useQuranStore((s) => s.lastSurah);

  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<QuranSearchHit[]>([]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (query.trim().length < 2) {
        if (active) setHits([]);
        return;
      }
      const res = await searchQuranOffline(query, 15);
      if (active) setHits(res);
    };
    void run();
    return () => {
      active = false;
    };
  }, [query]);

  const lastSurahMeta = getSurahMeta(lastSurah);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between mb-4">
          <View
            style={{ backgroundColor: theme.sageSoftBg }}
            className="flex-row items-center gap-1 rounded-full px-3 py-1"
          >
            <Sparkles size={13} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
              يعمل 100% بدون إنترنت
            </Text>
          </View>
          <Text
            style={{ color: theme.textPrimary }}
            className="text-2xl font-black"
          >
            الاكتشاف
          </Text>
        </View>

        {/* خانة البحث الذكية الفورية في القرآن الكريم */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2 mb-4"
        >
          <Search size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث في آيات القرآن الكريم (مثل: الله لا إله إلا هو)..."
            placeholderTextColor={theme.textMuted}
            style={{ color: theme.textPrimary }}
            className="flex-1 text-xs text-right"
          />
        </View>

        {hits.length > 0 ? (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-3.5 mb-5 gap-2"
          >
            <Text
              style={{ color: theme.sage }}
              className="text-xs font-bold text-right mb-1"
            >
              نتائج البحث ({hits.length})
            </Text>
            {hits.map((h) => (
              <Pressable
                key={`${h.surah}-${h.ayah}`}
                onPress={() =>
                  router.push({
                    pathname: '/quran',
                    params: { page: String(h.page) },
                  })
                }
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-2xl p-3"
              >
                <View className="flex-row items-center justify-between mb-1">
                  <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                    ص {h.page}
                  </Text>
                  <Text style={{ color: theme.gold }} className="text-xs font-bold">
                    {h.surahName} • آية {h.ayah}
                  </Text>
                </View>
                <Text
                  style={{
                    color: theme.textPrimary,
                    fontFamily: 'UthmanicHafs',
                    fontSize: 17,
                    lineHeight: 28,
                  }}
                  className="text-right"
                >
                  {h.uthmaniText}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* بطاقة المصحف الشريف الكامل 604 صفحة */}
        <Pressable
          onPress={() => router.push('/quran')}
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.gold,
          }}
          className="rounded-3xl border p-5 mb-4 active:opacity-90"
        >
          <View className="flex-row items-center justify-between mb-3">
            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="rounded-full px-3 py-1"
            >
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
                604 صفحات كاملة
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-lg font-black"
              >
                القرآن الكريم والتدبر
              </Text>
              <BookOpen size={20} color={theme.gold} />
            </View>
          </View>

          <Text
            style={{ color: theme.textSecondary }}
            className="text-xs text-right leading-5 mb-4"
          >
            نص عثماني مضبوط برواية حفص وبخط مجمع الملك فهد الحديث، مع التفسير
            الميسر الفوري عند لمس أي آية، وشرح علامات الوقف الست، ووضع القراءة
            الكامل بلا مشتتات.
          </Text>

          <View className="flex-row items-center justify-between gap-2 mb-3">
            <View
              style={{ backgroundColor: theme.sage }}
              className="rounded-2xl px-4 py-2.5"
            >
              <Text className="text-white text-xs font-bold">
                متابعة من ص {lastPage}
              </Text>
            </View>

            <Text
              style={{ color: theme.textPrimary }}
              className="text-xs font-bold"
            >
              آخر موضع: {lastSurahMeta.name}
            </Text>
          </View>

          <View className="flex-row-reverse flex-wrap gap-2">
            {[
              { label: 'سورة الفاتحة', surah: '1' },
              { label: 'سورة الكهف', surah: '18' },
              { label: 'سورة الملك', surah: '67' },
              { label: 'سورة يس', surah: '36' },
            ].map((quick) => (
              <Pressable
                key={quick.surah}
                onPress={() =>
                  router.push({
                    pathname: '/quran',
                    params: { surah: quick.surah },
                  })
                }
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-xl px-3 py-1.5"
              >
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-[11px] font-bold"
                >
                  {quick.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>

        {/* شبكة الأقسام القادمة في المراحل 4 و 5 */}
        <View className="gap-3">
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-4 flex-row items-center justify-end gap-3"
          >
            <View className="flex-1 items-end">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-bold"
              >
                التسبيح بالأنامل ومشاهد الأذكار (المرحلة 4)
              </Text>
              <Text
                style={{ color: theme.textMuted }}
                className="text-[11px] text-right mt-0.5"
              >
                يد تسبح بالأنامل (بلا سبحة خرز) مع مشاهد زبد البحر وغراس الجنة
                والشجرة اليابسة
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="w-11 h-11 rounded-2xl items-center justify-center"
            >
              <Compass size={20} color={theme.sage} />
            </View>
          </View>

          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-4 flex-row items-center justify-end gap-3"
          >
            <View className="flex-1 items-end">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-bold"
              >
                مُرشد الدعاء والأسماء الحسنى (المرحلة 4)
              </Text>
              <Text
                style={{ color: theme.textMuted }}
                className="text-[11px] text-right mt-0.5"
              >
                أدعية الأنبياء الاثني عشر في القرآن وفقه التوسل المنقى عقدياً
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="w-11 h-11 rounded-2xl items-center justify-center"
            >
              <HandHeart size={20} color={theme.gold} />
            </View>
          </View>

          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-4 flex-row items-center justify-end gap-3"
          >
            <View className="flex-1 items-end">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-bold"
              >
                حراسة الجوارح وميزان الأحاديث الثلاثي
              </Text>
              <Text
                style={{ color: theme.textMuted }}
                className="text-[11px] text-right mt-0.5"
              >
                العوض الرباني «تركتُه لله» ومرصد التحذير من الأذكار الضعيفة
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.coralSoftBg }}
              className="w-11 h-11 rounded-2xl items-center justify-center"
            >
              <ShieldCheck size={20} color={theme.coral} />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
