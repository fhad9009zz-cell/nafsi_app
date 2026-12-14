import { useRouter } from 'expo-router';
import { CheckCircle2, Moon, Sparkles, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import type { EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { PrayerStreakBadge } from '@/components/nafsi/PrayerStreakBadge';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import { ABANDONED_SUNAN_QUICK, CONTEXTUAL_DAILY_ADHKAR, SCARY_DREAM_PROTOCOL, type PropheticStationSpec } from '@/components/nafsi/propheticDayData';
import type { PropheticDayEvaluation } from '@/components/nafsi/propheticDayEval';
import type { NafsiThemePalette } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { PropheticDaySnapshot } from '@/types/phase2';

interface Props {
  visible: boolean;
  tab: 'map' | 'sunan' | 'emergency';
  onChangeTab: (t: 'map' | 'sunan' | 'emergency') => void;
  onClose: () => void;
  theme: NafsiThemePalette;
  snapshot: PropheticDaySnapshot;
  evaluation: PropheticDayEvaluation;
  onCompleteStation: (spec: PropheticStationSpec) => void;
  onShowEvidence: (p: EvidencePayload) => void;
}

export function NafsiMapAndEmergencyModal({ visible, tab, onChangeTab, onClose, theme, snapshot, evaluation, onCompleteStation, onShowEvidence }: Props) {
  const router = useRouter();
  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const setHijriOffset = (v: number) => useAppPrefsStore.getState().updatePrefs({ hijriDayOffset: Math.max(-2, Math.min(2, v)) });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/65 justify-end pt-12">
        <View style={{ backgroundColor: theme.background, borderTopColor: theme.gold }} className="max-h-[88%] rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable>
            <View className="flex-row-reverse gap-1.5">
              {([{ id: 'map', t: 'الـ 12 محطة والقضاء' }, { id: 'sunan', t: 'الأحوال والسنن' }, { id: 'emergency', t: 'أفزعتني رؤيا' }] as const).map((x) => (
                <Pressable key={x.id} onPress={() => onChangeTab(x.id)} style={{ backgroundColor: tab === x.id ? (x.id === 'emergency' ? theme.coral : theme.sage) : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5">
                  <Text style={{ color: tab === x.id ? '#FFF' : theme.textPrimary }} className="text-[10px] font-black">{x.t}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 34, gap: 12 }} showsVerticalScrollIndicator={false}>
            {tab === 'map' ? (
              <>
                <PrayerStripCard snapshot={snapshot} />
                <PrayerStreakBadge dateKey={snapshot.gregorianDateKey} />
                {evaluation.missedQadaStations.length > 0 ? (
                  <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-3xl border p-4 gap-2">
                    <Text style={{ color: theme.coral }} className="text-xs font-black text-right">درج تدارك الفائت والقضاء ({evaluation.missedQadaStations.length})</Text>
                    <Text style={{ color: theme.textSecondary }} className="text-[10px] text-right leading-4">الصلوات والسنن القبلية للفجر والظهر تُقضى (ابن باز)، بخلاف الأذكار المقيدة بالوقت ({evaluation.expiredTimedCount} انتهى محلها).</Text>
                    {evaluation.missedQadaStations.map((st) => (
                      <View key={st.spec.id} style={{ backgroundColor: theme.surface }} className="rounded-2xl p-3 flex-row-reverse items-center justify-between gap-2">
                        <View className="flex-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{st.spec.titleAr}</Text>{st.spec.qadaNoteAr ? <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{st.spec.qadaNoteAr}</Text> : null}</View>
                        <Pressable onPress={() => onCompleteStation(st.spec)} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3 py-1.5"><Text className="text-white text-[10px] font-black">قضيتُها</Text></Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}
                <View className="gap-2">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">التسلسل اليومي النبوي الكامل (12 محطة):</Text>
                  {evaluation.stations.map((st) => {
                    const isDone = st.status === 'completed'; const isNow = st.spec.id === evaluation.activeStation?.spec.id;
                    return (
                      <View key={st.spec.id} style={{ backgroundColor: isNow ? theme.goldSoftBg : theme.surface, borderColor: isNow ? theme.gold : isDone ? theme.sage : theme.border }} className="rounded-2xl border p-3 gap-1.5">
                        <View className="flex-row-reverse items-center justify-between">
                          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{st.spec.order}. {st.spec.titleAr}</Text>
                          <Text style={{ color: isDone ? theme.sage : isNow ? theme.gold : theme.textMuted }} className="text-[10px] font-black">{isDone ? 'منجز ✓' : isNow ? 'الآن' : st.status === 'missed_qada' ? 'قضاء' : st.status === 'expired_timed' ? 'فات وقته' : 'قادم'}</Text>
                        </View>
                        <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">{st.spec.actionAr}</Text>
                        <View className="flex-row-reverse items-center justify-between">
                          <Pressable onPress={() => onShowEvidence({ titleAr: st.spec.titleAr, authenticText: st.spec.evidenceTextAr, whyEvidenceAr: st.spec.whyAr, sourceCitation: st.spec.sourceCitationAr, grade: st.spec.grade, disputeNote: st.spec.disputeNoteAr, howToStepsAr: st.spec.howToStepsAr })}><Text style={{ color: theme.gold }} className="text-[10px] font-bold">{st.spec.howToStepsAr?.length ? 'كيف أؤديها + الدليل' : 'لماذا + الدليل'}</Text></Pressable>
                          {!isDone ? <Pressable onPress={() => onCompleteStation(st.spec)} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-lg px-2.5 py-1"><Text style={{ color: theme.sage }} className="text-[10px] font-bold">إتمام</Text></Pressable> : <CheckCircle2 size={14} color={theme.sage} />}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : tab === 'sunan' ? (
              <>
                <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2">
                  <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-black">تعديل دخول الشهر الهجري عند الرؤية</Text><Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">الحالي: {hijriDayOffset >= 0 ? `+${hijriDayOffset}` : hijriDayOffset} يوم</Text></View>
                  <View className="flex-row-reverse gap-1.5">{[-1, 0, 1].map((v) => <Pressable key={v} onPress={() => setHijriOffset(v)} style={{ backgroundColor: hijriDayOffset === v ? theme.sage : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: hijriDayOffset === v ? '#FFF' : theme.textPrimary }} className="text-xs font-bold">{v === 0 ? 'تقويم أم القرى' : v > 0 ? `+${v} يوم` : `${v} يوم`}</Text></Pressable>)}</View>
                </View>
                <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-1.5">
                  <View className="flex-row-reverse items-center gap-1.5"><Sparkles size={14} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">الهدي الأسبوعي لهذا اليوم</Text></View>
                  <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{evaluation.weeklyGuidanceAr}</Text>
                </View>
                <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right pt-1">أذكار الأحوال اليومية (تسوق، منزل، طعام، خلاء):</Text>
                {CONTEXTUAL_DAILY_ADHKAR.map((c) => (
                  <View key={c.id} style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-2xl border p-3.5 gap-1">
                    <Text style={{ color: theme.sage }} className="text-xs font-black text-right">{c.titleAr}</Text>
                    <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{c.textAr}</Text>
                    <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{c.noteAr}</Text>
                  </View>
                ))}
                <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right pt-1">السنن المهجورة:</Text>
                {ABANDONED_SUNAN_QUICK.map((s) => (
                  <View key={s.title} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-1">
                    <Text style={{ color: theme.gold }} className="text-xs font-black text-right">{s.title}</Text>
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{s.body}</Text>
                    <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">المصدر: {s.ref}</Text>
                  </View>
                ))}
              </>
            ) : (
              <View style={{ backgroundColor: theme.surface, borderColor: theme.coral }} className="rounded-3xl border p-4 gap-3">
                <View className="flex-row-reverse items-center gap-2"><Moon size={18} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-sm font-black">{SCARY_DREAM_PROTOCOL.titleAr}</Text></View>
                {SCARY_DREAM_PROTOCOL.steps.map((st) => <Text key={st} style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{st}</Text>)}
                <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 gap-1">
                  <Text style={{ color: theme.sage }} className="text-[11px] font-black text-right">ذكر من انتبه في جوف الليل (تعارّ):</Text>
                  <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{SCARY_DREAM_PROTOCOL.taarNightDhikr}</Text>
                </View>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{SCARY_DREAM_PROTOCOL.sourceAr}</Text>
                <Pressable onPress={() => { onClose(); router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never); }} style={{ backgroundColor: theme.coral }} className="rounded-2xl py-3 items-center"><Text className="text-white text-xs font-black">فتح قسم الرؤى والأحلام الكامل</Text></Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
