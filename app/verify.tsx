import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowRight, Info, Search, ShieldCheck, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DirectLibrarySearchList, DorarResultCard, SaudiKbEntryCard } from '@/components/verify/SaudiVerifyCards';
import { useNafsiTheme } from '@/constants/theme';
import type { SaudiVerifyEntry, VerifyCategory } from '@/data/saudiVerifyKb';
import { ensureQuranDatabaseReady } from '@/lib/quranDb';
import { searchSaudiKbOffline, verifyHadithWithDorarHybrid, type DorarHadithResult } from '@/lib/verifyHybridEngine';

type VerifyTab = 'all' | VerifyCategory | 'portals';
const TABS: { id: VerifyTab; label: string }[] = [
  { id: 'all', label: 'بحث مباشر' },
  { id: 'fiqh_worship', label: 'الطهارة والصلاة' },
  { id: 'shubuhat', label: 'الشبهات والردود' },
  { id: 'hadith_check', label: 'فحص الأحاديث' },
  { id: 'portals', label: 'المكتبات السعودية' },
];
const QUICK_EXAMPLES = ['سجود السهو', 'نواقض الوضوء', 'إنما الأعمال بالنيات', 'المسح على الخفين'];

export default function VerifyScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ cat?: string; q?: string }>();
  const initialTab: VerifyTab = params.cat === 'fiqh_worship' || params.cat === 'shubuhat' || params.cat === 'hadith_check' || params.cat === 'portals' ? params.cat : 'all';

  const [tab, setTab] = useState<VerifyTab>(initialTab);
  const [query, setQuery] = useState(typeof params.q === 'string' ? params.q : '');
  const queryRef = useRef(query);
  queryRef.current = query;
  const handledParamQRef = useRef<string | null>(null);
  const [kbItems, setKbItems] = useState<SaudiVerifyEntry[]>([]);
  const [dorarItems, setDorarItems] = useState<DorarHadithResult[]>([]);
  const [dorarStatus, setDorarStatus] = useState<string | null>(null);
  const [dorarLoading, setDorarLoading] = useState(false);

  useEffect(() => { void ensureQuranDatabaseReady(); }, []);

  const executeDorarSearch = useCallback(async (qTextRaw: string) => {
    const qText = qTextRaw.trim();
    if (qText.length < 2) {
      setDorarStatus('اكتب حرفين على الأقل (أو كلمتين من الحديث) للبحث المباشر في الدرر السنية والمكتبات السعودية.');
      return;
    }
    setDorarLoading(true);
    setDorarStatus(null);
    const res = await verifyHadithWithDorarHybrid(qText);
    setDorarLoading(false);
    setDorarItems(res.items);
    if (res.status === 'cached') {
      setDorarStatus('نتائج محفوظة من الدرر السنية — كما يمكنك البحث في بقية المكتبات أدناه.');
    } else if (res.status === 'live') {
      setDorarStatus('ظهرت نتائج الدرر السنية مباشرة عبر الإنترنت، وبقية المكتبات جاهزة أدناه لبحثك.');
    } else if (res.status === 'offline_fallback') {
      setDorarStatus(res.messageAr ?? 'تعذر الاتصال بالدرر السنية الآن؛ يعمل التطبيق بمحتواه المحفوظ بالكامل.');
    } else {
      setDorarStatus(res.messageAr ?? 'لم تطابق أحاديث في الدرر؛ يمكنك البحث مباشرة في فتاوى المكتبات السعودية أدناه.');
    }
  }, []);

  const runLiveSearch = useCallback((rawText?: string) => {
    void executeDorarSearch(rawText ?? queryRef.current);
  }, [executeDorarSearch]);

  useEffect(() => {
    if (typeof params.cat === 'string' && TABS.some((t) => t.id === params.cat)) {
      setTab(params.cat as VerifyTab);
    }
    if (typeof params.q === 'string' && params.q.trim().length >= 2 && handledParamQRef.current !== params.q) {
      handledParamQRef.current = params.q;
      setQuery(params.q);
      void executeDorarSearch(params.q);
    }
  }, [params.cat, params.q, executeDorarSearch]);

  useEffect(() => {
    let active = true;
    if (tab === 'all' && query.trim().length < 2) { setKbItems([]); return; }
    const catFilter = tab === 'all' || tab === 'portals' ? undefined : tab;
    const t = setTimeout(() => { void searchSaudiKbOffline(query, catFilter).then((r) => { if (active) setKbItems(r); }); }, 140);
    return () => { active = false; clearTimeout(t); };
  }, [query, tab]);

  const openOfficialUrl = async (url: string) => {
    try { await WebBrowser.openBrowserAsync(url); } catch { try { await Linking.openURL(url); } catch { /* safe */ } }
  };
  const showDirectLibraries = useMemo(() => tab === 'portals' || query.trim().length >= 2, [query, tab]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between gap-2 mb-3">
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/explore'))} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="w-10 h-10 rounded-2xl border items-center justify-center"><ArrowRight size={18} color={theme.textPrimary} /></Pressable>
          <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-lg font-black text-right">اسأل وتحقق (بحث مباشر)</Text><Text style={{ color: theme.textMuted }} className="text-[11px] text-right">الدرر السنية، ابن باز، اللجنة الدائمة، ابن عثيمين، الفوزان</Text></View>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2 gap-2 mb-2.5">
          <Search size={18} color={theme.textMuted} />
          <TextInput value={query} onChangeText={setQuery} onSubmitEditing={() => runLiveSearch()} returnKeyType="search" placeholder="اكتب سؤالك أو الحديث للبحث المباشر بالإنترنت..." placeholderTextColor={theme.textMuted} maxFontSizeMultiplier={1.3} style={{ color: theme.textPrimary, minHeight: 44, paddingVertical: 8, fontSize: 14, lineHeight: 22, textAlignVertical: 'center' }} className="flex-1 text-right" />
          {query.length > 0 ? <Pressable onPress={() => { setQuery(''); setDorarItems([]); setDorarStatus(null); }}><X size={16} color={theme.textMuted} /></Pressable> : null}
        </View>

        <Pressable onPress={() => runLiveSearch()} style={{ backgroundColor: theme.gold }} className="rounded-2xl px-4 py-3 flex-row-reverse items-center justify-center gap-2 mb-3">
          {dorarLoading ? <ActivityIndicator size="small" color={theme.onGold} /> : <ShieldCheck size={16} color={theme.onGold} />}
          <Text style={{ color: theme.onGold }} className="text-xs font-black">ابحث الآن في الدرر السنية والمكتبات السعودية</Text>
        </Pressable>

        {query.trim().length < 2 && tab === 'all' ? (
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3 gap-2.5">
            <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">القسم خفيف وخالٍ من الزحام؛ اكتب سؤالك أعلاه أو جرّب مثالاً ليظهر لك التخريج والبحث المباشر في المكتبات السعودية بالإنترنت:</Text>
            <View className="flex-row-reverse flex-wrap gap-2">
              {QUICK_EXAMPLES.map((ex) => <Pressable key={ex} onPress={() => { setQuery(ex); runLiveSearch(ex); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border px-3 py-1.5"><Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">{ex}</Text></Pressable>)}
            </View>
          </View>
        ) : null}

        {dorarStatus ? <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3 py-2 mb-3 flex-row-reverse items-center gap-2"><Info size={14} color={theme.sage} /><Text style={{ color: theme.textSecondary }} className="text-[11px] text-right flex-1 font-semibold">{dorarStatus}</Text></View> : null}

        <View className="flex-row-reverse flex-wrap gap-2 mb-3">
          {TABS.map((t) => { const active = tab === t.id; return <Pressable key={t.id} onPress={() => setTab(t.id)} style={{ backgroundColor: active ? theme.sage : theme.surface, borderColor: active ? theme.sage : theme.border, minHeight: 36 }} className="rounded-xl border px-3.5 py-2 justify-center"><Text maxFontSizeMultiplier={1.25} style={{ color: active ? '#FFFFFF' : theme.textPrimary, lineHeight: 18 }} className="text-[11px] font-bold">{t.label}</Text></Pressable>; })}
        </View>

        {dorarItems.map((h) => <DorarResultCard key={h.id} item={h} />)}
        {showDirectLibraries ? <DirectLibrarySearchList query={query} onOpenUrl={(u) => { void openOfficialUrl(u); }} /> : null}
        {tab !== 'portals' ? kbItems.map((item) => <SaudiKbEntryCard key={item.id} item={item} onOpenUrl={(u) => { void openOfficialUrl(u); }} />) : null}
        {tab !== 'portals' && query.trim().length >= 2 && kbItems.length === 0 && dorarItems.length === 0 && !dorarLoading && !dorarStatus ? (
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 mt-2">
            <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">لم تتطابق فتوى محفوظة مع عبارتك؛ اضغط زر «ابحث الآن في الدرر السنية والمكتبات السعودية» أعلاه أو افتح إحدى المكتبات الرسمية.</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
