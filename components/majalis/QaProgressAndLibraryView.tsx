import { useRouter } from 'expo-router';
import { BookOpen, CheckCircle2, Compass, ExternalLink, Search, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { MAJALIS_QUESTIONS_BANK, QA_CATEGORIES, type QaCategoryId } from '@/data/majalisQuestionBank';
import { formatGregorianDateKey } from '@/lib/propheticTimeEngine';
import { getWirdDailySummaryAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { countCompletedPrayersInDay, usePrayerStreakStore } from '@/store/usePrayerStreakStore';

export function QaProgressDashboardView() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const totalRounds = useMajalisStatsStore((s) => s.totalRounds);
  const totalQuestions = useMajalisStatsStore((s) => s.totalQuestions);
  const totalCorrect = useMajalisStatsStore((s) => s.totalCorrect);
  const totalTasbeeh = useDhikrStore((s) => s.totalTasbeehCount);
  const streakDays = usePrayerStreakStore((s) => s.currentStreakDays);
  const dateKey = formatGregorianDateKey(new Date());
  const dayLog = usePrayerStreakStore((s) => s.logsByDate[dateKey]);
  const completedStations = useNafsiStore((s) => s.completedWindowsByDate[dateKey]?.length ?? 0);
  const [wird, setWird] = useState<WirdDailySummary | null>(null);
  useEffect(() => { void getWirdDailySummaryAsync().then(setWird).catch(() => {}); }, []);

  const prayersToday = countCompletedPrayersInDay(dayLog);
  const qaPct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const badges = [
    { id: 'b1', title: 'طالب علم مبتدئ', desc: 'أكمل جولة في سؤال وجواب', ok: totalRounds >= 1 },
    { id: 'b2', title: 'باحث متقن', desc: 'أكمل ٥ جولات معرفية', ok: totalRounds >= 5 },
    { id: 'b3', title: 'ذو البصيرة', desc: 'حقق نسبة إتقان ٧٥٪ فأكثر', ok: totalQuestions >= 5 && qaPct >= 75 },
    { id: 'b4', title: 'محافظ الفرائض', desc: 'تتابع صلوات ٣ أيام متصلة', ok: streakDays >= 3 },
    { id: 'b5', title: 'ملازم الورد', desc: 'أتمّ وردك القرآني اليوم', ok: Boolean(wird?.isCompletedToday) },
    { id: 'b6', title: 'ذاكر الله كثيراً', desc: '١٠٠+ تسبيحة بالأنامل', ok: totalTasbeeh >= 100 },
  ];

  const goals = [
    { label: 'صلوات اليوم الخمس', val: `${prayersToday} / 5`, pct: (prayersToday / 5) * 100, col: theme.sage },
    { label: 'ورد القرآن اليومي', val: wird?.isCompletedToday ? 'أُنجز ✓' : `متبقي ${wird?.remainingPages ?? 0} ص`, pct: wird?.isCompletedToday ? 100 : (wird?.progressPct ?? 0), col: theme.gold },
    { label: 'إتقان سؤال وجواب', val: `${qaPct}% (${totalCorrect}/${totalQuestions})`, pct: qaPct, col: theme.sky },
    { label: 'عبادات اليوم المسجلة', val: `${completedStations} محطات`, pct: Math.min(100, completedStations * 12), col: theme.sage },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 34, gap: 14 }} showsVerticalScrollIndicator={false}>
      <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
        <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-sm font-black">لوحة متابعة الأهداف اليومية</Text><Text style={{ color: theme.gold }} className="text-xs font-black">🔥 تتابع {streakDays} يوم</Text></View>
        {goals.map((g) => (
          <View key={g.label} className="gap-1">
            <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold">{g.label}</Text><Text style={{ color: g.col }} className="text-[11px] font-black">{g.val}</Text></View>
            <View style={{ backgroundColor: theme.surfaceElevated }} className="h-2 rounded-full overflow-hidden"><View style={{ width: `${Math.min(100, Math.max(4, g.pct))}%`, backgroundColor: g.col }} className="h-full rounded-full" /></View>
          </View>
        ))}
      </View>

      <View className="gap-2">
        <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">الأوسمة والإنجازات ({badges.filter((b) => b.ok).length}/{badges.length})</Text>
        <View className="flex-row-reverse flex-wrap justify-between gap-y-2.5">
          {badges.map((b) => (
            <View key={b.id} style={{ backgroundColor: b.ok ? theme.sageSoftBg : theme.surface, borderColor: b.ok ? theme.sage : theme.border, width: '48.5%' }} className="rounded-2xl border p-3 gap-1">
              <View className="flex-row-reverse items-center justify-between"><Sparkles size={14} color={b.ok ? theme.gold : theme.textMuted} />{b.ok ? <CheckCircle2 size={14} color={theme.sage} /> : null}</View>
              <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{b.title}</Text>
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{b.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      <Pressable onPress={() => router.push('/verify' as never)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3.5 flex-row-reverse items-center justify-between">
        <View className="flex-row-reverse items-center gap-2"><Compass size={16} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-black">فتح البحث المباشر في المكتبات السعودية</Text></View>
        <ExternalLink size={14} color={theme.gold} />
      </Pressable>
    </ScrollView>
  );
}

export function QaLibraryBrowserView() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [cat, setCat] = useState<QaCategoryId>('all');
  const [q, setQ] = useState('');
  const items = useMemo(() => {
    const base = cat === 'all' ? MAJALIS_QUESTIONS_BANK : MAJALIS_QUESTIONS_BANK.filter((x) => x.category === cat);
    const t = q.trim();
    return t.length < 2 ? base : base.filter((x) => `${x.promptAr} ${x.referenceAr} ${x.options.join(' ')}`.includes(t));
  }, [cat, q]);

  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 34, gap: 10 }} showsVerticalScrollIndicator={false}>
      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-row-reverse items-center rounded-2xl border px-3 py-2 gap-2">
        <Search size={15} color={theme.textMuted} />
        <TextInput value={q} onChangeText={setQ} placeholder="ابحث في 40 سؤالاً وشبهة وموقفاً نبوياً..." placeholderTextColor={theme.textMuted} style={{ color: theme.textPrimary }} className="flex-1 text-xs text-right" />
        {q ? <Pressable onPress={() => setQ('')}><X size={14} color={theme.textMuted} /></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {QA_CATEGORIES.map((c) => <Pressable key={c.id} onPress={() => setCat(c.id)} style={{ backgroundColor: cat === c.id ? theme.sage : theme.surface, borderColor: cat === c.id ? theme.sage : theme.border }} className="rounded-xl border px-3 py-1.5"><Text style={{ color: cat === c.id ? '#FFF' : theme.textPrimary }} className="text-[10px] font-bold">{c.titleAr}</Text></Pressable>)}
      </ScrollView>
      {items.map((it) => (
        <View key={it.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
          <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-[10px] font-black">{it.levelLabelAr}</Text><ShieldCheck size={14} color={theme.sage} /></View>
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right leading-6">{it.promptAr}</Text>
          <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 gap-1"><Text style={{ color: theme.sage }} className="text-xs font-black text-right">✓ {it.options[it.correctIndex]}</Text><Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{it.referenceAr}</Text></View>
          <Pressable onPress={() => router.push({ pathname: '/verify', params: { q: it.promptAr.slice(0, 40) } } as never)} style={{ backgroundColor: theme.goldSoftBg }} className="self-end rounded-xl px-3 py-1 flex-row-reverse items-center gap-1"><BookOpen size={11} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[10px] font-bold">بحث في المكتبات السعودية</Text></Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
