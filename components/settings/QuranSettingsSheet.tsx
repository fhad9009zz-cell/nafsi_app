import { ArrowRight, BookOpen, ChevronDown, ChevronUp, Database, Download, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MUSHAF_THEMES_LIST } from '@/components/quran/QuranMushafThemes';
import { QuranOfflineManagerView } from '@/components/quran/QuranOfflineDownloadModal';
import { SettingsBottomSheet, SettingToggleRow } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { clearExtraTafsirCacheAsync, getTafsirCacheStatsAsync } from '@/lib/quranDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { SelectedTafsirSource } from '@/types/quran';

const FIVE_TAFSIRS: { id: SelectedTafsirSource; label: string }[] = [
  { id: 'muyassar', label: 'التفسير الميسر (محلي)' }, { id: 'saadi', label: 'السعدي' },
  { id: 'ibn_kathir', label: 'ابن كثير' }, { id: 'baghawi', label: 'البغوي' }, { id: 'tabari', label: 'الطبري' },
];
const WIRD_PRESETS = [2, 4, 10, 20] as const;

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
  const [showAdv, setShowAdv] = useState(false);
  const [offlineOpen, setOfflineOpen] = useState(false);

  const refreshStats = async () => setCacheCount((await getTafsirCacheStatsAsync()).totalCachedAyahs);
  useEffect(() => {
    if (visible) {
      void refreshStats();
    } else {
      setOfflineOpen(false);
    }
  }, [visible]);

  const clearCache = async () => { await clearExtraTafsirCacheAsync(); await refreshStats(); setCacheMsg('تم تفريغ ذاكرة التفاسير الإضافية مع بقاء التفسير الميسر محفوظاً.'); };

  const handleSheetClose = () => {
    setOfflineOpen(false);
    onClose();
  };

  return (
    <SettingsBottomSheet
      visible={visible}
      title={offlineOpen ? 'مدير التلاوات الأوفلاين (اختيارك للقراء والسور)' : 'المصحف والقراءة والتفاسير الخمسة'}
      onClose={handleSheetClose}
    >
      {offlineOpen ? (
        <View className="gap-3">
          <Pressable
            onPress={() => setOfflineOpen(false)}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
            className="self-end rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5"
          >
            <ArrowRight size={14} color={theme.textPrimary} />
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">العودة لإعدادات المصحف</Text>
          </Pressable>
          <QuranOfflineManagerView />
        </View>
      ) : (
        <>
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-4 mb-3">
            <Text style={{ color: theme.textPrimary, fontFamily: 'UthmanicHafs', fontSize, lineHeight: Math.round(fontSize * lineMult) }} className="text-center">
              بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ ۝١
            </Text>
          </View>

          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 mb-3 flex-row items-center justify-between">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">حجم خط مصحف المدينة</Text>
            <View style={{ direction: 'ltr' }} className="flex-row items-center gap-2">
              <Pressable onPress={() => setFontSize(fontSize - 1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">-</Text></Pressable>
              <Text style={{ color: theme.gold }} className="w-10 text-center text-xs font-mono font-bold">{fontSize}px</Text>
              <Pressable onPress={() => setFontSize(fontSize + 1)} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">+</Text></Pressable>
            </View>
          </View>

          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1.5">هدف الورد اليومي</Text>
          <View className="flex-row gap-2 mb-3">
            {WIRD_PRESETS.map((p) => (
              <Pressable key={p} onPress={() => updatePrefs({ dailyWirdTargetPages: p })} style={{ backgroundColor: dailyWird === p ? theme.gold : theme.surface, borderColor: dailyWird === p ? theme.gold : theme.border }} className="flex-1 rounded-xl border py-2 items-center">
                <Text style={{ color: dailyWird === p ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{p === 20 ? 'جزء (20)' : `${p} ص`}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-1.5">التفسير الافتراضي (المصادر الخمسة)</Text>
          <View className="flex-row flex-wrap gap-1.5 mb-3">
            {FIVE_TAFSIRS.map((t) => (
              <Pressable key={t.id} onPress={() => setTafsirSource(t.id)} style={{ backgroundColor: tafsirSource === t.id ? theme.sage : theme.surface, borderColor: tafsirSource === t.id ? theme.sage : theme.border }} className="rounded-xl border px-3 py-1.5">
                <Text style={{ color: tafsirSource === t.id ? theme.onSage : theme.textPrimary }} className="text-[11px] font-bold">{t.label}</Text>
              </Pressable>
            ))}
          </View>

          <SettingToggleRow label="إبقاء الشاشة مضاءة أثناء التلاوة" value={keepScreenAwake} onValueChange={toggleKeepScreenAwake} />
          <Pressable onPress={() => setOfflineOpen(true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border py-3 px-3.5 my-2 flex-row-reverse items-center justify-center gap-2"><Download size={15} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-black">إدارة تحميل أصوات القراء أوفلاين (سورة / جزء / مصحف)</Text></Pressable>

          <Pressable onPress={() => setShowAdv((v) => !v)} className="flex-row items-center justify-between py-3">
            <Text style={{ color: theme.textMuted }} className="text-xs font-bold">تخصيص تباعد الأسطر ولون المصحف يدوياً</Text>
            {showAdv ? <ChevronUp size={16} color={theme.textMuted} /> : <ChevronDown size={16} color={theme.textMuted} />}
          </Pressable>

          {showAdv ? (
            <View className="gap-3 mb-2">
              <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تباعد الأسطر</Text>
                <View style={{ direction: 'ltr' }} className="flex-row items-center gap-2">
                  <Pressable onPress={() => updatePrefs({ quranLineHeightMultiplier: Math.max(1.55, Number((lineMult - 0.1).toFixed(2))) })} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">-</Text></Pressable>
                  <Text style={{ color: theme.sage }} className="w-10 text-center text-xs font-mono font-bold">{lineMult.toFixed(2)}</Text>
                  <Pressable onPress={() => updatePrefs({ quranLineHeightMultiplier: Math.min(2.25, Number((lineMult + 0.1).toFixed(2))) })} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-xl items-center justify-center"><Text style={{ color: theme.textPrimary }} className="font-black">+</Text></Pressable>
                </View>
              </View>
              <View className="flex-row flex-wrap gap-1.5">
                {MUSHAF_THEMES_LIST.map((m) => (
                  <Pressable key={m.id} onPress={() => setMushafTheme(m.id)} style={{ backgroundColor: m.paperBg, borderColor: mushafTheme === m.id ? theme.gold : m.borderCol }} className="rounded-xl border px-3 py-1.5">
                    <Text style={{ color: m.inkColor }} className="text-[11px] font-bold">{m.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-2 mt-1">
            <View className="flex-row items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">حالة المصحف والتفسير المحلي</Text><Database size={14} color={theme.sage} /></View>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">مصحف المدينة المعتمد والتفسير الميسر محفوظان بالكامل على الجهاز ✓{cacheCount > 0 ? ` • مخزن إضافياً: ${cacheCount} آية` : ''}</Text>
            {cacheCount > 0 ? (
              <Pressable onPress={() => { void clearCache(); }} style={{ backgroundColor: theme.coralSoftBg }} className="rounded-xl py-2 flex-row items-center justify-center gap-1.5"><Trash2 size={13} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-xs font-bold">تفريغ ذاكرة التفاسير الإضافية</Text></Pressable>
            ) : null}
            {cacheMsg ? <Text style={{ color: theme.sage }} className="text-[11px] text-right">{cacheMsg}</Text> : null}
          </View>
          <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 mt-3 flex-row items-center gap-2"><BookOpen size={14} color={theme.sage} /><Text style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right">حفظ علامات ۝ وحذف (لا) والاقتصار على التفاسير الخمسة.</Text></View>
        </>
      )}
    </SettingsBottomSheet>
  );
}