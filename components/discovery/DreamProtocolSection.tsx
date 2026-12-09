import {
  AlertTriangle, BookOpen, CheckCircle2, HeartHandshake,
  Moon, RotateCcw, Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getGradeBadgeStyle } from '@/components/nafsi/EvidenceModal';
import { useNafsiTheme } from '@/constants/theme';
import {
  DREAM_QURAN_MODELS, DREAM_SCHOLAR_GUIDANCE,
  DREAM_THREE_TYPES, NIGHTMARE_SIX_STEPS,
} from '@/data/dreamEtiquetteData';
import { getSurahMeta } from '@/lib/quranDb';

export type DreamSectionFilter = 'all' | 'emergency' | 'types' | 'scholars';

interface DreamProtocolSectionProps {
  onOpenInMushaf: (surah: number, ayah: number, page: number, label: string) => void;
  autoOpenEmergency?: boolean;
  activeSection?: DreamSectionFilter;
}

export function DreamProtocolSection({
  onOpenInMushaf,
  autoOpenEmergency = false,
  activeSection = 'all',
}: DreamProtocolSectionProps) {
  const theme = useNafsiTheme();
  const [emergencyOpen, setEmergencyOpen] = useState(
    autoOpenEmergency || activeSection === 'emergency'
  );
  const [doneSteps, setDoneSteps] = useState<number[]>([]);

  useEffect(() => {
    if (autoOpenEmergency || activeSection === 'emergency') setEmergencyOpen(true);
  }, [autoOpenEmergency, activeSection]);

  const toggleStep = (stepNum: number) => {
    setDoneSteps((prev) =>
      prev.includes(stepNum) ? prev.filter((n) => n !== stepNum) : [...prev, stepNum]
    );
  };

  const allSixDone = doneSteps.length === NIGHTMARE_SIX_STEPS.length;
  const showEmergency = activeSection === 'all' || activeSection === 'emergency';
  const showTypes = activeSection === 'all' || activeSection === 'types';
  const showScholars = activeSection === 'all' || activeSection === 'scholars';

  return (
    <View className="gap-3.5">
      {showEmergency ? (
        <View style={{ backgroundColor: theme.surface, borderColor: theme.coral }} className="rounded-3xl border p-4 gap-3">
          <Pressable
            onPress={() => setEmergencyOpen((v) => !v)}
            className="flex-row items-center justify-between gap-3 active:opacity-85"
          >
            <View className="flex-1">
              <View className="flex-row items-center justify-between gap-2 mb-0.5">
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                  زر الإسعاف الليلي: أفزعتني رؤيا
                </Text>
                <View style={{ backgroundColor: theme.coralSoftBg }} className="rounded-full px-2.5 py-0.5 shrink-0">
                  <Text style={{ color: theme.coral }} className="text-[10px] font-bold">
                    {emergencyOpen ? 'إخفاء الخطوات' : 'اضغط للتحصين الفوري'}
                  </Text>
                </View>
              </View>
              <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
                البروتوكول النبوي المتكامل في 6 خطوات عملية عند الاستيقاظ مفزوعاً من منام مكروه.
              </Text>
            </View>
            <View style={{ backgroundColor: theme.coralSoftBg }} className="w-11 h-11 rounded-2xl items-center justify-center shrink-0">
              <Moon size={20} color={theme.coral} />
            </View>
          </Pressable>

          {emergencyOpen ? (
            <View className="gap-2 pt-1">
              <View className="flex-row items-center justify-between gap-2">
                <Text style={{ color: theme.sage }} className="text-xs font-bold text-right flex-1">
                  نفّذ الخطوات بالترتيب ({doneSteps.length} من 6):
                </Text>
                {doneSteps.length > 0 ? (
                  <Pressable onPress={() => setDoneSteps([])} style={{ backgroundColor: theme.surfaceElevated }} className="flex-row items-center gap-1 rounded-xl px-2.5 py-1">
                    <RotateCcw size={12} color={theme.textMuted} />
                    <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">إعادة</Text>
                  </Pressable>
                ) : null}
              </View>
              {NIGHTMARE_SIX_STEPS.map((st) => {
                const checked = doneSteps.includes(st.stepNumber);
                return (
                  <Pressable
                    key={st.stepNumber}
                    onPress={() => toggleStep(st.stepNumber)}
                    style={{
                      backgroundColor: checked ? theme.sageSoftBg : theme.surfaceElevated,
                      borderColor: checked ? theme.sage : theme.border,
                    }}
                    className="rounded-2xl border p-3 flex-row items-center justify-between gap-2.5"
                  >
                    <View className="flex-1">
                      <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right mb-0.5">
                        {st.stepNumber}. {st.titleAr}
                      </Text>
                      <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">
                        {st.actionAr}
                      </Text>
                    </View>
                    <CheckCircle2 size={20} color={checked ? theme.sage : theme.textMuted} />
                  </Pressable>
                );
              })}
              {allSixDone ? (
                <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3 flex-row items-center gap-2">
                  <Sparkles size={16} color={theme.sage} />
                  <Text style={{ color: theme.sage }} className="flex-1 text-xs font-bold text-right leading-5">
                    أحسنت؛ اكتم هذا الحلم ولا تخبر به أحداً أبداً، وتوكل على الله فلن يضرك بإذن الله.
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {showTypes ? (
        <View className="gap-2.5">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right px-1">
            التقسيم الشرعي لما يراه النائم
          </Text>
          {DREAM_THREE_TYPES.map((card) => {
            const badge = getGradeBadgeStyle(card.grade);
            return (
              <View key={card.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-1.5">
                <View className="flex-row items-center justify-between gap-2">
                  <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">{card.titleAr}</Text>
                  <View style={{ backgroundColor: badge.bg }} className="rounded-full px-2.5 py-0.5 shrink-0">
                    <Text style={{ color: badge.color }} className="text-[10px] font-bold">{badge.labelAr}</Text>
                  </View>
                </View>
                <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">{card.sourceAr}</Text>
                <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{card.rulingAr}</Text>
                <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl p-2.5 mt-0.5">
                  <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold text-right leading-5">{card.tellOthersRuleAr}</Text>
                </View>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right mt-0.5">{card.evidenceAr}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {showScholars ? (
        <View className="gap-3">
          <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2">
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={16} color={theme.gold} />
              <Text style={{ color: theme.gold }} className="text-xs font-black text-right flex-1">
                ضابط شرعي صارم: لا مفسر أحلام آلي ولا قاموس رموز
              </Text>
            </View>
            {DREAM_SCHOLAR_GUIDANCE.map((g) => (
              <View key={g.id} style={{ backgroundColor: theme.surface }} className="rounded-2xl p-3 gap-1">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{g.titleAr}</Text>
                <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{g.bodyAr}</Text>
                <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right">{g.sourceAr}</Text>
              </View>
            ))}
          </View>
          {DREAM_QURAN_MODELS.map((m) => (
            <View key={m.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
              <View className="flex-row items-center gap-2">
                <HeartHandshake size={15} color={theme.sage} />
                <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{m.titleAr}</Text>
              </View>
              <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{m.summaryAr}</Text>
              <View className="flex-row items-center justify-between gap-2">
                <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right flex-1">{m.sourceRefAr}</Text>
                {m.quranRef ? (
                  <Pressable
                    onPress={() => onOpenInMushaf(m.quranRef!.surah, m.quranRef!.ayah, getSurahMeta(m.quranRef!.surah).startPage, m.quranRef!.labelAr)}
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="flex-row items-center gap-1 rounded-xl px-3 py-1.5 shrink-0"
                  >
                    <BookOpen size={12} color={theme.sage} />
                    <Text style={{ color: theme.sage }} className="text-[10px] font-bold">فتح في المصحف</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
