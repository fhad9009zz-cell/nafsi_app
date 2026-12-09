import { useRouter } from 'expo-router';
import {
  BookOpen, Check, CheckCircle2, ChevronDown, ChevronUp,
  Clock, Droplets, Eye, LampCeiling, Moon, ShieldAlert, Sparkles, Trees,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { getGradeBadgeStyle, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import type { StageActionType } from '@/components/stage/Nafsi3DStage';
import type { NafsiThemePalette } from '@/constants/theme';
import type {
  PropheticDaySnapshot, PropheticSunnahItem,
  PropheticWindowId, SmartActionWindow,
} from '@/types/phase2';

interface NafsiBottomDockProps {
  theme: NafsiThemePalette;
  snapshot: PropheticDaySnapshot;
  todaySunnah: PropheticSunnahItem;
  completedWindowIds: PropheticWindowId[];
  isTodaySunnahDone: boolean;
  dockExpanded: boolean;
  tasbeehTapCount: number;
  onToggleDock: () => void;
  onToggleWindow: (win: SmartActionWindow) => void;
  onToggleSunnah: () => void;
  onShowEvidence: (payload: EvidencePayload) => void;
  onTriggerInteraction: (action: StageActionType, whisper: string) => void;
}

export function NafsiBottomDock({
  theme, snapshot, todaySunnah, completedWindowIds, isTodaySunnahDone,
  dockExpanded, tasbeehTapCount, onToggleDock, onToggleWindow,
  onToggleSunnah, onShowEvidence, onTriggerInteraction,
}: NafsiBottomDockProps) {
  const router = useRouter();
  const { height: screenHeight } = useWindowDimensions();
  const pendingWindows = snapshot.activeWindows.filter((w) => !completedWindowIds.includes(w.id));
  const nextPendingWindow = pendingWindows[0] ?? null;
  const todaySunnahBadge = getGradeBadgeStyle(todaySunnah.grade);
  const doneActiveWindowsCount = snapshot.activeWindows.length - pendingWindows.length;
  const doneTodayCount = doneActiveWindowsCount + (isTodaySunnahDone ? 1 : 0);
  const totalTodayCount = snapshot.activeWindows.length + 1;

  const glassDockBg = theme.isDark ? 'rgba(14, 19, 25, 0.88)' : 'rgba(251, 248, 241, 0.92)';
  const glassDockBorder = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(184, 146, 74, 0.28)';

  const openWindowTarget = (win: SmartActionWindow) => {
    if (win.id === 'kahf_friday') { router.push({ pathname: '/quran', params: { surah: '18' } }); return; }
    if (win.id === 'sleep_wird') { router.push({ pathname: '/quran', params: { surah: '67' } }); return; }
    if (win.actionRoute === '/duas') {
      router.push({ pathname: '/duas', params: win.actionTab ? { tab: win.actionTab } : undefined });
      return;
    }
    if (win.actionRoute === '/tasbih') { router.push('/tasbih'); return; }
    if (win.actionRoute === '/explore') { router.push('/(tabs)/explore' as never); return; }
    router.push('/quran');
  };

  const getAccentPalette = (tone: SmartActionWindow['accentTone']) => {
    switch (tone) {
      case 'gold': return { fg: theme.gold, bg: theme.goldSoftBg };
      case 'sky': return { fg: theme.sky, bg: 'rgba(78, 128, 152, 0.14)' };
      case 'violet': return { fg: theme.violet, bg: 'rgba(126, 107, 158, 0.14)' };
      default: return { fg: theme.sage, bg: theme.sageSoftBg };
    }
  };

  return (
    <View pointerEvents="box-none" className="px-3.5 pb-3">
      <View pointerEvents="box-none" className="flex-row items-center justify-between gap-1.5 mb-1.5">
        <Pressable onPress={() => onTriggerInteraction('Tasbeeh', 'سبحان الله وبحمده، سبحان الله العظيم')} className="flex-1 flex-row items-center justify-center gap-1 rounded-full bg-black/45 border border-amber-200/35 py-1.5 px-2 active:opacity-80">
          <Sparkles size={12} color="#F8E3A3" />
          <Text className="text-[10px] font-bold text-amber-100">تسبيح ({tasbeehTapCount})</Text>
        </Pressable>
        <Pressable onPress={() => onTriggerInteraction('WaterRipple', 'حُطّت خطاياه وإن كانت مثل زبد البحر')} className="flex-row items-center justify-center gap-1 rounded-full bg-black/45 border border-sky-200/30 py-1.5 px-2.5 active:opacity-80">
          <Droplets size={12} color="#7DD3FC" />
          <Text className="text-[10px] font-bold text-sky-100">النهر</Text>
        </Pressable>
        <Pressable onPress={() => onTriggerInteraction('FloraBloom', 'غراس الجنة: سبحان الله والحمد لله ولا إله إلا الله والله أكبر')} className="flex-row items-center justify-center gap-1 rounded-full bg-black/45 border border-emerald-200/30 py-1.5 px-2.5 active:opacity-80">
          <Trees size={12} color="#86EFAC" />
          <Text className="text-[10px] font-bold text-emerald-100">النخيل</Text>
        </Pressable>
        <Pressable onPress={() => onTriggerInteraction('LanternGlow', 'الله نور السماوات والأرض')} className="flex-row items-center justify-center gap-1 rounded-full bg-black/45 border border-amber-200/30 py-1.5 px-2.5 active:opacity-80">
          <LampCeiling size={12} color="#FCD34D" />
          <Text className="text-[10px] font-bold text-amber-100">المشكاة</Text>
        </Pressable>
      </View>

      <View pointerEvents="box-none" className="flex-row items-center justify-between gap-1.5 mb-2">
        <Pressable onPress={() => router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never)} className="flex-1 flex-row items-center justify-center gap-1 rounded-full bg-black/50 border border-rose-200/30 py-1 px-2 active:opacity-80">
          <Moon size={11} color="#FDA4AF" />
          <Text className="text-[10px] font-bold text-rose-100">أفزعتني رؤيا</Text>
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: '/gaze', params: { tab: 'covenant' } } as never)} className="flex-1 flex-row items-center justify-center gap-1 rounded-full bg-black/50 border border-emerald-200/30 py-1 px-2 active:opacity-80">
          <Eye size={11} color="#86EFAC" />
          <Text className="text-[10px] font-bold text-emerald-100">غض البصر</Text>
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: '/ruqyah', params: { tab: 'ruqyah' } } as never)} className="flex-1 flex-row items-center justify-center gap-1 rounded-full bg-black/50 border border-amber-200/30 py-1 px-2 active:opacity-80">
          <ShieldAlert size={11} color="#FCD34D" />
          <Text className="text-[10px] font-bold text-amber-100">وسوسة وتحصين</Text>
        </Pressable>
      </View>

      <View
        style={{
          backgroundColor: glassDockBg,
          borderColor: glassDockBorder,
          maxHeight: dockExpanded ? Math.round(screenHeight * 0.56) : undefined,
        }}
        className="rounded-3xl border overflow-hidden"
      >
        <Pressable onPress={onToggleDock} className="flex-row items-center justify-between px-4 py-2.5 active:opacity-80">
          <View className="flex-row items-center gap-1.5">
            {dockExpanded ? <ChevronDown size={18} color={theme.textPrimary} /> : <ChevronUp size={18} color={theme.textPrimary} />}
            <Text style={{ color: theme.sage }} className="text-xs font-bold">
              {dockExpanded ? 'إخفاء القائمة' : 'أوراد ومواقيت اليوم'}
            </Text>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-full px-2 py-0.5">
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold">{doneTodayCount} من {totalTodayCount}</Text>
            </View>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
              {snapshot.nextPrayerNameAr} • {snapshot.nextPrayerCountdownAr}
            </Text>
            <Clock size={14} color={theme.gold} />
          </View>
        </Pressable>

        {!dockExpanded && snapshot.answerWindow ? (
          <View style={{ borderTopColor: theme.border, backgroundColor: theme.goldSoftBg }} className="flex-row items-center justify-between px-4 py-1.5 border-t gap-2">
            <Text style={{ color: theme.gold }} className="flex-1 text-[11px] font-bold text-right" numberOfLines={1}>
              {snapshot.answerWindow.titleAr} • {snapshot.answerWindow.countdownAr}
            </Text>
            <Pressable
              onPress={() => router.push({ pathname: '/duas', params: { tab: snapshot.answerWindow!.targetTab } })}
              style={{ backgroundColor: theme.gold }}
              className="rounded-lg px-2.5 py-1 shrink-0"
            >
              <Text className="text-[10px] font-bold text-white">ادعُ الآن</Text>
            </Pressable>
          </View>
        ) : null}

        {!dockExpanded && snapshot.prohibitedPrayerWindow ? (
          <View style={{ borderTopColor: theme.border, backgroundColor: theme.coralSoftBg }} className="flex-row items-center justify-between px-4 py-1.5 border-t gap-2">
            <Text style={{ color: theme.coral }} className="flex-1 text-[10px] font-bold text-right" numberOfLines={1}>
              {snapshot.prohibitedPrayerWindow.titleAr} — ركّز على القرآن والتسبيح
            </Text>
            <View className="flex-row items-center gap-1 shrink-0">
              <Pressable onPress={() => router.push('/quran')} style={{ backgroundColor: theme.surface }} className="rounded-lg px-2 py-1">
                <Text style={{ color: theme.textPrimary }} className="text-[10px] font-bold">القرآن</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/tasbih')} style={{ backgroundColor: theme.surface }} className="rounded-lg px-2 py-1">
                <Text style={{ color: theme.sage }} className="text-[10px] font-bold">التسبيح</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {!dockExpanded ? (
          nextPendingWindow ? (
            <View style={{ borderTopColor: theme.border }} className="flex-row items-center justify-between px-4 py-2 border-t gap-2">
              <View className="flex-1">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right" numberOfLines={1}>
                  {nextPendingWindow.titleAr}
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right" numberOfLines={1}>
                  الأولوية الآن • {nextPendingWindow.timeRangeLabel}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 shrink-0">
                <Pressable onPress={() => openWindowTarget(nextPendingWindow)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1.5">
                  <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
                    {nextPendingWindow.actionLabelAr ?? 'تنفيذ'}
                  </Text>
                </Pressable>
                <Pressable onPress={() => onToggleWindow(nextPendingWindow)} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-3 py-1.5">
                  <Text style={{ color: theme.sage }} className="text-[11px] font-bold">تم</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={{ borderTopColor: theme.border }} className="flex-row items-center justify-between px-4 py-2 border-t gap-2">
              <Text style={{ color: theme.sage }} className="flex-1 text-[11px] font-bold text-right" numberOfLines={1}>
                أتممت أوراد الوقت — «أحب الدين إليه ما دام عليه صاحبه»
              </Text>
              <Pressable onPress={() => router.push({ pathname: '/duas', params: { tab: 'asma' } })} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1.5 shrink-0">
                <Text style={{ color: theme.gold }} className="text-[10px] font-bold">الأسماء الـ 99</Text>
              </Pressable>
            </View>
          )
        ) : null}

        {!dockExpanded ? (
          <View style={{ borderTopColor: theme.border }} className="flex-row items-center justify-between px-4 py-2 border-t gap-2">
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5 mb-0.5">
                <View style={{ backgroundColor: isTodaySunnahDone ? theme.sageSoftBg : theme.goldSoftBg }} className="rounded-full px-2 py-0.5 shrink-0">
                  <Text style={{ color: isTodaySunnahDone ? theme.sage : theme.gold }} className="text-[10px] font-bold">مهمة اليوم</Text>
                </View>
                <Text style={{ color: theme.textPrimary }} className="flex-1 text-xs font-bold text-right" numberOfLines={1}>{todaySunnah.titleAr}</Text>
              </View>
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right" numberOfLines={1}>{todaySunnah.shortActionAr}</Text>
            </View>
            <View className="flex-row items-center gap-1.5 shrink-0">
              <Pressable
                onPress={() => onShowEvidence({
                  titleAr: todaySunnah.titleAr, authenticText: todaySunnah.authenticText,
                  whyEvidenceAr: todaySunnah.whyEvidenceAr, sourceCitation: todaySunnah.sourceCitation,
                  grade: todaySunnah.grade, disputeNote: todaySunnah.disputeNote,
                })}
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-xl px-2.5 py-1.5 active:opacity-80"
              >
                <Text style={{ color: theme.textSecondary }} className="text-[11px] font-semibold">الدليل</Text>
              </Pressable>
              <Pressable onPress={onToggleSunnah} style={{ backgroundColor: isTodaySunnahDone ? theme.sage : theme.goldSoftBg }} className="rounded-xl px-3 py-1.5 flex-row items-center gap-1 active:opacity-80">
                {isTodaySunnahDone ? <><Check size={13} color="#FFFFFF" /><Text className="text-[11px] font-bold text-white">تم</Text></> : <Text style={{ color: theme.gold }} className="text-[11px] font-bold">تطبيق</Text>}
              </Pressable>
            </View>
          </View>
        ) : null}

        {dockExpanded ? (
          <ScrollView style={{ borderTopColor: theme.border }} className="border-t" contentContainerStyle={{ padding: 14, paddingBottom: 18 }} showsVerticalScrollIndicator={false}>
            <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border px-3 py-2 mb-3">
              <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right leading-4">
                سجل إنجازك سري ومحلي على جهازك فقط (بلا نقاط ولا تنافس) — «سددوا وقاربوا وأبشروا» والعافية والقصد والنشاط على العبادة.
              </Text>
            </View>

            {snapshot.prohibitedPrayerWindow ? (
              <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border p-3 mb-3 gap-1">
                <Text style={{ color: theme.coral }} className="text-xs font-black text-right">{snapshot.prohibitedPrayerWindow.titleAr}</Text>
                <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-4">{snapshot.prohibitedPrayerWindow.guidanceAr}</Text>
              </View>
            ) : null}

            <View style={{ backgroundColor: theme.surface, borderColor: isTodaySunnahDone ? theme.sage : theme.gold }} className="rounded-2xl border p-4 mb-4">
              <View className="flex-row items-center justify-between mb-2 gap-2">
                <Text style={{ color: theme.gold }} className="text-xs font-bold text-right flex-1">مهمة اليوم (سنة مهجورة)</Text>
                <View style={{ backgroundColor: todaySunnahBadge.bg }} className="rounded-full px-2.5 py-0.5 shrink-0">
                  <Text style={{ color: todaySunnahBadge.color }} className="text-[10px] font-bold">{todaySunnah.categoryLabel}</Text>
                </View>
              </View>
              <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right mb-1">{todaySunnah.titleAr}</Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5 mb-3">{todaySunnah.shortActionAr}</Text>
              <View className="flex-row items-center gap-2">
                <Pressable onPress={onToggleSunnah} style={{ backgroundColor: isTodaySunnahDone ? theme.sageSoftBg : theme.sage }} className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 active:opacity-85">
                  <CheckCircle2 size={15} color={isTodaySunnahDone ? theme.sage : '#FFFFFF'} />
                  <Text style={{ color: isTodaySunnahDone ? theme.sage : '#FFFFFF' }} className="text-xs font-bold">
                    {isTodaySunnahDone ? 'أحييت هذه السنة اليوم' : 'تطبيق وإحياء السنة'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onShowEvidence({
                    titleAr: todaySunnah.titleAr, authenticText: todaySunnah.authenticText,
                    whyEvidenceAr: todaySunnah.whyEvidenceAr, sourceCitation: todaySunnah.sourceCitation,
                    grade: todaySunnah.grade, disputeNote: todaySunnah.disputeNote,
                  })}
                  style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                  className="flex-row items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 active:opacity-80"
                >
                  <BookOpen size={14} color={theme.textPrimary} />
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">لماذا؟ (الدليل)</Text>
                </Pressable>
              </View>
            </View>

            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right mb-2.5">المتاح في وقتك الآن (طابور الأولوية)</Text>
            <View className="gap-2 mb-4">
              {snapshot.activeWindows.map((win) => {
                const isDone = completedWindowIds.includes(win.id);
                const accent = getAccentPalette(win.accentTone);
                return (
                  <View key={win.id} style={{ backgroundColor: theme.surface, borderColor: isDone ? theme.sage : theme.border }} className="rounded-2xl border p-3">
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-1">
                        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{win.titleAr}</Text>
                        <Text style={{ color: theme.textMuted }} className="text-[10px] text-right mt-0.5">{win.timeRangeLabel}</Text>
                      </View>
                      <View className="flex-row items-center gap-1.5 shrink-0">
                        <Pressable
                          onPress={() => onShowEvidence({
                            titleAr: win.titleAr, authenticText: win.hadithText,
                            whyEvidenceAr: `${win.subtitleAr}\nالوقت الشرعي: ${win.timeRangeLabel}.`,
                            sourceCitation: win.sourceCitation, grade: win.grade, disputeNote: win.disputeNote,
                          })}
                          style={{ backgroundColor: theme.surfaceElevated }}
                          className="rounded-xl px-2.5 py-1.5 active:opacity-80"
                        >
                          <Text style={{ color: theme.textSecondary }} className="text-[11px] font-semibold">لماذا؟</Text>
                        </Pressable>
                        <Pressable onPress={() => openWindowTarget(win)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1.5">
                          <Text style={{ color: theme.gold }} className="text-[11px] font-bold">{win.actionLabelAr ?? 'تنفيذ'}</Text>
                        </Pressable>
                        <Pressable onPress={() => onToggleWindow(win)} style={{ backgroundColor: isDone ? theme.sage : accent.bg }} className="rounded-xl px-3 py-1.5 flex-row items-center gap-1 active:opacity-80">
                          {isDone ? <><Check size={13} color="#FFFFFF" /><Text className="text-[11px] font-bold text-white">تم</Text></> : <Text style={{ color: accent.fg }} className="text-[11px] font-bold">أتممته</Text>}
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            <PrayerStripCard snapshot={snapshot} />
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}
