import { BookOpen, CheckCircle2, Minus, Plus, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { getJuzStartPages, getSurahMeta } from '@/lib/quranDb';
import { changeWirdFromHomeAsync, getWirdDailySummaryAsync, WIRD_PRESETS, type WirdDailySummary, type WirdPresetId } from '@/lib/quranPlannerDb';
import { toWesternDigits } from '@/lib/quranSmartSearch';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

type StartMode = 'page' | 'wird' | 'juz' | 'surah';

export function QuickWirdPickerModal({ visible, currentPages, onUpdated, onClose }: { visible: boolean; currentPages: number; onUpdated: (s: WirdDailySummary) => void; onClose: () => void }) {
  const theme = useNafsiTheme();
  const [pages, setPages] = useState(Math.max(1, currentPages || 4));
  const [preset, setPreset] = useState<WirdPresetId>('daily_page');
  const [startMode, setStartMode] = useState<StartMode>('page');
  const [startPage, setStartPage] = useState(1);
  const [wirdNum, setWirdNum] = useState(1);
  const [juzNum, setJuzNum] = useState(1);
  const [surahNum, setSurahNum] = useState(1);
  const [precompleted, setPrecompleted] = useState(0);
  const juzList = useMemo(() => getJuzStartPages(), []);

  useEffect(() => {
    if (!visible) return;
    void getWirdDailySummaryAsync().then((s) => {
      setPreset(s.preset);
      setPages(s.dailyPages);
      setStartPage(s.startPage);
      setPrecompleted(s.completedWirdsCount);
      setWirdNum(Math.max(1, Math.floor((s.startPage - 1) / Math.max(1, s.dailyPages)) + 1));
    }).catch(() => {});
  }, [visible]);

  const applySelection = async (pId = preset, count = pages, sPage = startPage, doneWirds = precompleted) => {
    const safePages = Math.max(1, Math.min(60, count));
    const safeStart = Math.max(1, Math.min(604, sPage));
    useAppPrefsStore.getState().updatePrefs({ dailyWirdTargetPages: safePages });
    onUpdated(await changeWirdFromHomeAsync(pId, safePages, safeStart, doneWirds));
    onClose();
  };

  const setStartByWird = (n: number, perWird = pages) => {
    const maxW = Math.max(1, Math.ceil(604 / Math.max(1, perWird)));
    const safeW = Math.max(1, Math.min(maxW, n));
    setWirdNum(safeW);
    setStartPage(Math.min(604, (safeW - 1) * Math.max(1, perWird) + 1));
  };
  const setStartByJuz = (j: number) => {
    const safeJ = Math.max(1, Math.min(30, j));
    setJuzNum(safeJ);
    setStartPage(juzList[safeJ - 1]?.page ?? 1);
  };
  const setStartBySurah = (s: number) => {
    const safeS = Math.max(1, Math.min(114, s));
    setSurahNum(safeS);
    setStartPage(getSurahMeta(safeS).startPage);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/65 justify-center px-4 py-8">
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold, maxHeight: '88%' }} className="rounded-3xl border p-4 gap-2.5">
          <View className="flex-row items-center justify-between"><Pressable onPress={onClose} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable><Text style={{ color: theme.textPrimary }} className="text-sm font-black">تخصيص الورد ونقطة البداية</Text></View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            <View className="gap-1.5">
              {WIRD_PRESETS.map((p) => (
                <Pressable key={p.id} onPress={() => { setPreset(p.id); setPages(p.dailyPages); if (startMode === 'wird') setStartByWird(wirdNum, p.dailyPages); }} style={{ backgroundColor: preset === p.id ? theme.sageSoftBg : theme.surfaceElevated, borderColor: preset === p.id ? theme.sage : theme.border }} className="rounded-2xl border px-3.5 py-2 flex-row-reverse items-center justify-between">
                  <View className="items-end"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{p.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">{p.descAr}</Text></View>
                  {preset === p.id ? <CheckCircle2 size={15} color={theme.sage} /> : <BookOpen size={15} color={theme.gold} />}
                </Pressable>
              ))}
            </View>
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-2">
              <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">صفحات الورد اليومي</Text><View className="flex-row items-center gap-2"><Pressable onPress={() => setPages((v) => Math.max(1, v - 1))} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Minus size={13} color={theme.textPrimary} /></Pressable><Text style={{ color: theme.gold }} className="text-xs font-black w-10 text-center">{pages} ص</Text><Pressable onPress={() => setPages((v) => Math.min(60, v + 1))} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Plus size={13} color={theme.textPrimary} /></Pressable></View></View>
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mt-1">حدد نقطة البداية حسب:</Text>
              <View className="flex-row-reverse gap-1.5">{([{ id: 'page', t: 'الصفحة' }, { id: 'wird', t: 'رقم الورد' }, { id: 'juz', t: 'الجزء' }, { id: 'surah', t: 'السورة' }] as const).map((m) => (
                <Pressable key={m.id} onPress={() => setStartMode(m.id)} style={{ backgroundColor: startMode === m.id ? theme.gold : theme.surface, borderColor: startMode === m.id ? theme.gold : theme.border }} className="flex-1 rounded-xl border py-1.5 items-center"><Text style={{ color: startMode === m.id ? theme.onGold : theme.textPrimary }} className="text-[10px] font-bold">{m.t}</Text></Pressable>
              ))}</View>
              {startMode === 'page' ? (
                <View className="flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold">صفحة البداية (1–604)</Text><View className="flex-row items-center gap-1.5"><Pressable onPress={() => setStartPage((v) => Math.max(1, v - 1))} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Minus size={13} color={theme.textPrimary} /></Pressable><TextInput value={String(startPage)} onChangeText={(t) => { const n = parseInt(toWesternDigits(t), 10); if (!Number.isNaN(n)) setStartPage(Math.max(1, Math.min(604, n))); }} keyboardType="number-pad" style={{ color: theme.textPrimary, backgroundColor: theme.surface, borderColor: theme.border }} className="w-14 rounded-lg border py-1 text-center text-xs font-black" /><Pressable onPress={() => setStartPage((v) => Math.min(604, v + 1))} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Plus size={13} color={theme.textPrimary} /></Pressable></View></View>
              ) : startMode === 'wird' ? (
                <View className="flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold">الورد #{wirdNum} (ص {startPage})</Text><View className="flex-row items-center gap-1.5"><Pressable onPress={() => setStartByWird(wirdNum - 1)} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Minus size={13} color={theme.textPrimary} /></Pressable><TextInput value={String(wirdNum)} onChangeText={(t) => { const n = parseInt(toWesternDigits(t), 10); if (!Number.isNaN(n)) setStartByWird(n); }} keyboardType="number-pad" style={{ color: theme.textPrimary, backgroundColor: theme.surface, borderColor: theme.border }} className="w-14 rounded-lg border py-1 text-center text-xs font-black" /><Pressable onPress={() => setStartByWird(wirdNum + 1)} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Plus size={13} color={theme.textPrimary} /></Pressable></View></View>
              ) : startMode === 'juz' ? (
                <View className="flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold">الجزء {juzNum} (ص {startPage})</Text><View className="flex-row items-center gap-1.5"><Pressable onPress={() => setStartByJuz(juzNum - 1)} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Minus size={13} color={theme.textPrimary} /></Pressable><Text style={{ color: theme.gold }} className="w-10 text-center text-xs font-black">{juzNum}</Text><Pressable onPress={() => setStartByJuz(juzNum + 1)} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Plus size={13} color={theme.textPrimary} /></Pressable></View></View>
              ) : (
                <View className="flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold" numberOfLines={1}>{surahNum}. {getSurahMeta(surahNum).name} (ص {startPage})</Text><View className="flex-row items-center gap-1.5"><Pressable onPress={() => setStartBySurah(surahNum - 1)} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Minus size={13} color={theme.textPrimary} /></Pressable><TextInput value={String(surahNum)} onChangeText={(t) => { const n = parseInt(toWesternDigits(t), 10); if (!Number.isNaN(n)) setStartBySurah(n); }} keyboardType="number-pad" style={{ color: theme.textPrimary, backgroundColor: theme.surface, borderColor: theme.border }} className="w-12 rounded-lg border py-1 text-center text-xs font-black" /><Pressable onPress={() => setStartBySurah(surahNum + 1)} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Plus size={13} color={theme.textPrimary} /></Pressable></View></View>
              )}
              <View className="flex-row-reverse items-center justify-between gap-2 pt-2 border-t border-black/10"><View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">أوراد منجزة مسبقاً</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">للمنتقلين من تطبيق أو حساب آخر</Text></View><View className="flex-row items-center gap-1.5"><Pressable onPress={() => setPrecompleted((v) => Math.max(0, v - 1))} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Minus size={13} color={theme.textPrimary} /></Pressable><TextInput value={String(precompleted)} onChangeText={(t) => { const n = parseInt(toWesternDigits(t), 10); setPrecompleted(Number.isNaN(n) ? 0 : Math.max(0, Math.min(9999, n))); }} keyboardType="number-pad" style={{ color: theme.sage, backgroundColor: theme.surface, borderColor: theme.border }} className="w-14 rounded-lg border py-1 text-center text-xs font-black" /><Pressable onPress={() => setPrecompleted((v) => Math.min(9999, v + 1))} className="w-7 h-7 rounded-lg items-center justify-center bg-black/10"><Plus size={13} color={theme.textPrimary} /></Pressable></View></View>
            </View>
            <Pressable onPress={() => void applySelection()} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 items-center"><Text className="text-white text-xs font-black">اعتماد الخطة من ص {startPage} ({pages} ص/يوم)</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
