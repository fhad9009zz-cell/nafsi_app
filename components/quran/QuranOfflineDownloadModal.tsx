import { CheckCircle2, Download, Pause, Search, Trash2, Volume2, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import {
  clearReciterOfflineCacheAsync, DAILY_OFFLINE_SURAHS, downloadSurahBatchForOfflineAsync,
  downloadSurahForOfflineAsync, getAllRecitersCacheCountsAsync, getDeviceFreeSpaceBytesAsync,
  getReciterOfflineInventoryAsync, getSurahNumbersForJuz, requestCancelSurahDownload,
} from '@/lib/quranAudioCache';
import { QURAN_RECITERS } from '@/lib/quranAudioTimings';
import { getAllSurahsMeta } from '@/lib/quranDb';
import { filterSurahsSmart } from '@/lib/quranSmartSearch';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranReciterId } from '@/types/quran';

const BUNDLED_SURAH_SET = new Set([1, 67, 109, 112, 113, 114]);

function getReadableTextOnAccent(hex: string, fallback: '#FFFFFF' | '#101413'): '#FFFFFF' | '#101413' {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length < 6) return fallback;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness < 145 ? '#FFFFFF' : '#101413';
}

export function QuranOfflineManagerView({ onChanged }: { onChanged?: () => void }) {
  const theme = useNafsiTheme();
  const onGoldText = getReadableTextOnAccent(theme.gold, theme.onGold as '#FFFFFF' | '#101413');
  const storedReciter = useQuranStore((s) => s.reciterId);
  const setStoredReciter = useQuranStore((s) => s.setReciterId);
  const switchReciterLive = useQuranAudioStore((s) => s.switchReciterLive);

  const [dlReciter, setDlReciter] = useState<QuranReciterId>(storedReciter);
  const [subTab, setSubTab] = useState<'surahs' | 'juz' | 'packs'>('surahs');
  const [query, setQuery] = useState('');
  const [countsByReciter, setCountsByReciter] = useState<Record<string, number>>({});
  const [inv, setInv] = useState<{ totalFiles: number; surahCounts: Record<number, number>; completedSurahs: number[] }>({ totalFiles: 0, surahCounts: {}, completedSurahs: [] });
  const [freeMb, setFreeMb] = useState<number | null>(null);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [confirmKind, setConfirmKind] = useState<'delete' | 'full_quran' | null>(null);

  const allSurahs = useMemo(() => getAllSurahsMeta(), []);
  const filteredSurahs = useMemo(() => filterSurahsSmart(allSurahs, query), [allSurahs, query]);

  const refreshStats = useCallback(async (rec: QuranReciterId = dlReciter) => {
    const [rInv, allC, free] = await Promise.all([getReciterOfflineInventoryAsync(rec), getAllRecitersCacheCountsAsync(), getDeviceFreeSpaceBytesAsync()]);
    setInv(rInv); setCountsByReciter(allC);
    setFreeMb(typeof free === 'number' ? Math.round(free / 1048576) : null);
    onChanged?.();
  }, [dlReciter, onChanged]);

  useEffect(() => { setDlReciter(storedReciter); }, [storedReciter]);
  useEffect(() => { setConfirmKind(null); void refreshStats(dlReciter); }, [dlReciter]);

  const runSurah = async (surah: number, label: string) => {
    setConfirmKind(null);
    setBusyLabel(label); setProgressText(`جارٍ تحضير ${label}...`);
    const res = await downloadSurahForOfflineAsync(dlReciter, surah, (d, t) => setProgressText(`${label}: ${d} / ${t} آية`));
    setBusyLabel(null); setProgressText(res.messageAr); void refreshStats(dlReciter);
  };
  const runBatch = async (surahs: readonly number[], label: string) => {
    setConfirmKind(null);
    setBusyLabel(label); setProgressText(`جارٍ تحضير ${label}...`);
    const res = await downloadSurahBatchForOfflineAsync(dlReciter, surahs, (d, t, _s, sName) => setProgressText(`${label} (${sName}): ${d} / ${t} آية`));
    setBusyLabel(null); setProgressText(res.messageAr); void refreshStats(dlReciter);
  };
  const askDeleteReciter = () => setConfirmKind((cur) => (cur === 'delete' ? null : 'delete'));

  const handleConfirmDeleteReciter = () => {
    setConfirmKind(null);
    void clearReciterOfflineCacheAsync(dlReciter).then(() => {
      setProgressText('تم مسح محفوظات القارئ بنجاح.');
      void refreshStats(dlReciter);
    });
  };

  const handleConfirmFullQuran = () => {
    setConfirmKind(null);
    void runBatch(Array.from({ length: 114 }, (_, i) => i + 1), 'المصحف كاملاً');
  };

  return (
    <View className="gap-3">
      <View className="gap-1.5">
        <View className="flex-row-reverse items-center justify-between">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">١. اختر القارئ للتحميل أوفلاين:</Text>
          {dlReciter !== storedReciter ? (
            <Pressable onPress={() => { setStoredReciter(dlReciter); switchReciterLive(dlReciter); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1"><Text style={{ color: theme.sage }} className="text-[10px] font-black">تعيين كقارئ حالي</Text></Pressable>
          ) : <Text style={{ color: theme.sage }} className="text-[10px] font-bold">القارئ المفعّل حالياً ✓</Text>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}>
          {QURAN_RECITERS.map((r) => {
            const active = r.id === dlReciter; const cnt = countsByReciter[r.id] ?? 0;
            return (
              <Pressable key={r.id} disabled={busyLabel !== null} onPress={() => setDlReciter(r.id)} style={{ backgroundColor: active ? theme.sage : theme.surfaceElevated, borderColor: active ? theme.sage : theme.border }} className="rounded-2xl border px-3 py-2 items-center flex-row-reverse gap-1.5">
                <Volume2 size={12} color={active ? '#FFF' : theme.gold} />
                <Text style={{ color: active ? '#FFF' : theme.textPrimary }} className="text-[11px] font-bold">{r.label}</Text>
                {cnt > 0 ? <View style={{ backgroundColor: active ? 'rgba(255,255,255,0.22)' : theme.goldSoftBg }} className="rounded-full px-1.5 py-0.5"><Text style={{ color: active ? '#FFF' : theme.gold }} className="text-[9px] font-black">{cnt}</Text></View> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 flex-row items-center justify-between">
        <Pressable disabled={busyLabel !== null || inv.totalFiles === 0} onPress={askDeleteReciter} className="flex-row items-center gap-1 opacity-90"><Trash2 size={14} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-[11px] font-bold">مسح محفوظاته</Text></Pressable>
        <View className="items-end">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">المحفوظ لهذا القارئ: {inv.completedSurahs.length}/114 سورة ({inv.totalFiles} آية)</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px]">المساحة الحرة بالجهاز: {freeMb !== null ? `${freeMb} MB` : 'غير متاح'}</Text>
        </View>
      </View>

      {confirmKind === 'delete' ? (
        <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border p-3.5 gap-2.5">
          <View className="flex-row-reverse items-center gap-2">
            <Trash2 size={16} color={theme.coral} />
            <Text style={{ color: theme.coral }} className="text-xs font-black text-right flex-1">تأكيد حذف محفوظات هذا القارئ</Text>
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">
            سيتم حذف التلاوات المحمّلة لهذا القارئ فقط لتوفير المساحة، دون المساس بباقي القراء.
          </Text>
          <View className="flex-row-reverse gap-2">
            <Pressable onPress={handleConfirmDeleteReciter} style={{ backgroundColor: theme.coral }} className="flex-1 rounded-xl py-2.5 items-center active:opacity-85">
              <Text className="text-white text-xs font-black">نعم، احذف المحفوظات</Text>
            </Pressable>
            <Pressable onPress={() => setConfirmKind(null)} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-1 rounded-xl border py-2.5 items-center active:opacity-85">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">إلغاء</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {progressText ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">{progressText}</Text> : null}
      {busyLabel ? <Pressable onPress={() => requestCancelSurahDownload()} style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-xl border py-2 flex-row items-center justify-center gap-1.5"><Pause size={13} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-xs font-bold">إيقاف التنزيل مؤقتاً (يُحفظ ما نزل)</Text></Pressable> : null}

      <View className="flex-row-reverse gap-1.5">
        {([{ id: 'surahs', t: 'السور (114)' }, { id: 'juz', t: 'الأجزاء (30)' }, { id: 'packs', t: 'باقات سريعة' }] as const).map((x) => (
          <Pressable key={x.id} onPress={() => { setConfirmKind(null); setSubTab(x.id); }} style={{ backgroundColor: subTab === x.id ? theme.gold : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: subTab === x.id ? onGoldText : theme.textPrimary }} className="text-[11px] font-black">{x.t}</Text></Pressable>
        ))}
      </View>

      {subTab === 'surahs' ? (
        <View className="gap-2">
          <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row-reverse items-center rounded-2xl border px-3 py-2 gap-2">
            <Search size={14} color={theme.textMuted} />
            <TextInput value={query} onChangeText={setQuery} placeholder="ابحث باسم السورة أو رقمها..." placeholderTextColor={theme.textMuted} style={{ color: theme.textPrimary }} className="flex-1 text-xs text-right" />
          </View>
          {filteredSurahs.map((s) => {
            const doneCount = inv.surahCounts[s.number] ?? 0; const full = doneCount >= s.ayahCount; const bundled = BUNDLED_SURAH_SET.has(s.number);
            return (
              <View key={s.number} style={{ backgroundColor: full ? theme.sageSoftBg : theme.surfaceElevated, borderColor: full ? theme.sage : theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between gap-2">
                <Pressable disabled={busyLabel !== null} onPress={() => void runSurah(s.number, s.name)} style={{ backgroundColor: full ? theme.sage : theme.gold }} className="rounded-xl px-3 py-1.5 flex-row items-center gap-1">
                  {full ? <CheckCircle2 size={12} color="#FFF" /> : <Download size={12} color={onGoldText} />}
                  <Text style={{ color: full ? '#FFF' : onGoldText }} className="text-[11px] font-black">{full ? 'محمّلة ✓' : doneCount > 0 ? `استكمال (${doneCount}/${s.ayahCount})` : 'تنزيل'}</Text>
                </Pressable>
                <View className="items-end flex-1">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{s.number}. {s.name}</Text>
                  <Text style={{ color: theme.textMuted }} className="text-[10px]">{s.ayahCount} آية{bundled ? ' • نسخة احتياطية مضمّنة أوفلاين' : ''}</Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : subTab === 'juz' ? (
        <View className="gap-2">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
            const jSurahs = getSurahNumbersForJuz(juz); const allDone = jSurahs.length > 0 && jSurahs.every((sn) => inv.completedSurahs.includes(sn));
            return (
              <View key={juz} style={{ backgroundColor: allDone ? theme.sageSoftBg : theme.surfaceElevated, borderColor: allDone ? theme.sage : theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between">
                <Pressable disabled={busyLabel !== null} onPress={() => void runBatch(jSurahs, `الجزء ${juz}`)} style={{ backgroundColor: allDone ? theme.sage : theme.gold }} className="rounded-xl px-3 py-1.5 flex-row items-center gap-1">
                  {allDone ? <CheckCircle2 size={12} color="#FFF" /> : <Download size={12} color={onGoldText} />}
                  <Text style={{ color: allDone ? '#FFF' : onGoldText }} className="text-[11px] font-black">{allDone ? 'مكتمل ✓' : 'تنزيل الجزء'}</Text>
                </Pressable>
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">الجزء {juz} ({jSurahs.length} سورة)</Text>
              </View>
            );
          })}
        </View>
      ) : (
        <View className="gap-2.5">
          <Pressable disabled={busyLabel !== null} onPress={() => void runBatch(DAILY_OFFLINE_SURAHS.map((x) => x.surah), 'السور اليومية (14)')} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.sage }} className="rounded-2xl border p-3.5 items-end gap-1">
            <Text style={{ color: theme.sage }} className="text-xs font-black">تنزيل باقة السور اليومية المختارة (14 سورة)</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">الفاتحة، الكهف، السجدة، يس، الرحمن، الواقعة، الملك، والمعوذات.</Text>
          </Pressable>
          <Pressable disabled={busyLabel !== null} onPress={() => void runBatch(Array.from({ length: 37 }, (_, i) => 78 + i), 'جزء عمّ كاملاً')} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="rounded-2xl border p-3.5 items-end gap-1">
            <Text style={{ color: theme.gold }} className="text-xs font-black">تنزيل جزء عمّ كاملاً (37 سورة: النبأ ← الناس)</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">ممتاز للصلاة والأطفال والحفظ السريع بدون إنترنت.</Text>
          </Pressable>
          <Pressable disabled={busyLabel !== null} onPress={() => setConfirmKind((cur) => (cur === 'full_quran' ? null : 'full_quran'))} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3.5 items-end gap-1">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-black">تنزيل المصحف كاملاً (114 سورة)</Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">يعمل المصحف كله أوفلاين بصوت القارئ الذي اخترته 100%.</Text>
          </Pressable>

          {confirmKind === 'full_quran' ? (
            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.gold }} className="rounded-2xl border p-3.5 gap-2.5">
              <View className="flex-row-reverse items-center gap-2">
                <Download size={16} color={theme.gold} />
                <Text style={{ color: theme.gold }} className="text-xs font-black text-right flex-1">تأكيد تنزيل المصحف كاملاً (6236 آية)</Text>
              </View>
              <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">
                يتطلب تنزيل المصحف كاملاً بصوت القارئ المختار نحو 500–900 MB عبر Wi-Fi ويمكنك الإيقاف والاستكمال بأي وقت.
              </Text>
              <View className="flex-row-reverse gap-2">
                <Pressable onPress={handleConfirmFullQuran} style={{ backgroundColor: theme.gold }} className="flex-1 rounded-xl py-2.5 items-center active:opacity-85">
                  <Text style={{ color: onGoldText }} className="text-xs font-black">نعم، بدء التنزيل</Text>
                </Pressable>
                <Pressable onPress={() => setConfirmKind(null)} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="flex-1 rounded-xl border py-2.5 items-center active:opacity-85">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">إلغاء</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

export function QuranOfflineDownloadModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/60 justify-end items-center pt-10">
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopColor: theme.gold,
            borderColor: theme.gold,
            width: '100%',
            maxWidth: 680,
            alignSelf: 'center',
          }}
          className="flex-1 rounded-t-3xl border-t border-x overflow-hidden"
        >
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><X size={18} color={theme.textPrimary} /></Pressable>
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black">مدير التلاوات الأوفلاين (اختيارك للقراء والسور)</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
            <QuranOfflineManagerView />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}