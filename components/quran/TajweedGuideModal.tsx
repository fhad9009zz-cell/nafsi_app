import {
  CheckCircle2,
  Eye,
  Info,
  Palette,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import {
  getTajweedRuleColor,
  TAJWEED_PALETTES_INFO,
  TAJWEED_RULES_META,
} from '@/data/tajweedGlossary';
import { getQuranThemeMeta } from '@/data/waqfGlossary';
import {
  verifyQuranDatabaseIntegrity,
  type QuranIntegrityReport,
} from '@/lib/quranDb';
import { useQuranStore } from '@/store/useQuranStore';
import type { QuranThemeCategory, TajweedRuleKey } from '@/types/quran';

interface TajweedGuideModalProps {
  visible: boolean;
  onClose: () => void;
}

const FEATURED_RULES: TajweedRuleKey[] = [
  'ghunnah',
  'idghaam_ghunnah',
  'idghaam_no_ghunnah',
  'ikhfa',
  'iqlab',
  'qalqalah',
  'madd_6',
  'madd_muttasil',
  'madd_munfasil',
  'madd_246',
  'madd_2',
  'hamzat_wasl',
  'lam_shamsiyyah',
  'silent',
];

const THEME_CATEGORIES: QuranThemeCategory[] = [
  'aqeedah',
  'ahkam',
  'stories',
  'akhlaq',
  'cosmic',
  'dua',
];

export function TajweedGuideModal({
  visible,
  onClose,
}: TajweedGuideModalProps) {
  const theme = useNafsiTheme();
  const tajweedEnabled = useQuranStore((s) => s.tajweedEnabled);
  const tajweedPalette = useQuranStore((s) => s.tajweedPalette);
  const tajweedUnderlines = useQuranStore((s) => s.tajweedUnderlines);
  const thematicColoringEnabled = useQuranStore(
    (s) => s.thematicColoringEnabled
  );
  const contemplativeColoringEnabled = useQuranStore(
    (s) => s.contemplativeColoringEnabled
  );

  const toggleTajweed = useQuranStore((s) => s.toggleTajweed);
  const setTajweedPalette = useQuranStore((s) => s.setTajweedPalette);
  const toggleTajweedUnderlines = useQuranStore(
    (s) => s.toggleTajweedUnderlines
  );
  const toggleThematicColoring = useQuranStore((s) => s.toggleThematicColoring);
  const toggleContemplativeColoring = useQuranStore(
    (s) => s.toggleContemplativeColoring
  );

  const [integrity, setIntegrity] = useState<QuranIntegrityReport | null>(null);

  useEffect(() => {
    if (!visible) return;
    void verifyQuranDatabaseIntegrity().then(setIntegrity);
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/55 justify-end pt-10">
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
          }}
          className="flex-1 rounded-t-3xl border-t overflow-hidden"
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
                ألوان التجويد والتدبر وموثوقية المصحف
              </Text>
              <Palette size={18} color={theme.gold} />
            </View>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: tajweedEnabled ? theme.sage : theme.border,
              }}
              className="rounded-2xl border p-4"
            >
              <View className="flex-row items-center justify-between mb-2">
                <Switch
                  value={tajweedEnabled}
                  onValueChange={toggleTajweed}
                  trackColor={{ false: theme.border, true: theme.sage }}
                />
                <View className="flex-row items-center gap-2">
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-sm font-bold"
                  >
                    تلوين أحكام التجويد (Skia HarfBuzz)
                  </Text>
                  <Sparkles size={16} color={theme.sage} />
                </View>
              </View>

              <View
                style={{ backgroundColor: theme.goldSoftBg }}
                className="rounded-xl p-2.5 flex-row items-start justify-end gap-2"
              >
                <Text
                  style={{ color: theme.textSecondary }}
                  className="flex-1 text-[11px] text-right leading-5"
                >
                  ضابط تربوي: يفيد التلوين المبتدئين لتطبيق الأحكام فوراً، بينما
                  يُستحسن إيقافه لطلاب التحفيظ كي يتدرب الذهن على استنباط الحكم من
                  الحرف نفسه.
                </Text>
                <Info size={14} color={theme.gold} />
              </View>

              <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-black/10">
                <Switch
                  value={tajweedUnderlines}
                  onValueChange={toggleTajweedUnderlines}
                  trackColor={{ false: theme.border, true: theme.gold }}
                />
                <View className="flex-1 items-end mr-3">
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs font-bold"
                  >
                    خطوط التسطير المساعدة (مموّج / منقّط / مزدوج)
                  </Text>
                  <Text style={{ color: theme.textMuted }} className="text-[10px]">
                    تيسّر تمييز الأحكام لضعاف تمييز الألوان.
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              }}
              className="rounded-2xl border p-4"
            >
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-bold text-right mb-2.5"
              >
                اختر لوحة ألوان التجويد (لعدم وجود معيار موحّد عالمياً)
              </Text>
              <View className="gap-2">
                {TAJWEED_PALETTES_INFO.map((pal) => {
                  const active = tajweedPalette === pal.id;
                  return (
                    <Pressable
                      key={pal.id}
                      onPress={() => setTajweedPalette(pal.id)}
                      style={{
                        backgroundColor: active
                          ? theme.sageSoftBg
                          : theme.surface,
                        borderColor: active ? theme.sage : theme.border,
                      }}
                      className="rounded-xl border p-3"
                    >
                      <View className="flex-row items-center justify-between mb-1">
                        <View className="flex-row items-center gap-1.5">
                          {(
                            [
                              'ghunnah',
                              'ikhfa',
                              'qalqalah',
                              'madd_muttasil',
                              'iqlab',
                            ] as TajweedRuleKey[]
                          ).map((r) => (
                            <View
                              key={r}
                              style={{
                                backgroundColor: getTajweedRuleColor(
                                  r,
                                  pal.id,
                                  theme.isDark
                                ),
                              }}
                              className="w-3 h-3 rounded-full"
                            />
                          ))}
                        </View>
                        <View className="flex-row items-center gap-1.5">
                          <Text
                            style={{
                              color: active ? theme.sage : theme.textPrimary,
                            }}
                            className="text-xs font-bold"
                          >
                            {pal.labelAr}
                          </Text>
                          {active ? (
                            <CheckCircle2 size={14} color={theme.sage} />
                          ) : null}
                        </View>
                      </View>
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[10px] text-right"
                      >
                        {pal.descAr}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              }}
              className="rounded-2xl border p-4"
            >
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-bold text-right mb-2.5"
              >
                دليل الألوان النشطة (اضغط أي كلمة ملونة في المصحف لشرح حكمها)
              </Text>
              <View className="gap-2">
                {FEATURED_RULES.map((ruleKey) => {
                  const meta = TAJWEED_RULES_META[ruleKey];
                  const col = getTajweedRuleColor(
                    ruleKey,
                    tajweedPalette,
                    theme.isDark
                  );
                  return (
                    <View
                      key={ruleKey}
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      }}
                      className="rounded-xl border p-2.5 flex-row items-center justify-between gap-2"
                    >
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[10px] font-bold"
                      >
                        {meta.countsAr}
                      </Text>
                      <View className="flex-1 items-end">
                        <View className="flex-row items-center gap-1.5">
                          <Text
                            style={{ color: theme.textPrimary }}
                            className="text-xs font-bold"
                          >
                            {meta.titleAr}
                          </Text>
                          <View
                            style={{ backgroundColor: col }}
                            className="w-3.5 h-3.5 rounded-full"
                          />
                        </View>
                        <Text
                          style={{ color: theme.textSecondary }}
                          className="text-[10px] text-right mt-0.5"
                        >
                          {meta.reasonAr} {meta.exampleAr}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: thematicColoringEnabled
                  ? theme.gold
                  : theme.border,
              }}
              className="rounded-2xl border p-4"
            >
              <View className="flex-row items-center justify-between mb-2">
                <Switch
                  value={thematicColoringEnabled}
                  onValueChange={toggleThematicColoring}
                  trackColor={{ false: theme.border, true: theme.gold }}
                />
                <View className="flex-row items-center gap-1.5">
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs font-bold"
                  >
                    وضع التلوين الموضوعي (6 محاور للتدبر)
                  </Text>
                  <Eye size={15} color={theme.gold} />
                </View>
              </View>

              <Text
                style={{ color: theme.textMuted }}
                className="text-[10px] text-right leading-4 mb-2.5"
              >
                يُميّز الموضوع بشارة هادئة وإطار هامشي دون المساس بصفاء الخط
                العثماني أو تداخله مع ألوان التجويد.
              </Text>

              <View className="flex-row-reverse flex-wrap gap-1.5 mb-3">
                {THEME_CATEGORIES.map((cat) => {
                  const meta = getQuranThemeMeta(cat, theme.isDark);
                  if (!meta) return null;
                  return (
                    <View
                      key={cat}
                      style={{
                        backgroundColor: meta.bgSoft,
                        borderColor: meta.color,
                      }}
                      className="rounded-lg border px-2 py-1"
                    >
                      <Text
                        style={{ color: meta.color }}
                        className="text-[10px] font-bold"
                      >
                        {meta.labelAr}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View className="flex-row items-center justify-between pt-2.5 border-t border-black/10">
                <Switch
                  value={contemplativeColoringEnabled}
                  onValueChange={toggleContemplativeColoring}
                  trackColor={{ false: theme.border, true: theme.sage }}
                />
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-[11px] font-bold"
                >
                  التلوين الشعوري الهامشي (رحمة / خشية / تفكر / دعاء)
                </Text>
              </View>
            </View>

            {integrity ? (
              <View
                style={{
                  backgroundColor: theme.sageSoftBg,
                  borderColor: theme.sage,
                }}
                className="rounded-2xl border p-3.5"
              >
                <View className="flex-row items-center justify-end gap-1.5 mb-1">
                  <Text
                    style={{ color: theme.sage }}
                    className="text-xs font-bold"
                  >
                    التحقق الرقمي من سلامة النص القرآني
                  </Text>
                  <ShieldCheck size={15} color={theme.sage} />
                </View>
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-[11px] text-right leading-5"
                >
                  الإصدار: {integrity.edition} • {integrity.surahCount} سورة •{' '}
                  {integrity.ayahCount} آية • {integrity.pageCount} صفحة • بصمة
                  السلامة: #{integrity.fingerprint} (
                  {integrity.verified ? 'سليم ومتطابق' : 'قيد المراجعة'})
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
