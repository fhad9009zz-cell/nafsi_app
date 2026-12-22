import { BookOpen, Calendar, CheckCircle2, Clock, Minus, Plus, Wifi, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuranSrsOfflineTab } from '@/components/quran/QuranSrsOfflineTab';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import { getUmmAlQuraHijriParts } from '@/lib/propheticTimeEngine';
import { getAudioCacheStatsAsync } from '@/lib/quranAudioCache';
import {
  getDueAndAllSrsCardsAsync,
  getTodayHijriKey,
  getWirdPlanStateAsync,
  saveWirdPlanSelectionAsync,
  WIRD_PRESETS,
  type HifzSrsCard,
  type WirdPlanState,
  type WirdPresetId,
} from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranAyahRecord } from '@/types/quran';

const HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
interface Props { visible: boolean; currentPage: number; pageAyahs: QuranAyahRecord[]; onJumpToPage: (page: number) => void; onClose: () => void; }

export function QuranWirdSrsModal({ visible, currentPage, pageAyahs, onJumpToPage, onClose }: Props) {
  const theme = useNafsiTheme();
  const insets = useSafeAreaInsets();
  const reciterId = useQuranStore((s) => s.reciterId);
  const storeDailyWirdTargetPages = useAppPrefsStore((s) => s.dailyWirdTargetPages);
  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const updatePrefs = useAppPrefsStore((s) => s.updatePrefs);
  const [tab, setTab] = useState<'plan' | 'srs' | 'audio'>('plan');
  const [plan, setPlan] = useState<WirdPlanState>({
    preset: 'khatmah_30',
    currentPage: 1,
    dailyPages: 20,
    reminderHour: 6,
    wifiOnlyAudio: true,
    progressPage: 0,
    lastCompletedHijri: '',
    tajweedUnlockedStage: 1,
    completedWirdsCount: 0,
    prevCurrentPage: 1,
    prevProgressPage: 0,
  });
  const [preset, setPreset] = useState<WirdPresetId>('khatmah_30');
  const [startPage, setStartPage] = useState(1);
  const [dailyPages, setDailyPages] = useState(storeDailyWirdTargetPages || 20);
  const [precompletedWirds, setPrecompletedWirds] = useState(0);
  const [hour, setHour] = useState(6);
  const [wifiOnly, setWifiOnly] = useState(true);
  const [cards, setCards] = useState<HifzSrsCard[]>([]);
  const [cachedCount, setCachedCount] = useState(0);
  const [downloadingSurah, setDownloadingSurah] = useState<number | null>(null);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const loadAll = useCallback(async () => {
    const [p, list, stats] = await Promise.all([getWirdPlanStateAsync(), getDueAndAllSrsCardsAsync(), getAudioCacheStatsAsync(reciterId)]);
    setPlan(p); setPreset(p.preset); setStartPage(p.currentPage); setDailyPages(p.dailyPages); setPrecompletedWirds(p.completedWirdsCount); setHour(p.reminderHour); setWifiOnly(p.wifiOnlyAudio);
    setCards(list); setCachedCount(stats.filesCount);
  }, [reciterId]);

  useEffect(() => {
    if (visible) {
      setSavedBanner(false);
      void loadAll();
    }
  }, [visible, loadAll]);

  useEffect(() => {
    if (storeDailyWirdTargetPages > 0) {
      setDailyPages(storeDailyWirdTargetPages);
    }
  }, [storeDailyWirdTargetPages]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible) return null;

  const uh = getUmmAlQuraHijriParts(new Date(), hijriDayOffset);
  const hijriLabel = `${uh.day} ${HIJRI_MONTHS[Math.max(0, Math.min(11, uh.monthNumber - 1))] ?? ''} ${uh.year} هـ`;
  const doneToday = plan.lastCompletedHijri === getTodayHijriKey();
  const formatHour = (h: number) => `${h === 0 ? 12 : h > 12 ? h - 12 : h}:00 ${h < 12 ? 'صباحاً' : 'مساءً'}`;

  const handleSave = async () => {
    const updated = await saveWirdPlanSelectionAsync(preset, startPage, hour, wifiOnly, precompletedWirds, dailyPages);
    updatePrefs({ dailyWirdTargetPages: updated.dailyPages });
    setPlan(updated);
    setSavedBanner(true);
  };

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          zIndex: 90,
          elevation: 24,
          backgroundColor: 'rgba(0,0,0,0.55)',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingTop: Math.max(36, insets.top + 8),
        },
      ]}
    >
      <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
      <View
        style={{
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderColor: theme.border,
          paddingBottom: Math.max(8, insets.bottom),
          width: '100%',
          maxWidth: 640,
          alignSelf: 'center',
        }}
        className="flex-1 rounded-t-3xl border-t border-x overflow-hidden"
      >
        <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-5 py-3.5 border-b">
          <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><X size={18} color={theme.textPrimary} /></Pressable>
          <View className="items-end">
            <Text style={{ color: theme.textPrimary }} className="text-base font-bold">الأوراد والختمة والمراجعة</Text>
            <Text style={{ color: theme.gold }} className="text-[11px] font-bold">{hijriLabel}</Text>
          </View>
        </View>
        <View style={{ borderBottomColor: theme.border }} className="flex-row-reverse px-4 py-2 gap-2 border-b">
          {([{ id: 'plan', label: 'خطة الورد' }, { id: 'srs', label: 'المراجعة الذكية' }, { id: 'audio', label: 'التلاوات المحفوظة' }] as const).map((t) => (
            <Pressable key={t.id} onPress={() => setTab(t.id)} style={{ backgroundColor: tab === t.id ? theme.sage : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center">
              <Text style={{ color: tab === t.id ? '#FFF' : theme.textSecondary }} className="text-xs font-bold">{t.label}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }} showsVerticalScrollIndicator={false}>
          {tab === 'plan' ? (
            <>
              <View style={{ backgroundColor: doneToday ? theme.sageSoftBg : theme.goldSoftBg, borderColor: doneToday ? theme.sage : theme.gold }} className="rounded-2xl border p-3.5 flex-row items-center justify-between">
                <Pressable onPress={() => onJumpToPage(plan.currentPage)} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-2 flex-row items-center gap-1"><BookOpen size={13} color="#FFF" /><Text className="text-white text-xs font-bold">اقرأ من ص {plan.currentPage}</Text></Pressable>
                <View className="items-end">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{doneToday ? 'أتممت ورد اليوم الهجري ✓' : `هدف اليوم: ص ${plan.currentPage} ← ${Math.min(604, plan.currentPage + plan.dailyPages - 1)}`}</Text>
                  <Text style={{ color: theme.textMuted }} className="text-[10px]">يتوثق تلقائياً عند تجاوز آخر صفحة بالورد</Text>
                </View>
              </View>
              <View className="gap-2">
                {WIRD_PRESETS.map((item) => {
                  const active = preset === item.id;
                  return (
                    <Pressable key={item.id} onPress={() => { setPreset(item.id); setDailyPages(item.dailyPages); }} style={{ backgroundColor: active ? theme.sageSoftBg : theme.surfaceElevated, borderColor: active ? theme.sage : theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between">
                      {active ? <CheckCircle2 size={16} color={theme.sage} /> : <Calendar size={15} color={theme.textMuted} />}
                      <View className="items-end">
                        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{item.titleAr}</Text>
                        <Text style={{ color: theme.textMuted }} className="text-[10px]">{item.descAr}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Pressable onPress={() => setStartPage((v) => Math.max(1, v - 1))} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Minus size={14} color={theme.textPrimary} /></Pressable>
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold w-14 text-center">ص {startPage}</Text>
                    <Pressable onPress={() => setStartPage((v) => Math.min(604, v + 1))} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Plus size={14} color={theme.textPrimary} /></Pressable>
                    <Pressable onPress={() => setStartPage(currentPage)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-lg px-2 py-1"><Text style={{ color: theme.gold }} className="text-[10px] font-bold">الحالية</Text></Pressable>
                  </View>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">صفحة البداية</Text>
                </View>
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Pressable onPress={() => setDailyPages((v) => Math.max(1, v - 1))} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Minus size={14} color={theme.textPrimary} /></Pressable>
                    <Text style={{ color: theme.gold }} className="text-xs font-bold w-14 text-center">{dailyPages} ص</Text>
                    <Pressable onPress={() => setDailyPages((v) => Math.min(60, v + 1))} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Plus size={14} color={theme.textPrimary} /></Pressable>
                  </View>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">مقدار الورد اليومي</Text>
                </View>
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Pressable onPress={() => setPrecompletedWirds((v) => Math.max(0, v - 1))} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Minus size={14} color={theme.textPrimary} /></Pressable>
                    <Text style={{ color: theme.sage }} className="text-xs font-bold w-14 text-center">{precompletedWirds}</Text>
                    <Pressable onPress={() => setPrecompletedWirds((v) => Math.min(9999, v + 1))} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Plus size={14} color={theme.textPrimary} /></Pressable>
                  </View>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">الأوراد المنجزة مسبقاً</Text>
                </View>
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Pressable onPress={() => setHour((h) => (h + 23) % 24)} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Minus size={14} color={theme.textPrimary} /></Pressable>
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold w-24 text-center">{formatHour(hour)}</Text>
                    <Pressable onPress={() => setHour((h) => (h + 1) % 24)} style={{ backgroundColor: theme.surface }} className="w-8 h-8 rounded-lg items-center justify-center"><Plus size={14} color={theme.textPrimary} /></Pressable>
                  </View>
                  <View className="flex-row items-center gap-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تنبيه الورد</Text><Clock size={13} color={theme.gold} /></View>
                </View>
                <View className="flex-row items-center justify-between pt-2 border-t border-black/10">
                  <Switch value={wifiOnly} onValueChange={setWifiOnly} trackColor={{ false: theme.border, true: theme.sage }} />
                  <View className="flex-row items-center gap-1.5"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تنزيل التلاوات عبر Wi-Fi فقط</Text><Wifi size={14} color={theme.sage} /></View>
                </View>
              </View>
              <Pressable onPress={() => void handleSave()} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 items-center"><Text className="text-white text-xs font-bold">حفظ خطة الورد وتفعيل التذكير اليومي</Text></Pressable>
              {savedBanner ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-center">تم حفظ الخطة وجدولة التذكير اليومي على جهازك ✓</Text> : null}
            </>
          ) : (
            <QuranSrsOfflineTab mode={tab} cards={cards} currentPage={currentPage} pageAyahs={pageAyahs} reciterId={reciterId} wifiOnly={wifiOnly} cachedCount={cachedCount} downloadingSurah={downloadingSurah} progressText={progressText} setDownloadingSurah={setDownloadingSurah} setProgressText={setProgressText} onRefresh={() => { void loadAll(); }} onJumpToPage={onJumpToPage} />
          )}
        </ScrollView>
      </View>
    </View>
  );
}