import { Info } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import {
  LAA_OMISSION_EXPLANATION,
  OPTIONAL_WAQF_TYPES,
  SAKT_POSITIONS_HAFS,
  SPECIAL_MARKS_GLOSSARY,
  WAQF_GLOSSARY,
} from '@/data/waqfGlossary';
import { getSurahMeta } from '@/lib/quranDb';

interface WaqfTarget {
  page: number;
  surah?: number;
  ayah?: number;
  isolateSurah?: boolean;
}

interface QuranWaqfTabContentProps {
  onSelectTarget: (target: WaqfTarget) => void;
}

export const QuranWaqfTabContent = memo(function QuranWaqfTabContent({
  onSelectTarget,
}: QuranWaqfTabContentProps) {
  const theme = useNafsiTheme();

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View
        style={{ backgroundColor: theme.sageSoftBg }}
        className="rounded-2xl p-3.5 mb-3 flex-row items-center justify-end gap-2"
      >
        <Text
          style={{ color: theme.sage }}
          className="flex-1 text-xs text-right leading-5 font-semibold"
        >
          علامات الوقف اجتهادية وضعها العلماء مراعاةً للمعنى؛ وتقتصر الطبعات
          الحديثة لمصحف المدينة على خمس علامات رئيسية.
        </Text>
        <Info size={16} color={theme.sage} />
      </View>

      <View className="gap-2.5 mb-4">
        {WAQF_GLOSSARY.map((item) => (
          <View
            key={item.id}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            }}
            className="rounded-2xl border p-3.5"
          >
            <View className="flex-row items-center justify-between mb-1.5">
              <View
                style={{ backgroundColor: theme.goldSoftBg }}
                className="rounded-xl px-3 py-1"
              >
                <Text style={{ color: theme.gold }} className="text-sm font-black">
                  {item.symbol}
                </Text>
              </View>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-bold"
              >
                {item.termAr}
              </Text>
            </View>
            <Text
              style={{ color: theme.textSecondary }}
              className="text-xs text-right leading-5 mb-1"
            >
              {item.rulingAr}
            </Text>
            <Text
              style={{ color: theme.sage }}
              className="text-[11px] text-right font-semibold mb-1"
            >
              {item.interactiveTipAr}
            </Text>
            <Text
              style={{ color: theme.textMuted }}
              className="text-[11px] text-right leading-5"
            >
              {item.exampleAr}
            </Text>
          </View>
        ))}
      </View>

      <View
        style={{
          backgroundColor: theme.goldSoftBg,
          borderColor: theme.gold,
        }}
        className="rounded-2xl border p-3.5 mb-4"
      >
        <Text
          style={{ color: theme.gold }}
          className="text-xs font-bold text-right mb-1"
        >
          لماذا غابت علامة «لا» عن طبعات مصحف المدينة الحديثة؟
        </Text>
        <Text
          style={{ color: theme.textSecondary }}
          className="text-[11px] text-right leading-5"
        >
          {LAA_OMISSION_EXPLANATION}
        </Text>
      </View>

      <Text
        style={{ color: theme.textPrimary }}
        className="text-sm font-bold text-right mb-2"
      >
        مواضع السكت الستة في رواية حفص (من طريق الشاطبية)
      </Text>
      <Text
        style={{ color: theme.textMuted }}
        className="text-[11px] text-right leading-5 mb-2.5"
      >
        السكت قطع الصوت زمناً يسيراً أقل من حركتين دون تنفس حال الوصل؛ مع
        التنبيه على أن السين فوق الصاد في (البقرة 245، الأعراف 69، الطور 37)
        تعني النطق سيناً لا سكتاً.
      </Text>

      <View className="gap-2 mb-4">
        {SAKT_POSITIONS_HAFS.map((sk) => (
          <Pressable
            key={sk.id}
            onPress={() => {
              const sMeta = getSurahMeta(sk.surah);
              onSelectTarget({
                page: sMeta.startPage,
                surah: sk.surah,
                ayah: sk.ayah,
                isolateSurah: true,
              });
            }}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            }}
            className="rounded-2xl border p-3"
          >
            <View className="flex-row items-center justify-between mb-1">
              <View
                style={{
                  backgroundColor:
                    sk.status === 'obligatory'
                      ? theme.coralSoftBg
                      : theme.sageSoftBg,
                }}
                className="rounded-lg px-2 py-0.5"
              >
                <Text
                  style={{
                    color: sk.status === 'obligatory' ? theme.coral : theme.sage,
                  }}
                  className="text-[10px] font-bold"
                >
                  {sk.status === 'obligatory'
                    ? 'سكت واجب • اضغط للفتح'
                    : 'سكت جائز • اضغط للفتح'}
                </Text>
              </View>
              <Text style={{ color: theme.gold }} className="text-xs font-bold">
                {sk.locationLabelAr} — {sk.wordAr}
              </Text>
            </View>
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[11px] text-right leading-5"
            >
              {sk.explanationAr}
            </Text>
          </Pressable>
        ))}
      </View>

      <View
        style={{
          backgroundColor: theme.surfaceElevated,
          borderColor: theme.border,
        }}
        className="rounded-2xl border p-3.5 mb-4"
      >
        <Text
          style={{ color: theme.gold }}
          className="text-xs font-bold text-right mb-1"
        >
          {SPECIAL_MARKS_GLOSSARY.sad_seen.termAr}
        </Text>
        <Text
          style={{ color: theme.textSecondary }}
          className="text-[11px] text-right leading-5"
        >
          {SPECIAL_MARKS_GLOSSARY.sad_seen.rulingAr}
        </Text>
      </View>

      <Text
        style={{ color: theme.textPrimary }}
        className="text-sm font-bold text-right mb-2"
      >
        أقسام الوقف الاختياري وأحوال القارئ
      </Text>
      <View className="gap-2 pb-6">
        {OPTIONAL_WAQF_TYPES.map((wt) => (
          <View
            key={wt.id}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            }}
            className="rounded-2xl border p-3"
          >
            <Text
              style={{ color: theme.sage }}
              className="text-xs font-bold text-right mb-1"
            >
              {wt.titleAr}
            </Text>
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[11px] text-right leading-5 mb-1"
            >
              {wt.definitionAr}
            </Text>
            <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
              {wt.exampleAr}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
});
