import { useRouter } from 'expo-router';
import { ArrowLeft, BookOpen, Check, ShieldCheck, SlidersHorizontal, Sparkles, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import type { EvidencePayload } from '@/components/nafsi/EvidenceModal';
import type { NafsiThemePalette } from '@/constants/theme';
import { buildEncyclopediaSeedBundle } from '@/data/adhkarDaily';
import { resolveFullDhikrText } from '@/lib/adhkarFullText';
import {
  getCachedResolvedQuranDhikr,
  identifyQuranicDhikr,
  resolveQuranicDhikrBatchAsync,
  type ResolvedQuranDhikr,
} from '@/lib/quranAdhkarResolver';
import type { WirdDailySummary } from '@/lib/quranPlannerDb';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import type { DhikrPeriod } from '@/types/adhkar';

const mapGrade = (g: string) =>
  (g === 'SAHIH_THABIT' || g === 'sahih'
    ? 'sahih'
    : g === 'HASAN_OR_DISPUTED' || g === 'hasan_disputed'
      ? 'hasan_disputed'
      : 'weak_rejected') as EvidencePayload['grade'];

export function getPeriodLabelAr(period: DhikrPeriod): string {
  switch (period) {
    case 'WAKEUP': return 'أذكار الاستيقاظ';
    case 'MORNING': return 'أذكار الصباح';
    case 'EVENING': return 'أذكار المساء';
    case 'SLEEP': return 'أذكار النوم والملك';
    case 'POST_PRAYER': return 'أذكار دبر الصلاة';
    default: return 'الأذكار اليومية';
  }
}

export function LiveAdhkarReaderModal({ visible, period, theme, onClose, onShowEvidence }: {
  visible: boolean; period: DhikrPeriod; theme: NafsiThemePalette;
  onClose: () => void; onShowEvidence: (p: EvidencePayload) => void;
}) {
  const router = useRouter();
  const dailyDhikrCounts = useEncyclopediaStore((s) => s.dailyDhikrCounts);
  const incrementDhikrProgress = useEncyclopediaStore((s) => s.incrementDhikrProgress);
  const completeDhikrImmediately = useEncyclopediaStore((s) => s.completeDhikrImmediately);
  const incrementTotalTasbeeh = useDhikrStore((s) => s.incrementTotalTasbeeh);

  const items = useMemo(() => {
    const all = buildEncyclopediaSeedBundle().adhkarList;
    const list = all.filter((d) => d.period === period);
    return list.length > 0 ? list : all.filter((d) => d.period === 'MORNING');
  }, [period]);

  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [resolvedQuranMap, setResolvedQuranMap] = useState<Record<string, ResolvedQuranDhikr>>({});

  useEffect(() => {
    if (!visible) return;
    let active = true;

    const batch = items.map((d) => ({
      cacheId: d.id,
      input: {
        id: d.id,
        title: d.title,
        text: d.textDiacritized,
        sourceRef: d.sourceRef,
        entityType: 'DHIKR' as const,
        quranRef: d.quranRef,
      },
    }));

    void resolveQuranicDhikrBatchAsync(batch)
      .then((resolved) => {
        if (active) setResolvedQuranMap(resolved);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [visible, items]);

  const doneCount = items.filter((d) => (dailyDhikrCounts[d.id] ?? 0) >= d.repeatCount).length;

  const openInMushaf = (surah: number, ayah: number) => {
    onClose();
    router.push({
      pathname: '/quran',
      params: {
        surah: String(surah),
        ayah: String(ayah),
      },
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 justify-end pt-10">
        <View style={{ backgroundColor: theme.background, borderTopColor: theme.gold }} className="max-h-[90%] rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><X size={18} color={theme.textPrimary} /></Pressable>
            <View className="items-center"><Text style={{ color: theme.textPrimary }} className="text-base font-black">{getPeriodLabelAr(period)}</Text><Text style={{ color: theme.gold }} className="text-[11px] font-bold">المنجز {doneCount} من {items.length}</Text></View>
            <Pressable onPress={() => { onClose(); router.push({ pathname: '/duas', params: { tab: 'adhkar' } }); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1.5 flex-row-reverse items-center gap-1">
              <Text style={{ color: theme.sage }} className="text-[10px] font-black">قسم الأذكار</Text><ArrowLeft size={11} color={theme.sage} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 38, gap: 12 }} showsVerticalScrollIndicator={false}>
            {items.map((d, idx) => {
              const cur = dailyDhikrCounts[d.id] ?? 0;
              const done = cur >= d.repeatCount;
              const dhikrInput = {
                id: d.id,
                title: d.title,
                text: d.textDiacritized,
                sourceRef: d.sourceRef,
                entityType: 'DHIKR' as const,
                quranRef: d.quranRef,
              };
              const identifiedQuran = identifyQuranicDhikr(dhikrInput);
              const resolvedQuran =
                resolvedQuranMap[d.id] ?? getCachedResolvedQuranDhikr(dhikrInput);

              const targetSurah = resolvedQuran?.surah ?? identifiedQuran?.surah ?? d.quranRef?.surah;
              const targetAyah = resolvedQuran?.ayah ?? identifiedQuran?.ayah ?? d.quranRef?.ayah;
              const isOpen = Boolean(expandedMap[d.id]);

              return (
                <View key={d.id} style={{ backgroundColor: done ? theme.sageSoftBg : theme.surface, borderColor: done ? theme.sage : theme.border }} className="rounded-3xl border p-4 gap-2.5">
                  <View className="flex-row-reverse items-center justify-between gap-2">
                    <View className="flex-row-reverse items-center gap-2 flex-1">
                      <View style={{ backgroundColor: done ? theme.sage : theme.goldSoftBg }} className="w-7 h-7 rounded-full items-center justify-center"><Text style={{ color: done ? '#FFF' : theme.gold }} className="text-xs font-black">{idx + 1}</Text></View>
                      <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">{d.title}</Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        onShowEvidence({
                          titleAr: d.title,
                          authenticText:
                            d.proofTextAr ??
                            (resolvedQuran?.isQuranText ? resolvedQuran.uthmaniText : d.textDiacritized),
                          virtueAr: d.virtueNote,
                          whyEvidenceAr: d.gradeDetails,
                          sourceCitation: d.sourceRef,
                          grade: mapGrade(d.grade),
                        })
                      }
                      style={{ backgroundColor: theme.surfaceElevated }}
                      className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1"
                    >
                      <ShieldCheck size={12} color={theme.gold} />
                      <Text style={{ color: theme.gold }} className="text-[10px] font-bold">الدليل</Text>
                    </Pressable>
                  </View>

                  {(() => {
                    if (resolvedQuran?.isQuranText) {
                      const canCollapse = resolvedQuran.ayahCount > 10;
                      const displayUthmani =
                        !canCollapse || isOpen
                          ? resolvedQuran.uthmaniText
                          : resolvedQuran.previewUthmaniText;

                      return (
                        <View className="gap-2">
                          <Text
                            style={{
                              color: theme.textPrimary,
                              fontFamily: 'UthmanicHafs',
                              fontSize: 20,
                              lineHeight: 38,
                              textAlign: 'right',
                              writingDirection: 'rtl',
                            }}
                          >
                            {displayUthmani}
                          </Text>
                          <View className="flex-row-reverse flex-wrap items-center gap-2">
                            {canCollapse ? (
                              <Pressable
                                onPress={() => setExpandedMap((m) => ({ ...m, [d.id]: !m[d.id] }))}
                                style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
                                className="rounded-xl border px-3 py-1"
                              >
                                <Text style={{ color: theme.gold }} className="text-[11px] font-black">
                                  {isOpen
                                    ? 'عرض المختصر ▴'
                                    : `عرض النص العثماني كاملاً (${resolvedQuran.ayahCount} آية) ▾`}
                                </Text>
                              </Pressable>
                            ) : null}
                            <Pressable
                              onPress={() => openInMushaf(resolvedQuran.surah, resolvedQuran.ayah)}
                              style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                              className="rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5"
                            >
                              <BookOpen size={12} color={theme.sage} />
                              <Text style={{ color: theme.sage }} className="text-[11px] font-black">
                                افتحها في المصحف 📖
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    }

                    if (identifiedQuran?.forceQuranText && !resolvedQuran) {
                      return (
                        <View className="gap-2">
                          <Text style={{ color: theme.textMuted }} className="text-sm leading-7 text-right">
                            جارٍ جلب النص العثماني الموثق من المصحف...
                          </Text>
                          <View className="flex-row-reverse flex-wrap items-center gap-2">
                            <Pressable
                              onPress={() => openInMushaf(identifiedQuran.surah, identifiedQuran.ayah)}
                              style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                              className="rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5"
                            >
                              <BookOpen size={12} color={theme.sage} />
                              <Text style={{ color: theme.sage }} className="text-[11px] font-black">
                                افتحها في المصحف 📖
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    }

                    const fullText = resolveFullDhikrText(d);
                    return (
                      <View className="gap-2">
                        <Text style={{ color: theme.textPrimary }} className="text-base leading-8 text-right font-semibold">{isOpen && fullText ? fullText : d.textDiacritized}</Text>
                        <View className="flex-row-reverse flex-wrap items-center gap-2">
                          {fullText ? (
                            <Pressable onPress={() => setExpandedMap((m) => ({ ...m, [d.id]: !m[d.id] }))} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-xl border px-3 py-1">
                              <Text style={{ color: theme.gold }} className="text-[11px] font-black">{isOpen ? 'عرض المختصر ▴' : 'عرض النص الكامل ▾'}</Text>
                            </Pressable>
                          ) : null}
                          {typeof targetSurah === 'number' && typeof targetAyah === 'number' ? (
                            <Pressable
                              onPress={() => openInMushaf(targetSurah, targetAyah)}
                              style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                              className="rounded-xl border px-3 py-1.5 flex-row-reverse items-center gap-1.5"
                            >
                              <BookOpen size={12} color={theme.sage} />
                              <Text style={{ color: theme.sage }} className="text-[11px] font-black">
                                افتحها في المصحف 📖
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    );
                  })()}

                  <View className="flex-row-reverse items-center gap-2 pt-1">
                    <Pressable onPress={() => { incrementDhikrProgress(d.id, d.repeatCount); incrementTotalTasbeeh(1); }} style={{ backgroundColor: done ? theme.sage : theme.gold }} className="flex-1 rounded-2xl py-2.5 items-center"><Text style={{ color: done ? '#FFF' : theme.onGold }} className="text-xs font-black">{done ? `✓ اكتمل (${d.repeatCount}/${d.repeatCount})` : `قرأتُه (${cur} / ${d.repeatCount})`}</Text></Pressable>
                    {!done && d.repeatCount > 1 ? <Pressable onPress={() => { completeDhikrImmediately(d.id, d.repeatCount); incrementTotalTasbeeh(Math.max(1, d.repeatCount - cur)); }} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl px-3.5 py-2.5"><Text style={{ color: theme.sage }} className="text-xs font-bold">إتمام الكل</Text></Pressable> : null}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const IOS_MODAL_CLOSE_DELAY_MS = 340;

export function ProactiveWirdModal({ visible, theme, summary, nextSuggestedAr, onClose, onOpenPicker, onCompleteWird }: {
  visible: boolean; theme: NafsiThemePalette; summary: WirdDailySummary | null; nextSuggestedAr: string;
  onClose: () => void; onOpenPicker: () => void; onCompleteWird: () => void;
}) {
  const router = useRouter();
  const [proactiveDoneNote, setProactiveDoneNote] = useState<string | null>(null);
  const pickerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) {
      setProactiveDoneNote(null);
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      if (pickerTimerRef.current !== null) {
        clearTimeout(pickerTimerRef.current);
        pickerTimerRef.current = null;
      }
    };
  }, []);

  if (!summary) return null;
  const pct = summary.isCompletedToday ? 100 : (summary.progressPct ?? Math.round((summary.readPagesToday / Math.max(1, summary.dailyPages)) * 100));

  const handleOpenPickerSafely = () => {
    if (pickerTimerRef.current !== null) {
      clearTimeout(pickerTimerRef.current);
      pickerTimerRef.current = null;
    }
    onClose();
    if (Platform.OS === 'ios') {
      pickerTimerRef.current = setTimeout(() => {
        pickerTimerRef.current = null;
        onOpenPicker();
      }, IOS_MODAL_CLOSE_DELAY_MS);
    } else {
      onOpenPicker();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 justify-center px-4">
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 gap-3.5">
          <View className="flex-row items-center justify-between"><Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable><Text style={{ color: theme.textPrimary }} className="text-base font-black">وردك القرآني المتجدد</Text></View>
          <View style={{ backgroundColor: theme.surfaceElevated, borderColor: summary.isCompletedToday ? theme.sage : theme.gold }} className="rounded-2xl border p-4 gap-2">
            <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-black">{summary.presetTitleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">المنجز كلياً: {summary.completedWirdsCount}</Text></View>
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">{summary.isCompletedToday ? `✓ أتممت ورد اليوم بنجاح (سيتجدد غداً تلقائياً من ص ${summary.startPage})` : `المطلوب اليوم: من ص ${summary.startPage} إلى ص ${summary.targetEndPage} (متبقي ${summary.remainingPages} ص)`}</Text>
            <View style={{ backgroundColor: theme.surface }} className="h-2 w-full rounded-full overflow-hidden"><View style={{ width: `${pct}%`, backgroundColor: summary.isCompletedToday ? theme.sage : theme.gold }} className="h-full rounded-full" /></View>
          </View>
          {proactiveDoneNote || summary.isCompletedToday ? (
            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 gap-1"><View className="flex-row-reverse items-center gap-1.5"><Sparkles size={14} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">الخطوة الاستباقية التالية:</Text></View><Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">{proactiveDoneNote ?? `ورد الغد محضّر تلقائياً من ص ${summary.startPage} • ونقترح عليك الآن: ${nextSuggestedAr}.`}</Text></View>
          ) : null}
          <View className="gap-2">
            <Pressable onPress={() => { onClose(); router.push({ pathname: '/quran', params: { page: String(summary.resumePage), wirdMin: String(summary.startPage), wirdMax: String(summary.targetEndPage) } }); }} style={{ backgroundColor: theme.gold }} className="rounded-2xl py-3 flex-row-reverse items-center justify-center gap-2"><BookOpen size={15} color={theme.onGold} /><Text style={{ color: theme.onGold }} className="text-xs font-black">{summary.isCompletedToday ? 'تلاوة إضافية في المصحف' : `اقرأ وردك الآن (ص ${summary.resumePage})`}</Text></Pressable>
            <View className="flex-row-reverse gap-2">
              {!summary.isCompletedToday ? <Pressable onPress={() => { onCompleteWird(); setProactiveDoneNote(`بارك الله فيك! جُهّز ورد الغد تلقائياً، والآن حان وقت: ${nextSuggestedAr}.`); }} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-2xl py-2.5 flex-row-reverse items-center justify-center gap-1.5"><Check size={14} color="#FFF" /><Text className="text-white text-xs font-black">أتممت ورد اليوم</Text></Pressable> : null}
              <Pressable onPress={handleOpenPickerSafely} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-1 rounded-2xl border py-2.5 flex-row-reverse items-center justify-center gap-1.5"><SlidersHorizontal size={13} color={theme.textPrimary} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تخصيص الورد</Text></Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}