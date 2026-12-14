import { Download, Pause, Plus, Trash2, Wifi } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { QuranHifzQuizCard } from '@/components/quran/QuranHifzQuizCard';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import {
  clearOfflineAudioCacheAsync,
  DAILY_OFFLINE_SURAHS,
  downloadSurahForOfflineAsync,
  getDeviceFreeSpaceBytesAsync,
  requestCancelSurahDownload,
} from '@/lib/quranAudioCache';
import { getSurahMeta } from '@/lib/quranDb';
import { addSrsCardAsync, reviewSrsCardAsync, type HifzSrsCard } from '@/lib/quranPlannerDb';
import type { QuranAyahRecord, QuranReciterId } from '@/types/quran';

interface Props {
  mode: 'srs' | 'audio';
  cards: HifzSrsCard[];
  currentPage: number;
  pageAyahs: QuranAyahRecord[];
  reciterId: QuranReciterId;
  wifiOnly: boolean;
  cachedCount: number;
  downloadingSurah: number | null;
  progressText: string | null;
  setDownloadingSurah: (s: number | null) => void;
  setProgressText: (t: string | null) => void;
  onRefresh: () => void;
  onJumpToPage: (page: number) => void;
}

export function QuranSrsOfflineTab(p: Props) {
  const theme = useNafsiTheme();
  const now = Date.now();
  const dueCards = p.cards.filter((c) => c.nextReviewMs <= now);
  const [freeMb, setFreeMb] = useState<number | null>(null);
  const [showAllSurahs, setShowAllSurahs] = useState(false);
  useEffect(() => { void getDeviceFreeSpaceBytesAsync().then((b) => setFreeMb(typeof b === 'number' ? Math.round(b / 1048576) : null)); }, [p.cachedCount]);
  const allSurahs: readonly { surah: number; labelAr: string }[] = showAllSurahs
    ? Array.from({ length: 114 }, (_, i) => ({ surah: i + 1, labelAr: getSurahMeta(i + 1).name }))
    : DAILY_OFFLINE_SURAHS;

  const handleAddCurrentPage = async () => {
    const first = p.pageAyahs[0];
    const last = p.pageAyahs[p.pageAyahs.length - 1];
    if (!first || !last) return;
    const sName = getSurahMeta(first.surah).name;
    await addSrsCardAsync(first.surah, first.ayah, last.ayah, p.currentPage, `${sName} • ص ${p.currentPage}`);
    p.onRefresh();
  };

  const startDownload = async (surah: number) => {
    p.setDownloadingSurah(surah);
    p.setProgressText('جارٍ التحضير...');
    const res = await downloadSurahForOfflineAsync(p.reciterId, surah, (done, total) => {
      p.setProgressText(`${done} / ${total} آية`);
    });
    p.setDownloadingSurah(null);
    p.setProgressText(res.messageAr);
    p.onRefresh();
  };

  const handleDownloadPress = (surah: number, labelAr: string) => {
    if (p.wifiOnly) {
      Alert.alert(
        'تنزيل عبر Wi-Fi فقط',
        `تم تفعيل خيار حماية باقة الجوال لتنزيل ${labelAr}. تأكد من اتصالك بشبكة Wi-Fi الآن ثم تابع التنزيل.`,
        [{ text: 'إلغاء', style: 'cancel' }, { text: 'متابعة التنزيل', onPress: () => { void startDownload(surah); } }]
      );
      return;
    }
    void startDownload(surah);
  };

  if (p.mode === 'srs') {
    return (
      <View className="gap-3">
        <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3.5 gap-2">
          <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">جدول المراجعة الذكي للحفظ ({dueCards.length} مستحقة الآن)</Text>
          <Pressable onPress={() => void handleAddCurrentPage()} style={{ backgroundColor: theme.sage }} className="rounded-xl py-2.5 flex-row items-center justify-center gap-1.5">
            <Plus size={15} color="#FFF" /><Text className="text-white text-xs font-bold">إضافة الصفحة الحالية (ص {p.currentPage}) للمراجعة</Text>
          </Pressable>
        </View>
        {p.cards.length === 0 ? (
          <Text style={{ color: theme.textMuted }} className="text-xs text-center py-6">لا توجد مقاطع مضافة للمراجعة بعد؛ أضف صفحتك الحالية لبدء التثبيت المتباعد.</Text>
        ) : p.cards.map((c) => {
          const isDue = c.nextReviewMs <= now;
          return (
            <View key={c.id} style={{ backgroundColor: theme.surfaceElevated, borderColor: isDue ? theme.gold : theme.border }} className="rounded-2xl border p-3.5 gap-2">
              <View className="flex-row items-center justify-between">
                <Pressable onPress={() => p.onJumpToPage(c.page)}><Text style={{ color: theme.sage }} className="text-[11px] font-bold">فتح في المصحف</Text></Pressable>
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{c.labelAr} (آية {c.startAyah}–{c.endAyah})</Text>
              </View>
              <Text style={{ color: isDue ? theme.gold : theme.textMuted }} className="text-[11px] text-right">
                {isDue ? 'مستحقة للمراجعة الآن' : `المراجعة القادمة بعد ${c.intervalDays} يوم`}
              </Text>
              <View className="flex-row-reverse gap-1.5">
                {([{ r: 1, t: 'يحتاج تثبيت' }, { r: 2, t: 'متوسط' }, { r: 3, t: 'متقن' }] as const).map((btn) => (
                  <Pressable key={btn.r} onPress={async () => { await reviewSrsCardAsync(c.id, btn.r); p.onRefresh(); }}
                    style={{ backgroundColor: btn.r === 3 ? theme.sage : theme.surface, borderColor: theme.border }} className="flex-1 rounded-xl border py-1.5 items-center">
                    <Text style={{ color: btn.r === 3 ? '#FFF' : theme.textPrimary }} className="text-[11px] font-bold">{btn.t}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}
        <QuranHifzQuizCard pageAyahs={p.pageAyahs} cards={p.cards} onRefresh={p.onRefresh} />
      </View>
    );
  }

  return (
    <View className="gap-3">
      <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3.5 flex-row items-center justify-between">
        <Pressable onPress={async () => { await clearOfflineAudioCacheAsync(); p.onRefresh(); }} className="flex-row items-center gap-1">
          <Trash2 size={14} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">مسح المحفوظ</Text>
        </Pressable>
        <View className="items-end">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">ملفات التلاوة على الجهاز: {p.cachedCount}</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px]">{p.wifiOnly ? 'الحماية مفعلة: Wi-Fi فقط' : 'التنزيل متاح دائماً'}{freeMb !== null ? ` • المتاح: ${freeMb} MB` : ''}</Text>
        </View>
      </View>
      {p.progressText ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">{p.progressText}</Text> : null}
      {p.downloadingSurah !== null ? (
        <Pressable onPress={() => requestCancelSurahDownload()} style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-xl border py-2 flex-row items-center justify-center gap-1.5">
          <Pause size={13} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-xs font-bold">إيقاف التنزيل مؤقتاً</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={() => setShowAllSurahs((v) => !v)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border py-2 items-center">
        <Text style={{ color: theme.sage }} className="text-xs font-bold">{showAllSurahs ? 'إظهار السور اليومية المختارة فقط' : 'عرض جميع سور القرآن الكريم (114 سورة)'}</Text>
      </Pressable>
      {allSurahs.map((item) => {
        const busy = p.downloadingSurah === item.surah;
        return (
          <View key={item.surah} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between">
            <Pressable disabled={p.downloadingSurah !== null} onPress={() => handleDownloadPress(item.surah, item.labelAr)}
              style={{ backgroundColor: busy ? theme.gold : theme.sage }} className="rounded-xl px-3 py-2 flex-row items-center gap-1.5">
              {p.wifiOnly ? <Wifi size={13} color="#FFF" /> : <Download size={13} color="#FFF" />}
              <Text className="text-white text-[11px] font-bold">{busy ? 'جارٍ التنزيل' : 'تنزيل / استكمال'}</Text>
            </Pressable>
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{item.surah}. {item.labelAr}</Text>
          </View>
        );
      })}
      <Text style={{ color: theme.textMuted }} className="text-[10px] text-center leading-4">التلاوات مخصصة للتخزين المؤقت الشخصي فقط بإسناد القراء ومصادرهم (راجع شاشة الحقوق والتراخيص).</Text>
    </View>
  );
}
