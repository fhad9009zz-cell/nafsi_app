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
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import {
  searchAllExploreSections,
  type ExploreScope,
  type ExploreSearchResult,
} from '@/lib/exploreUniversalSearch';
import { getAyahPageNumber, getSurahMeta } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useQuranStore } from '@/store/useQuranStore';

const SCOPE_LABELS: { id: ExploreScope; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'quran', label: 'القرآن' },
  { id: 'asma_dua', label: 'الأسماء والدعاء' },
  { id: 'adhkar_tasbih', label: 'الأذكار والتسبيح' },
  { id: 'radar_modesty', label: 'التحذير والعفة' },
];

export default function ExploreTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const lastPage = useQuranStore((s) => s.lastPage);
  const lastSurah = useQuranStore((s) => s.lastSurah);
  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);
  const leftForAllahCount = useDhikrStore((s) => s.leftForAllahCount);

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<ExploreScope>('all');
  const [results, setResults] = useState<ExploreSearchResult[]>([]);

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      void searchAllExploreSections(trimmed).then((res) => {
        if (active) setResults(res);
      });
    }, 160);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const filteredResults = useMemo(() => {
    if (scope === 'all') return results.slice(0, 36);
    return results.filter((r) => r.scope === scope).slice(0, 36);
  }, [results, scope]);

  const scopeCounts = useMemo(() => {
    const map: Record<ExploreScope, number> = {
      all: results.length,
      quran: 0,
      asma_dua: 0,
      adhkar_tasbih: 0,
      radar_modesty: 0,
    };
    for (const r of results) map[r.scope] += 1;
    return map;
  }, [results]);

  const navigateResult = (item: ExploreSearchResult) => {
    if (item.target.kind === 'quran') {
      router.push({
        pathname: '/quran',
        params: {
          page: String(item.target.page),
          surah: String(item.target.surah),
          ayah: String(item.target.ayah),
        },
      });
      return;
    }
    if (item.target.kind === 'duas') {
      router.push({
        pathname: '/duas',
        params: { tab: item.target.tab, q: item.target.q },
      });
      return;
    }
    if (item.target.kind === 'tasbih') {
      router.push('/tasbih');
      return;
    }
    router.push('/modesty');
  };

  const scopeBadgeStyle = (s: ExploreSearchResult['scope']) => {
    if (s === 'quran' || s === 'adhkar_tasbih') {
      return { color: theme.sage, bg: theme.sageSoftBg };
    }
    if (s === 'asma_dua') {
      return { color: theme.gold, bg: theme.goldSoftBg };
    }
    return { color: theme.coral, bg: theme.coralSoftBg };
  };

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
          className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2 mb-3"
        >
          <Search size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث في الاكتشاف كله: القرآن، الأسماء الـ 99، الثناء، الأذكار، العفة..."
            placeholderTextColor={theme.textMuted}
            style={{ color: theme.textPrimary }}
            className="flex-1 text-xs text-right"
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => {
                setQuery('');
                setScope('all');
              }}
            >
              <X size={15} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {query.trim().length >= 2 ? (
          <View className="flex-row-reverse flex-wrap gap-1.5 mb-3">
            {SCOPE_LABELS.map((s) => {
              const active = scope === s.id;
              const count = scopeCounts[s.id];
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setScope(s.id)}
                  style={{
                    backgroundColor: active ? theme.sage : theme.surface,
                    borderColor: active ? theme.sage : theme.border,
                  }}
                  className="rounded-xl border px-2.5 py-1"
                >
                  <Text
                    style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                    className="text-[11px] font-bold"
                  >
                    {s.label} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {filteredResults.length > 0 ? (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-3.5 mb-5 gap-2.5"
          >
            <Text
              style={{ color: theme.sage }}
              className="text-xs font-bold text-right mb-0.5"
            >
              نتائج البحث الشامل في الاكتشاف ({filteredResults.length})
            </Text>
            {filteredResults.map((item) => {
              const badge = scopeBadgeStyle(item.scope);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => navigateResult(item)}
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="rounded-2xl p-3 gap-1.5"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View
                      style={{ backgroundColor: badge.bg }}
                      className="rounded-xl px-2 py-0.5"
                    >
                      <Text
                        style={{ color: badge.color }}
                        className="text-[10px] font-bold"
                      >
                        {item.badgeAr}
                      </Text>
                    </View>
                    <Text
                      style={{ color: theme.gold }}
                      className="text-xs font-bold text-right flex-1"
                    >
                      {item.titleAr}
                    </Text>
                  </View>

                  <Text
                    style={
                      item.isUthmani
                        ? {
                            color: theme.textPrimary,
                            fontFamily: 'UthmanicHafs',
                            fontSize: 17,
                            lineHeight: 28,
                          }
                        : {
                            color: theme.textPrimary,
                          }
                    }
                    className={
                      item.isUthmani
                        ? 'text-right'
                        : 'text-xs text-right leading-5'
                    }
                  >
                    {item.bodyAr}
                  </Text>

                  <View className="flex-row-reverse items-center justify-between gap-2">
                    {item.metaAr ? (
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[10px] text-right flex-1"
                      >
                        {item.metaAr}
                      </Text>
                    ) : null}
                    {item.quranJump ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          const q = item.quranJump!;
                          const page = getAyahPageNumber(q.surah, q.ayah);
                          const jump = prepareQuranJumpAndReturn(
                            { ...q, page },
                            item.titleAr,
                            '/duas'
                          );
                          router.push({ pathname: '/quran', params: jump });
                        }}
                        style={{
                          backgroundColor: theme.sageSoftBg,
                          borderColor: theme.sage,
                        }}
                        className="rounded-xl border px-2 py-1 flex-row-reverse items-center gap-1"
                      >
                        <BookOpen size={11} color={theme.sage} />
                        <Text
                          style={{ color: theme.sage }}
                          className="text-[10px] font-bold"
                        >
                          في المصحف
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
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
              لم يُعثر على مطابقة قريبة في أقسام الاكتشاف؛ جرّب كلمةً أخرى أو رقم
              السورة والآية (مثل: 2:255).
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
                القرآن الكريم
              </Text>
              <BookOpen size={20} color={theme.gold} />
            </View>
          </View>

          <Text
            style={{ color: theme.textSecondary }}
            className="text-xs text-right leading-5 mb-4"
          >
            نص عثماني مضبوط برواية حفص وبخط مجمع الملك فهد الحديث، مع تلوين
            التجويد الآمن بـ Skia، التفسير الميسر والسعدي وابن كثير، 7 قراء،
            وموسوعة الوقف والسكت.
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
                عقد الأنامل الـ 12 (بلا سبحة خرز) + تدوير صيغ دبر الصلاة الأربع +
                12 مشهداً بصرياً شرعياً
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
                موسوعة الدعاء والأسماء الـ 99 ومُنشئ الدعاء
              </Text>
              <Text
                style={{ color: theme.textMuted }}
                className="text-[11px] text-right leading-5"
              >
                99 اسماً توقيفياً، 20 صيغة ثناء، 12 حاجةً حياتية، مُنشئ الدعاء،
                القرآن والأنبياء 16 والصحابة، الأذكار اليومية، ومرصد التحذير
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
