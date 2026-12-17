import { BookOpen, Plus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { QuranHifzQuizCard } from '@/components/quran/QuranHifzQuizCard';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import { QuranOfflineManagerView } from '@/components/quran/QuranOfflineDownloadModal';
import { NafsiConfirmModal } from '@/components/ui/NafsiConfirmModal';
import { downloadSurahForOfflineAsync } from '@/lib/quranAudioCache';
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
  const [wifiConfirm, setWifiConfirm] = useState<{ surah: number; labelAr: string } | null>(null);

  const handleAddCurrentPage = async () => {
    const first = p.pageAyahs[0];
    const last = p.pageAyahs[p.pageAyahs.length - 1];
    if (!first || !last) return;
    const sName = getSurahMeta(first.surah).name;
    await addSrsCardAsync(
      first.surah,
      first.ayah,
      last.ayah,
      p.currentPage,
      `${sName} • ص ${p.currentPage}`
    );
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

  if (p.mode === 'srs') {
    return (
      <View className="gap-3">
        <View
          style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
          className="rounded-2xl border p-3.5 gap-2"
        >
          <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">
            جدول المراجعة الذكي للحفظ ({dueCards.length} مستحقة الآن)
          </Text>
          <Pressable
            onPress={() => void handleAddCurrentPage()}
            accessibilityRole="button"
            accessibilityLabel={`إضافة الصفحة ${p.currentPage} للمراجعة`}
            style={{ backgroundColor: theme.sage }}
            className="rounded-xl py-2.5 flex-row items-center justify-center gap-1.5"
          >
            <Plus size={15} color="#FFF" />
            <Text className="text-white text-xs font-bold">
              إضافة الصفحة الحالية (ص {p.currentPage}) للمراجعة
            </Text>
          </Pressable>
        </View>

        {p.cards.length === 0 ? (
          <View
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
            className="rounded-2xl border p-5 items-center gap-3"
          >
            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="w-11 h-11 rounded-2xl items-center justify-center"
            >
              <BookOpen size={20} color={theme.gold} />
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-center">
              لا توجد مقاطع مضافة للمراجعة بعد
            </Text>
            <Text style={{ color: theme.textMuted }} className="text-xs text-center leading-5">
              ابدأ بتثبيت حفظك بلمسة واحدة عبر إضافة صفحتك الحالية إلى جدول المراجعة المتباعدة.
            </Text>
            <Pressable
              onPress={() => void handleAddCurrentPage()}
              accessibilityRole="button"
              accessibilityLabel="أضف صفحة اليوم الآن"
              style={{ backgroundColor: theme.gold }}
              className="rounded-xl px-5 py-2.5 flex-row-reverse items-center justify-center gap-1.5"
            >
              <Plus size={15} color={theme.onGold} />
              <Text style={{ color: theme.onGold }} className="text-xs font-black">
                أضف صفحة اليوم الآن (ص {p.currentPage})
              </Text>
            </Pressable>
          </View>
        ) : (
          p.cards.map((c) => {
            const isDue = c.nextReviewMs <= now;
            return (
              <View
                key={c.id}
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: isDue ? theme.gold : theme.border,
                }}
                className="rounded-2xl border p-3.5 gap-2"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Pressable onPress={() => p.onJumpToPage(c.page)} hitSlop={6}>
                    <Text style={{ color: theme.sage }} className="text-xs font-bold">
                      فتح في المصحف
                    </Text>
                  </Pressable>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right flex-1">
                    {c.labelAr} (آية {c.startAyah}–{c.endAyah})
                  </Text>
                </View>
                <Text style={{ color: isDue ? theme.gold : theme.textMuted }} className="text-xs text-right">
                  {isDue ? 'مستحقة للمراجعة الآن' : `المراجعة القادمة بعد ${c.intervalDays} يوم`}
                </Text>
                <View className="flex-row-reverse gap-1.5">
                  {(
                    [
                      { r: 1, t: 'يحتاج تثبيت' },
                      { r: 2, t: 'متوسط' },
                      { r: 3, t: 'متقن' },
                    ] as const
                  ).map((btn) => (
                    <Pressable
                      key={btn.r}
                      onPress={async () => {
                        await reviewSrsCardAsync(c.id, btn.r);
                        p.onRefresh();
                      }}
                      style={{
                        backgroundColor: btn.r === 3 ? theme.sage : theme.surface,
                        borderColor: theme.border,
                      }}
                      className="flex-1 rounded-xl border py-2 items-center"
                    >
                      <Text
                        style={{ color: btn.r === 3 ? '#FFF' : theme.textPrimary }}
                        className="text-xs font-bold"
                      >
                        {btn.t}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })
        )}

        <QuranHifzQuizCard pageAyahs={p.pageAyahs} cards={p.cards} onRefresh={p.onRefresh} />
      </View>
    );
  }

  return (
    <>
      <QuranOfflineManagerView onChanged={p.onRefresh} />
      <NafsiConfirmModal
        visible={wifiConfirm !== null}
        title="تنزيل عبر Wi-Fi فقط"
        message={`تم تفعيل خيار حماية باقة الجوال لتنزيل ${wifiConfirm?.labelAr ?? ''}. تأكد من اتصالك بشبكة Wi-Fi الآن ثم تابع التنزيل.`}
        confirmLabel="متابعة التنزيل"
        tone="sage"
        iconKind="download"
        colors={theme}
        onCancel={() => setWifiConfirm(null)}
        onConfirm={() => {
          const t = wifiConfirm;
          setWifiConfirm(null);
          if (t) void startDownload(t.surah);
        }}
      />
    </>
  );
}