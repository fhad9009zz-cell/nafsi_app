import { useRouter } from 'expo-router';
import { AlertTriangle, BookOpen, CheckCircle2, Info, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import type { HadithGrade } from '@/types/nafsi';

export interface EvidencePayload {
  titleAr: string;
  authenticText: string;
  virtueAr?: string;
  whyEvidenceAr: string;
  sourceCitation: string;
  grade: HadithGrade;
  disputeNote?: string;
  howToStepsAr?: readonly string[];
}

export function getGradeBadgeStyle(grade: HadithGrade): { labelAr: string; color: string; bg: string } {
  if (grade === 'sahih') return { labelAr: 'الدرجة 1: صحيح ثابت', color: '#5E8C72', bg: 'rgba(94, 140, 114, 0.14)' };
  if (grade === 'hasan_disputed') return { labelAr: 'الدرجة 2: حسن أو مختلف فيه', color: '#B8924A', bg: 'rgba(184, 146, 74, 0.14)' };
  return { labelAr: 'الدرجة 3: ضعيف / موضوع (تحذير)', color: '#C26D5B', bg: 'rgba(194, 109, 91, 0.14)' };
}

export function EvidenceModal({ visible, payload, onClose }: { visible: boolean; payload: EvidencePayload | null; onClose: () => void }) {
  const theme = useNafsiTheme();
  const router = useRouter();
  if (!payload) return null;
  const badge = getGradeBadgeStyle(payload.grade);
  const norm = (s?: string) => (s ?? '').replace(/\s+/g, ' ').trim();
  const virtue = norm(payload.virtueAr);
  const why = norm(payload.whyEvidenceAr);
  const src = norm(payload.sourceCitation);
  const disp = norm(payload.disputeNote);
  const steps = payload.howToStepsAr?.filter(Boolean) ?? [];
  const showWhy = Boolean(why && why !== virtue && why !== src && why !== disp);
  const showDisp = Boolean(disp && disp !== src && disp !== why && disp !== virtue);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/55 justify-end sm:justify-center px-4 pb-6 pt-12">
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="w-full max-w-lg self-center rounded-3xl border overflow-hidden max-h-[85%]">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-5 py-4 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><X size={18} color={theme.textPrimary} /></Pressable>
            <View className="flex-row items-center gap-2"><Text style={{ color: theme.textPrimary }} className="text-base font-bold">التأصيل الشرعي والدليل الموثق</Text><BookOpen size={18} color={theme.sage} /></View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
            <View style={{ backgroundColor: badge.bg }} className="self-end flex-row items-center gap-1.5 rounded-full px-3 py-1.5">
              <Text style={{ color: badge.color }} className="text-xs font-bold">{badge.labelAr}</Text>
              {payload.grade === 'sahih' ? <CheckCircle2 size={14} color={badge.color} /> : payload.grade === 'hasan_disputed' ? <Info size={14} color={badge.color} /> : <AlertTriangle size={14} color={badge.color} />}
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-lg font-bold text-right">{payload.titleAr}</Text>

            {steps.length > 0 ? (
              <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-4 gap-2">
                <View className="flex-row-reverse items-center gap-1.5">
                  <CheckCircle2 size={14} color={theme.sage} />
                  <Text style={{ color: theme.sage }} className="text-xs font-black">صفة الأداء على هدي النبي ﷺ (خطوة بخطوة):</Text>
                </View>
                {steps.map((step, i) => (
                  <Text key={i} style={{ color: theme.textPrimary }} className="text-xs text-right leading-6 font-semibold">• {step}</Text>
                ))}
              </View>
            ) : null}

            <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-4 gap-1.5">
              <Text style={{ color: theme.sage }} className="text-[11px] font-black text-right">الدليل من القرآن والسنة:</Text>
              <Text style={{ color: theme.textPrimary }} className="text-sm text-right leading-7 font-semibold">{payload.authenticText}</Text>
            </View>

            {virtue ? (
              <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3.5 gap-1">
                <View className="flex-row-reverse items-center gap-1"><Sparkles size={13} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-black">الفضل والثمرة:</Text></View>
                <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6 font-semibold">{virtue}</Text>
              </View>
            ) : null}

            {showWhy ? (
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-1">
                <Text style={{ color: theme.textSecondary }} className="text-[11px] font-black text-right">البيان والتفصيل:</Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-6">{why}</Text>
              </View>
            ) : null}

            {showDisp ? (
              <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3.5">
                <Text style={{ color: theme.gold }} className="text-xs text-right leading-5 font-semibold">{disp}</Text>
              </View>
            ) : null}

            <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3.5">
              <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">التخريج والمصدر: {payload.sourceCitation}</Text>
            </View>
            <Pressable onPress={() => { onClose(); router.push({ pathname: '/verify', params: { q: payload.titleAr } }); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 flex-row-reverse items-center justify-center gap-2">
              <ShieldCheck size={15} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-bold">توثيق سريع في «اسأل وتحقق»</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
