import { useRouter } from 'expo-router';
import { AlertTriangle, BookOpen, CheckCircle2, Info, ShieldCheck, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import type { HadithGrade } from '@/types/nafsi';

export interface EvidencePayload {
  titleAr: string;
  authenticText: string;
  whyEvidenceAr: string;
  sourceCitation: string;
  grade: HadithGrade;
  disputeNote?: string;
}

interface EvidenceModalProps {
  visible: boolean;
  payload: EvidencePayload | null;
  onClose: () => void;
}

export function getGradeBadgeStyle(grade: HadithGrade): {
  labelAr: string;
  color: string;
  bg: string;
} {
  if (grade === 'sahih') {
    return {
      labelAr: 'الدرجة 1: صحيح ثابت',
      color: '#5E8C72',
      bg: 'rgba(94, 140, 114, 0.14)',
    };
  }
  if (grade === 'hasan_disputed') {
    return {
      labelAr: 'الدرجة 2: حسن أو مختلف فيه',
      color: '#B8924A',
      bg: 'rgba(184, 146, 74, 0.14)',
    };
  }
  return {
    labelAr: 'الدرجة 3: ضعيف / موضوع (تحذير)',
    color: '#C26D5B',
    bg: 'rgba(194, 109, 91, 0.14)',
  };
}

export function EvidenceModal({
  visible,
  payload,
  onClose,
}: EvidenceModalProps) {
  const theme = useNafsiTheme();
  const router = useRouter();

  if (!payload) return null;
  const badge = getGradeBadgeStyle(payload.grade);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/55 justify-end sm:justify-center px-4 pb-6 pt-12">
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="w-full max-w-lg self-center rounded-3xl border overflow-hidden max-h-[85%]"
        >
          <View
            style={{ borderBottomColor: theme.border }}
            className="flex-row items-center justify-between px-5 py-4 border-b"
          >
            <Pressable
              onPress={onClose}
              style={{ backgroundColor: theme.surfaceElevated }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <X size={18} color={theme.textPrimary} />
            </Pressable>

            <View className="flex-row items-center gap-2">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                لماذا؟ (الدليل والتأصيل)
              </Text>
              <BookOpen size={18} color={theme.sage} />
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <View
              style={{ backgroundColor: badge.bg }}
              className="self-end flex-row items-center gap-1.5 rounded-full px-3 py-1.5 mb-3"
            >
              <Text style={{ color: badge.color }} className="text-xs font-bold">
                {badge.labelAr}
              </Text>
              {payload.grade === 'sahih' ? (
                <CheckCircle2 size={14} color={badge.color} />
              ) : payload.grade === 'hasan_disputed' ? (
                <Info size={14} color={badge.color} />
              ) : (
                <AlertTriangle size={14} color={badge.color} />
              )}
            </View>

            <Text
              style={{ color: theme.textPrimary }}
              className="text-lg font-bold text-right mb-3"
            >
              {payload.titleAr}
            </Text>

            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              }}
              className="rounded-2xl border p-4 mb-4"
            >
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm text-right leading-7 font-semibold"
              >
                {payload.authenticText}
              </Text>
            </View>

            <Text
              style={{ color: theme.textSecondary }}
              className="text-sm text-right leading-6 mb-4"
            >
              {payload.whyEvidenceAr}
            </Text>

            {payload.disputeNote ? (
              <View
                style={{
                  backgroundColor: theme.goldSoftBg,
                  borderColor: theme.gold,
                }}
                className="rounded-2xl border p-3.5 mb-4"
              >
                <Text
                  style={{ color: theme.gold }}
                  className="text-xs text-right leading-5 font-semibold"
                >
                  {payload.disputeNote}
                </Text>
              </View>
            ) : null}

            <View
              style={{
                backgroundColor: theme.sageSoftBg,
              }}
              className="rounded-2xl p-3.5"
            >
              <Text
                style={{ color: theme.sage }}
                className="text-xs font-bold text-right"
              >
                التخريج والمصدر: {payload.sourceCitation}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                onClose();
                router.push({ pathname: '/verify', params: { q: payload.titleAr } } as never);
              }}
              style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
              className="mt-3 rounded-2xl border py-2.5 px-4 flex-row-reverse items-center justify-center gap-2"
            >
              <ShieldCheck size={15} color={theme.gold} />
              <Text style={{ color: theme.gold }} className="text-xs font-bold">توثيق سريع في «اسأل وتحقق»</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
