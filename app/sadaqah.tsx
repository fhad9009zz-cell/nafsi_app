import { useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Info, Search, Share2, ShieldCheck, Sparkles, Volume2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { I18nManager, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiCardShapeClass, useNafsiTheme } from '@/constants/theme';
import { SADAQAH_ENTRIES, SADAQAH_TYPES_BANK, type SadaqahCategoryId } from '@/data/sadaqahData';
import { getEncyclopediaGradeMeta, normalizeArabicForSearch } from '@/lib/arabicNormalize';
import { shareWirdOrStreakAsync } from '@/lib/externalShare';
import { fuzzyMatchArabicQuery } from '@/lib/smartFuzzySearch';
import { stopVoiceReminderAsync, speakTaskReminderAsync } from '@/lib/voiceReminder';

type FilterTab = 'ALL' | SadaqahCategoryId;

export default function SadaqahGuideScreen() {
  const theme = useNafsiTheme();
  const cardShape = useNafsiCardShapeClass();
  const router = useRouter();
  const rowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';
  const [selectedTab, setSelectedTab] = useState<FilterTab>('ALL');
  const [query, setQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => () => { void stopVoiceReminderAsync(); }, []);

  const filtered = useMemo(() => {
    const pool = selectedTab === 'ALL' ? SADAQAH_ENTRIES : SADAQAH_ENTRIES.filter((item) => item.category === selectedTab);
    const q = normalizeArabicForSearch(query);
    if (!q) return pool;
    const direct = pool.filter((item) =>
      normalizeArabicForSearch(item.titleAr + ' ' + item.summaryAr + ' ' + item.evidenceTextAr + ' ' + item.practicalIdeaAr + ' ' + item.gradeDetailsAr).includes(q),
    );
    if (direct.length > 0) return direct;
    return fuzzyMatchArabicQuery(
      query,
      pool,
      (item) => item.titleAr + ' ' + item.summaryAr + ' ' + item.evidenceTextAr + ' ' + item.practicalIdeaAr,
      44,
      20,
    );
  }, [selectedTab, query]);

  const handleToggleSpeak = async (id: string, textAr: string) => {
    if (speakingId === id) {
      await stopVoiceReminderAsync();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    const ok = await speakTaskReminderAsync(textAr, {
      enabled: true,
      onDone: () => setSpeakingId((cur) => (cur === id ? null : cur)),
      onError: () => setSpeakingId((cur) => (cur === id ? null : cur)),
    });
    if (!ok) setSpeakingId(null);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View
        style={{ borderBottomColor: theme.border, flexDirection: rowDirection }}
        className="items-center justify-between px-4 py-3 border-b"
      >
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/explore'))}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          style={{ backgroundColor: theme.surfaceElevated }}
          className="h-10 w-10 rounded-2xl items-center justify-center active:opacity-80"
        >
          <ArrowRight size={20} color={theme.textPrimary} />
        </Pressable>
        <View className="flex-1 mx-3">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">
            أبواب الصدقات والعطاء
          </Text>
          <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">
            موسوعة تربوية موثقة بالتصنيف الحديثي • بلا جمع أموال وبلا إعلانات
          </Text>
        </View>
        <View style={{ backgroundColor: theme.goldSoftBg }} className="h-10 w-10 rounded-2xl items-center justify-center">
          <Sparkles size={18} color={theme.gold} />
        </View>
      </View>

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{
          paddingTop: 14,
          paddingBottom: 32,
          width: '100%',
          maxWidth: 720,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.border, flexDirection: rowDirection }}
          className="items-center rounded-2xl border px-3 py-2 mb-3 gap-2"
        >
          <Search size={16} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث في الصدقة الجارية أو اليومية أو التحقيق..."
            placeholderTextColor={theme.textMuted}
            style={{ color: theme.textPrimary }}
            className="flex-1 text-xs text-right py-1"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')}>
              <X size={16} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {[{ id: 'ALL' as const, titleAr: 'الكل' }, ...SADAQAH_TYPES_BANK].map((tab) => {
            const active = selectedTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setSelectedTab(tab.id)}
                style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border }}
                className="rounded-2xl border px-3.5 py-2"
              >
                <Text style={{ color: active ? theme.onSage : theme.textSecondary }} className="text-xs font-bold">
                  {tab.titleAr}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage, flexDirection: rowDirection }}
          className="rounded-2xl border p-3 mb-4 items-start gap-2"
        >
          <Info size={16} color={theme.sage} />
          <Text style={{ color: theme.textSecondary }} className="flex-1 text-xs text-right leading-5">
            قسم تثقيفي خالص لنشر الوعي بأبواب الخير والصدقات الجارية والبدنية وفق التصنيف الحديثي الثلاثي؛ التطبيق لا يستقبل أموالاً ولا يغني عن الاستشارة الطبية المختصة عند المرض.
          </Text>
        </View>

        {filtered.length === 0 ? (
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className={cardShape + ' p-5 items-center gap-2'}>
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-center">
              لا توجد نتائج مطابقة لبحثك في هذا التبويب
            </Text>
            <Pressable
              onPress={() => {
                setQuery('');
                setSelectedTab('ALL');
              }}
              style={{ backgroundColor: theme.goldSoftBg }}
              className="rounded-xl px-4 py-2"
            >
              <Text style={{ color: theme.gold }} className="text-xs font-black">
                عرض جميع أبواب الصدقات
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-3">
            {filtered.map((entry) => {
              const gradeMeta = getEncyclopediaGradeMeta(entry.grade);
              const isSpeaking = speakingId === entry.id;
              const qRef = entry.quranRef;
              const isDaif = entry.grade === 'DAIF_WARNING';
              const sharePayload = isDaif
                ? entry.titleAr + '\n' + entry.summaryAr + '\nالتحقيق العلمي: ' + entry.gradeDetailsAr
                : entry.titleAr + '\n' + entry.evidenceTextAr + '\n— ' + entry.sourceRef;
              return (
                <View
                  key={entry.id}
                  style={{ backgroundColor: theme.surface, borderColor: isDaif ? gradeMeta.color : theme.border }}
                  className={cardShape + ' p-4 gap-2.5'}
                >
                  <View style={{ flexDirection: rowDirection }} className="items-center justify-between gap-2">
                    <Text style={{ color: theme.textPrimary }} className="flex-1 text-sm font-black text-right">
                      {entry.titleAr}
                    </Text>
                    <View
                      style={{ backgroundColor: gradeMeta.bg, flexDirection: rowDirection }}
                      className="rounded-full px-2.5 py-0.5 items-center gap-1"
                    >
                      <ShieldCheck size={11} color={gradeMeta.color} />
                      <Text style={{ color: gradeMeta.color }} className="text-[11px] font-bold">
                        {gradeMeta.shortLabelAr}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                    {entry.summaryAr}
                  </Text>
                  <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1">
                    <Text style={{ color: theme.textPrimary }} className="text-[13px] font-bold text-right leading-6">
                      {entry.evidenceTextAr}
                    </Text>
                    <Text style={{ color: theme.gold }} className="text-xs font-semibold text-right">
                      {entry.sourceRef}
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-4">
                      {entry.gradeDetailsAr}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-2xl px-3 py-2">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
                      تطبيق اليوم: {entry.practicalIdeaAr}
                    </Text>
                  </View>
                  <View style={{ flexDirection: rowDirection }} className="items-center gap-2 pt-1">
                    <Pressable
                      onPress={() => {
                        void handleToggleSpeak(entry.id, entry.titleAr + '. ' + entry.summaryAr + '. ' + entry.practicalIdeaAr);
                      }}
                      style={{ backgroundColor: isSpeaking ? theme.sage : theme.surfaceElevated, flexDirection: rowDirection }}
                      className="rounded-xl px-3 py-1.5 items-center gap-1"
                    >
                      <Volume2 size={13} color={isSpeaking ? '#FFF' : theme.textPrimary} />
                      <Text style={{ color: isSpeaking ? '#FFF' : theme.textPrimary }} className="text-xs font-bold">
                        {isSpeaking ? 'إيقاف' : 'استماع'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        void shareWirdOrStreakAsync(sharePayload);
                      }}
                      style={{ backgroundColor: theme.goldSoftBg, flexDirection: rowDirection }}
                      className="rounded-xl px-3 py-1.5 items-center gap-1"
                    >
                      <Share2 size={13} color={theme.gold} />
                      <Text style={{ color: theme.gold }} className="text-xs font-bold">
                        {isDaif ? 'مشاركة التنبيه' : 'مشاركة الأجر'}
                      </Text>
                    </Pressable>
                    {qRef ? (
                      <Pressable
                        onPress={() => router.push({ pathname: '/quran', params: { surah: String(qRef.surah), ayah: String(qRef.ayah) } })}
                        style={{ backgroundColor: theme.sageSoftBg, flexDirection: rowDirection }}
                        className="rounded-xl px-3 py-1.5 items-center gap-1"
                      >
                        <BookOpen size={13} color={theme.sage} />
                        <Text style={{ color: theme.sage }} className="text-xs font-bold">
                          في المصحف
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}