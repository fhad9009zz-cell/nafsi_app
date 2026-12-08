import { useRouter } from 'expo-router';
import {
  BookOpen,
  Compass,
  HandHeart,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { getSurahMeta, searchQuranOffline } from '@/lib/quranDb';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranSearchHit } from '@/types/quran';

export default function ExploreTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const lastPage = useQuranStore((s) => s.lastPage);
  const lastSurah = useQuranStore((s) => s.lastSurah);
  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const leftForAllahCount = useDhikrStore((s) => s.leftForAllahCount);

  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<QuranSearchHit[]>([]);

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setHits([]);
      return;
    }

    const timer = setTimeout(() => {
      void searchQuranOffline(trimmed, 15).then((res) => {
        if (active) setHits(res);
      });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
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
            placeholder="بحث ذكي في القرآن (مثلاً: آية الكرسي، البقرة 255، الصرط)..."
            placeholderTextColor={theme.textMuted}
            style={{ color: theme.textPrimary }}
            className="flex-1 text-xs text-right"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')}>
              <X size={15} color={theme.textMuted} />
            </Pressable>
          ) : null}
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
              نتائج البحث الذكي ({hits.length}) — اضغط للانتقال وتظليل الآية
            </Text>
            {hits.map((h) => (
              <Pressable
                key={`${h.surah}-${h.ayah}`}
                onPress={() =>
                  router.push({
                    pathname: '/quran',
                    params: {
                      page: String(h.page),
                      surah: String(h.surah),
                      ayah: String(h.ayah),
                    },
                  })
                }
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-2xl p-3"
              >
                <View className="flex-row items-center justify-between mb-1">
                  <View className="flex-row items-center gap-1.5">
                    <Text
                      style={{ color: theme.sage }}
                      className="text-[11px] font-bold"
                    >
                      ص {h.page}
                    </Text>
                    {h.matchHintAr ? (
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[10px]"
                      >
                        • {h.matchHintAr}
                      </Text>
                    ) : null}
                  </View>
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
        ) : query.trim().length >= 2 ? (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-2xl border p-4 mb-5"
          >
            <Text
              style={{ color: theme.textMuted }}
              className="text-xs text-center"
            >
              لم يُعثر على مطابقة قريبة؛ جرّب كتابة كلمتين أو رقم السورة والآية
              (مثل: 2:255).
            </Text>
          </View>
        ) : null}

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
            نص عثماني مضبوط برواية حفص وبخط مجمع الملك فهد الحديث، مع تلوين
            التجويد الآمن بـ Skia، المحاور الموضوعية، التفسير الميسر والسعدي
            وابن كثير، وموسوعة الوقف والسكت.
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

        <View className="gap-3">
          <Pressable
            onPress={() => router.push('/tasbih')}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-4 flex-row items-center justify-end gap-3 active:opacity-85"
          >
            <View className="flex-1 items-end">
              <View className="flex-row items-center gap-2 mb-0.5">
                <Text
                  style={{ color: theme.sage }}
                  className="text-[10px] font-bold"
                >
                  {totalTasbeehCount} تسبيحة
                </Text>
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-bold"
                >
                  التسبيح بالأنامل والمشاهد الكونية
                </Text>
              </View>
              <Text
                style={{ color: theme.textMuted }}
                className="text-[11px] text-right leading-5"
              >
                يد تسبح بالأنامل (بلا سبحة خرز) + تدوير صيغ دبر الصلاة الأربع +
                مشاهد زبد البحر وغراس الجنة والميزان
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="w-12 h-12 rounded-2xl items-center justify-center"
            >
              <Compass size={22} color={theme.sage} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/duas')}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-4 flex-row items-center justify-end gap-3 active:opacity-85"
          >
            <View className="flex-1 items-end">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-bold mb-0.5"
              >
                مُرشد الدعاء والأسماء الحسنى والأنبياء
              </Text>
              <Text
                style={{ color: theme.textMuted }}
                className="text-[11px] text-right leading-5"
              >
                أدعية الأنبياء الاثني عشر، أذكار الصباح والمساء والنوم والصحابة،
                ومرصد التحذير من الأحاديث الضعيفة
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="w-12 h-12 rounded-2xl items-center justify-center"
            >
              <HandHeart size={22} color={theme.gold} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/modesty')}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-4 flex-row items-center justify-end gap-3 active:opacity-85"
          >
            <View className="flex-1 items-end">
              <View className="flex-row items-center gap-2 mb-0.5">
                <Text
                  style={{ color: theme.coral }}
                  className="text-[10px] font-bold"
                >
                  {leftForAllahCount} ثبات
                </Text>
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-bold"
                >
                  حراسة الجوارح والعوض («تركتُه لله»)
                </Text>
              </View>
              <Text
                style={{ color: theme.textMuted }}
                className="text-[11px] text-right leading-5"
              >
                ملجأ عملي لغض البصر وحفظ اللسان وتقوى الخلوات مع التذكير بالعوض
                الرباني الفوري
              </Text>
            </View>
            <View
              style={{ backgroundColor: theme.coralSoftBg }}
              className="w-12 h-12 rounded-2xl items-center justify-center"
            >
              <ShieldCheck size={22} color={theme.coral} />
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
