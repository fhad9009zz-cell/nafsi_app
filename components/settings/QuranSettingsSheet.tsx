import { BookOpen, Database, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MUSHAF_THEMES_LIST } from '@/components/quran/QuranMushafThemes';
import { SettingsBottomSheet, SettingToggleRow } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { clearExtraTafsirCacheAsync, getTafsirCacheStatsAsync } from '@/lib/quranDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { SelectedTafsirSource } from '@/types/quran';

const FIVE_TAFSIRS: { id: SelectedTafsirSource; label: string }[] = [
  { id: 'muyassar', label: 'الميسر (أوفلاين)' }, { id: 'saadi', label: 'السعدي' },
  { id: 'ibn_kathir', label: 'ابن كثير' }, { id: 'baghawi', label: 'البغوي' }, { id: 'tabari', label: 'الطبري' },
];

export function QuranSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const fontSize = useQuranStore((s) => s.fontSize);
  const mushafTheme = useQuranStore((s) => s.mushafTheme);
  const keepScreenAwake = useQuranStore((s) => s.keepScreenAwake);
  const tafsirSource = useQuranStore((s) => s.tafsirSource);
  const setFontSize = useQuranStore((s) => s.setFontSize);
  const setMushafTheme = useQuranStore((s) => s.setMushafTheme);
  const toggleKeepScreenAwake = useQuranStore((s) => s.toggleKeepScreenAwake);
  const setTafsirSource = useQuranStore((s) => s.setTafsirSource);
  const lineMult = useAppPrefsStore((s) => s.quranLineHeightMultiplier);
  const dailyWird = useAppPrefsStore((s) => s.dailyWirdTargetPages);
  const updatePrefs = useAppPrefsStore((s) => s.updatePrefs);
  const [cacheCount, setCacheCount] = useState(0);
  const [cacheMsg, setCacheMsg] = useState<string | null>(null);

  const refreshStats = async () => setCacheCount((await getTafsirCacheStatsAsync()).totalCachedAyahs);
  useEffect(() => { if (visible) void refreshStats(); }, [visible]);
  const clearCache = async () => { await clearExtraTafsirCacheAsync(); await refreshStats(); setCacheMsg('تم تفريغ ذاكرة التفاسير الإضافية مع بقاء الميسر أوفلاين.'); };

  return (
    <SettingsBottomSheet visible={visible} title="المصحف والقراءة والتفاسير الخمسة" onClose={onClose}>
      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-4 mb-3">
        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mb-2">معاينة حية لخط مصحف المدينة الحديث KFGQPC V2.2</Text>
        <Text style={{ color: theme.textPrimary, fontFamily: 'UthmanicHafs', fontSize, lineHeight: Math.round(fontSize * lineMult) }} className="text-center">
          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ ۝١
        </Text>
      </View>

      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 mb-3 gap-2.5">
        <View className="flex-row items-center justify-between">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">حجم خط المصحف</Text>
          <View style={{ direction: 'ltr' }} className="flex-row items-center gap-2">
            <Pressable onPress={() => setFontSize(fontSize - 1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">-</Text></Pressable>
            <Text style={{ color: theme.gold }} className="w-10 text-center text-xs font-mono font-bold">{fontSize}px</Text>
            <Pressable onPress={() => setFontSize(fontSize + 1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">+</Text></Pressable>
          </View>
        </View>
        <View className="flex-row items-center justify-between">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تباعد الأسطر</Text>
          <View style={{ direction: 'ltr' }} className="flex-row items-center gap-2">
            <Pressable onPress={() => updatePrefs({ quranLineHeightMultiplier: Math.max(1.55, Number((lineMult - 0.1).toFixed(2))) })} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">-</Text></Pressable>
            <Text style={{ color: theme.sage }} className="w-10 text-center text-xs font-mono font-bold">{lineMult.toFixed(2)}</Text>
            <Pressable onPress={() => updatePrefs({ quranLineHeightMultiplier: Math.min(2.25, Number((lineMult + 0.1).toFixed(2))) })} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">+</Text></Pressable>
          </View>
        </View>
        <View className="flex-row items-center justify-between">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">هدف الورد اليومي (صفحات)</Text>
          <View style={{ direction: 'ltr' }} className="flex-row items-center gap-2">
            <Pressable onPress={() => updatePrefs({ dailyWirdTargetPages: Math.max(1, dailyWird - 1) })} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">-</Text></Pressable>
            <Text style={{ color: theme.gold }} className="w-10 text-center text-xs font-mono font-bold">{dailyWird}</Text>
            <Pressable onPress={() => updatePrefs({ dailyWirdTargetPages: Math.min(30, dailyWird + 1) })} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">+</Text></Pressable>
          </View>
        </View>
      </View>

      <SettingToggleRow label="إبقاء الشاشة مضاءة أثناء التلاوة" value={keepScreenAwake} onValueChange={toggleKeepScreenAwake} />

      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mt-3 mb-2">ثيم صفحات المصحف</Text>
      <View className="flex-row flex-wrap gap-1.5 mb-3">
        {MUSHAF_THEMES_LIST.map((m) => (
          <Pressable key={m.id} onPress={() => setMushafTheme(m.id)} style={{ backgroundColor: m.paperBg, borderColor: mushafTheme === m.id ? theme.gold : m.borderCol }} className="rounded-xl border px-3 py-1.5">
            <Text style={{ color: m.inkColor }} className="text-[11px] font-bold">{m.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-2">التفسير الافتراضي (المصادر الخمسة المعتمدة)</Text>
      <View className="flex-row flex-wrap gap-1.5 mb-3">
        {FIVE_TAFSIRS.map((t) => (
          <Pressable key={t.id} onPress={() => setTafsirSource(t.id)} style={{ backgroundColor: tafsirSource === t.id ? theme.sage : theme.surface, borderColor: tafsirSource === t.id ? theme.sage : theme.border }} className="rounded-xl border px-3 py-1.5">
            <Text style={{ color: tafsirSource === t.id ? theme.onSage : theme.textPrimary }} className="text-[11px] font-bold">{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-2">
        <View className="flex-row items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">التفاسير المحفوظة أوفلاين</Text><Database size={15} color={theme.sage} /></View>
        <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">الميسر مدمج بالكامل (6,236 آية). المخزن إضافياً: {cacheCount}</Text>
        <Pressable onPress={() => { void clearCache(); }} style={{ backgroundColor: theme.coralSoftBg }} className="rounded-xl py-2 flex-row items-center justify-center gap-1.5"><Trash2 size={14} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-xs font-bold">تفريغ ذاكرة التفاسير الإضافية</Text></Pressable>
        {cacheMsg ? <Text style={{ color: theme.sage }} className="text-[11px] text-right">{cacheMsg}</Text> : null}
      </View>
      <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 mt-3 flex-row items-center gap-2"><BookOpen size={15} color={theme.sage} /><Text style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right">حفظ علامات \u06DD وحذف (لا) والاقتصار على التفاسير الخمسة.</Text></View>
    </SettingsBottomSheet>
  );
}
