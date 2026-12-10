import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowRight, BookOpen, ExternalLink, Info, Search, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { useNafsiTheme } from '@/constants/theme';
import { SAUDI_OFFICIAL_PORTALS, SAUDI_VERIFY_KB_ITEMS, type SaudiVerifyEntry, type VerifyCategory } from '@/data/saudiVerifyKb';
import { getEncyclopediaGradeMeta } from '@/lib/arabicNormalize';
import { ensureQuranDatabaseReady, getAyahPageNumber, getAyahRangeSync, getSurahMeta } from '@/lib/quranDb';
import { searchSaudiKbOffline, verifyHadithWithDorarHybrid, type DorarHadithResult } from '@/lib/verifyHybridEngine';

type VerifyTab = 'all' | VerifyCategory | 'portals';

const TABS: { id: VerifyTab; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'fiqh_worship', label: 'الطهارة والصلاة' },
  { id: 'shubuhat', label: 'الشبهات والردود' },
  { id: 'hadith_check', label: 'فحص الأحاديث' },
  { id: 'portals', label: 'المصادر السعودية' },
];

export default function VerifyScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ cat?: string; q?: string }>();
  const initialTab: VerifyTab =
    params.cat === 'fiqh_worship' || params.cat === 'shubuhat' || params.cat === 'hadith_check' || params.cat === 'portals'
      ? params.cat
      : 'all';

  const [tab, setTab] = useState<VerifyTab>(initialTab);
  const [query, setQuery] = useState(typeof params.q === 'string' ? params.q : '');
  const [kbItems, setKbItems] = useState<SaudiVerifyEntry[]>([...SAUDI_VERIFY_KB_ITEMS]);
  const [dorarItems, setDorarItems] = useState<DorarHadithResult[]>([]);
  const [dorarStatus, setDorarStatus] = useState<string | null>(null);
  const [dorarLoading, setDorarLoading] = useState(false);

  useEffect(() => {
    void ensureQuranDatabaseReady();
  }, []);

  useEffect(() => {
    if (typeof params.cat === 'string' && TABS.some((t) => t.id === params.cat)) {
      setTab(params.cat as VerifyTab);
    }
    if (typeof params.q === 'string' && params.q.trim()) {
      setQuery(params.q);
    }
  }, [params.cat, params.q]);

  useEffect(() => {
    let active = true;
    const catFilter = tab === 'all' || tab === 'portals' ? undefined : tab;
    const timer = setTimeout(() => {
      void searchSaudiKbOffline(query, catFilter).then((res) => {
        if (active) setKbItems(res);
      });
    }, 140);
    return () => { active = false; clearTimeout(timer); };
  }, [query, tab]);

  const runDorarCheck = useCallback(async () => {
    if (query.trim().length < 2) {
      setDorarStatus('اكتب كلمتين على الأقل من متن الحديث للتحقق عبر الدرر السنية.');
      return;
    }
    setDorarLoading(true);
    setDorarStatus(null);
    const res = await verifyHadithWithDorarHybrid(query);
    setDorarLoading(false);
    setDorarItems(res.items);
    if (res.status === 'cached') setDorarStatus('نتيجة محفوظة محلياً من الدرر السنية (تعمل بلا إنترنت).');
    else if (res.status === 'live') setDorarStatus('تم التحقق من موسوعة الدرر السنية وحفظ النتيجة على الجهاز.');
    else setDorarStatus(res.messageAr ?? 'تعذر الاتصال الآن؛ يعمل التطبيق بمحتواه المحفوظ بالكامل');
  }, [query]);

  const openOfficialUrl = async (url: string) => {
    try { await WebBrowser.openBrowserAsync(url); }
    catch { try { await Linking.openURL(url); } catch { /* safe */ } }
  };

  const renderedKb = useMemo(() => (tab === 'portals' ? [] : kbItems), [kbItems, tab]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between gap-2 mb-3">
          <Pressable onPress={() => router.back()} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="w-10 h-10 rounded-2xl border items-center justify-center">
            <ArrowRight size={18} color={theme.textPrimary} />
          </Pressable>
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-lg font-black text-right">اسأل وتحقق (منهج موثوق)</Text>
            <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">الدرر السنية، اللجنة الدائمة، ابن باز، ابن عثيمين، الفوزان</Text>
          </View>
        </View>
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2 gap-2 mb-2.5">
          <Search size={17} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث: وضوء، سجود السهو، حديث، شبهة..."
            placeholderTextColor={theme.textMuted}
            style={{ color: theme.textPrimary }}
            className="flex-1 text-xs text-right"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => { setQuery(''); setDorarItems([]); setDorarStatus(null); }}>
              <X size={15} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable onPress={() => { void runDorarCheck(); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border px-4 py-2.5 flex-row-reverse items-center justify-center gap-2 mb-3">
          {dorarLoading ? <ActivityIndicator size="small" color={theme.gold} /> : <ShieldCheck size={16} color={theme.gold} />}
          <Text style={{ color: theme.gold }} className="text-xs font-bold">فحص الحديث عبر الدرر السنية (مع الحفظ المحلي)</Text>
        </Pressable>

        {dorarStatus ? (
          <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3 py-2 mb-3 flex-row-reverse items-center gap-2">
            <Info size={14} color={theme.sage} />
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right flex-1 font-semibold">{dorarStatus}</Text>
          </View>
        ) : null}

        <View className="flex-row-reverse flex-wrap gap-1.5 mb-3">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <Pressable key={t.id} onPress={() => setTab(t.id)} style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border }} className="rounded-xl border px-3 py-1.5">
                <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-[11px] font-bold">{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {dorarItems.map((h) => {
          const badge = getEncyclopediaGradeMeta(h.grade);
          return (
            <View key={h.id} style={{ backgroundColor: theme.surface, borderColor: badge.color }} className="rounded-3xl border p-4 mb-3 gap-2">
              <View className="flex-row items-center justify-between gap-2">
                <View style={{ backgroundColor: badge.bg }} className="rounded-xl px-2.5 py-1">
                  <Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.shortLabelAr}</Text>
                </View>
                <Text style={{ color: theme.gold }} className="text-[11px] font-bold">تخريج الدرر السنية</Text>
              </View>
              <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right font-semibold">{h.matnAr}</Text>
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
                الراوي: {h.rawiAr} • المحدث: {h.muhaddithAr} • المصدر: {h.sourceAr} ({h.pageOrNumberAr}) • الحكم: {h.rulingAr}
              </Text>
            </View>
          );
        })}

        {renderedKb.map((item) => {
          const badge = getEncyclopediaGradeMeta(item.grade);
          const ayahs = item.quranRef ? getAyahRangeSync(item.quranRef.surah, item.quranRef.ayah, item.quranRef.ayahEnd ?? item.quranRef.ayah) : [];
          const surahName = item.quranRef ? getSurahMeta(item.quranRef.surah).name : '';
          return (
            <View key={item.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3 gap-2">
              <View className="flex-row items-center justify-between gap-2">
                <View style={{ backgroundColor: badge.bg }} className="rounded-xl px-2.5 py-1">
                  <Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.shortLabelAr}</Text>
                </View>
                <Text style={{ color: theme.sage }} className="text-[11px] font-bold">{item.subTopicAr}</Text>
              </View>
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{item.questionOrTitleAr}</Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs leading-6 text-right">{item.summaryVerdictAr}</Text>
              <Text style={{ color: theme.textMuted }} className="text-[11px] leading-5 text-right">{item.evidenceDetailsAr}</Text>
              {ayahs.length > 0 && item.quranRef ? (
                <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1.5">
                  <Text style={{ color: theme.gold, fontFamily: 'UthmanicHafs' }} className="text-sm leading-7 text-right">
                    {ayahs.map((a) => a.uthmaniText).join(' ')}
                  </Text>
                  <Pressable onPress={() => router.push({ pathname: '/quran', params: { page: String(getAyahPageNumber(item.quranRef!.surah, item.quranRef!.ayah)), surah: String(item.quranRef!.surah), ayah: String(item.quranRef!.ayah) } })} className="flex-row-reverse items-center gap-1 self-start">
                    <BookOpen size={12} color={theme.sage} />
                    <Text style={{ color: theme.sage }} className="text-[11px] font-bold">افتح {surahName} في المصحف</Text>
                  </Pressable>
                </View>
              ) : null}
              <View className="flex-row-reverse items-center justify-between gap-2 pt-2 border-t" style={{ borderTopColor: theme.border }}>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right flex-1">{item.scholarRefAr}</Text>
                <Pressable onPress={() => { void openOfficialUrl(item.officialUrl); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1">
                  <ExternalLink size={11} color={theme.sage} />
                  <Text style={{ color: theme.sage }} className="text-[10px] font-bold">المرجع الرسمي</Text>
                </Pressable>
              </View>
            </View>
          );
        })}

        {tab === 'portals' || tab === 'all' ? (
          <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 mb-3 gap-2.5">
            <View className="flex-row-reverse items-center gap-1.5">
              <Sparkles size={15} color={theme.gold} />
              <Text style={{ color: theme.gold }} className="text-xs font-black">بوابات المرجعية السعودية الرسمية (تصفح مباشر)</Text>
            </View>
            {SAUDI_OFFICIAL_PORTALS.map((p) => (
              <Pressable key={p.id} onPress={() => { void openOfficialUrl(p.url); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3 py-2.5 flex-row items-center justify-between gap-2">
                <ExternalLink size={14} color={theme.sage} />
                <View className="flex-1">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{p.nameAr}</Text>
                  <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{p.descAr}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}

        <SectionLinksStrip links={[{ labelAr: 'المصحف', pathname: '/quran', tone: 'gold' }, { labelAr: 'الأذكار والأسماء', pathname: '/duas', tone: 'sage' }, { labelAr: 'الحجاب والستر', pathname: '/modesty', tone: 'sky' }, { labelAr: 'الرقية والتحصين', pathname: '/ruqyah', tone: 'coral' }]} />
      </ScrollView>
    </SafeAreaView>
  );
}
