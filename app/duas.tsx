import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HandHeart,
  Info,
  Share2,
  Sparkles,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EvidenceModal,
  getGradeBadgeStyle,
  type EvidencePayload,
} from '@/components/nafsi/EvidenceModal';
import { useNafsiTheme } from '@/constants/theme';
import {
  ASMA_AL_HUSNA_GUIDE,
  DUA_NEED_CATEGORIES,
  HADITH_WARNING_RADAR,
  PROPHETIC_DUA_OPENING_GUIDE,
  TWELVE_PROPHETS_DUAS,
  VERIFIED_ADHKAR_AND_COMPANIONS,
} from '@/data/duasAndAdhkarData';
import type { DuaNeedCategory } from '@/types/phase4';

type DuasTabId = 'asma' | 'prophets' | 'adhkar' | 'radar';
type AdhkarGroupFilter =
  | 'all'
  | 'morning'
  | 'evening'
  | 'sleep'
  | 'nature'
  | 'companions'
  | 'raqaiq';

export default function DuasEncyclopediaScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<DuasTabId>('asma');
  const [selectedNeed, setSelectedNeed] = useState<DuaNeedCategory | 'all'>(
    'all'
  );
  const [adhkarGroup, setAdhkarGroup] = useState<AdhkarGroupFilter>('all');
  const [evidencePayload, setEvidencePayload] =
    useState<EvidencePayload | null>(null);

  const filteredAsma = useMemo(() => {
    if (selectedNeed === 'all') return ASMA_AL_HUSNA_GUIDE;
    return ASMA_AL_HUSNA_GUIDE.filter((a) => a.category === selectedNeed);
  }, [selectedNeed]);

  const filteredAdhkar = useMemo(() => {
    if (adhkarGroup === 'all') return VERIFIED_ADHKAR_AND_COMPANIONS;
    return VERIFIED_ADHKAR_AND_COMPANIONS.filter(
      (x) => x.group === adhkarGroup
    );
  }, [adhkarGroup]);

  const shareText = async (title: string, body: string) => {
    try {
      await Share.share({ message: `${title}\n\n${body}\n\n— تطبيق نفسي` });
    } catch {
      // تجاهل آمن
    }
  };

  const tabs: { id: DuasTabId; label: string }[] = [
    { id: 'asma', label: 'الأسماء والدعاء' },
    { id: 'prophets', label: 'أدعية الأنبياء (12)' },
    { id: 'adhkar', label: 'الأذكار والصحابة' },
    { id: 'radar', label: 'مرصد التحذير' },
  ];

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      {/* الرأس العلوي */}
      <View
        style={{ borderBottomColor: theme.border }}
        className="flex-row items-center justify-between px-4 py-3 border-b"
      >
        <Pressable
          onPress={() => router.back()}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center"
        >
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>

        <View className="flex-row items-center gap-2">
          <Text
            style={{ color: theme.textPrimary }}
            className="text-base font-black"
          >
            مُرشد الدعاء والأذكار المنقّاة
          </Text>
          <HandHeart size={18} color={theme.gold} />
        </View>
      </View>

      {/* شريط الأقسام */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}
        style={{ maxHeight: 56 }}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={{
                backgroundColor: active ? theme.sage : theme.surface,
                borderColor: active ? theme.sage : theme.border,
              }}
              className="rounded-full border px-3.5 py-1.5 justify-center"
            >
              <Text
                style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                className="text-xs font-bold"
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'asma' ? (
          <>
            {/* دليل افتتاح الدعاء النبوي */}
            <View
              style={{
                backgroundColor: theme.goldSoftBg,
                borderColor: theme.gold,
              }}
              className="rounded-3xl border p-4 mb-4"
            >
              <Text
                style={{ color: theme.gold }}
                className="text-xs font-black text-right mb-2"
              >
                {PROPHETIC_DUA_OPENING_GUIDE.hadithTitleAr}
              </Text>
              {PROPHETIC_DUA_OPENING_GUIDE.stepsAr.map((step, i) => (
                <Text
                  key={i}
                  style={{ color: theme.textPrimary }}
                  className="text-xs text-right leading-5 mb-1"
                >
                  {step}
                </Text>
              ))}
              <Text
                style={{ color: theme.textMuted }}
                className="text-[10px] text-right mt-1.5"
              >
                {PROPHETIC_DUA_OPENING_GUIDE.sourceCitation}
              </Text>
            </View>

            {/* فلتر الحاجات */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingBottom: 12 }}
            >
              <Pressable
                onPress={() => setSelectedNeed('all')}
                style={{
                  backgroundColor:
                    selectedNeed === 'all' ? theme.gold : theme.surface,
                  borderColor: theme.border,
                }}
                className="rounded-full border px-3 py-1.5"
              >
                <Text
                  style={{
                    color:
                      selectedNeed === 'all' ? '#FFFFFF' : theme.textPrimary,
                  }}
                  className="text-[11px] font-bold"
                >
                  الكل
                </Text>
              </Pressable>
              {DUA_NEED_CATEGORIES.map((cat) => {
                const active = selectedNeed === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setSelectedNeed(cat.id)}
                    style={{
                      backgroundColor: active ? theme.gold : theme.surface,
                      borderColor: theme.border,
                    }}
                    className="rounded-full border px-3 py-1.5"
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : theme.textPrimary,
                      }}
                      className="text-[11px] font-bold"
                    >
                      {cat.titleAr}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View className="gap-3">
              {filteredAsma.map((item) => {
                const isCaution = item.verificationStatus !== 'authentic_agreed';
                return (
                  <View
                    key={item.id}
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: isCaution ? theme.gold : theme.border,
                    }}
                    className="rounded-3xl border p-4"
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <View
                        style={{
                          backgroundColor: isCaution
                            ? theme.goldSoftBg
                            : theme.sageSoftBg,
                        }}
                        className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                      >
                        <Text
                          style={{
                            color: isCaution ? theme.gold : theme.sage,
                          }}
                          className="text-[10px] font-bold"
                        >
                          {isCaution ? 'تنبيه تحقيقي' : 'ثابت متفق عليه'}
                        </Text>
                        {isCaution ? (
                          <Info size={12} color={theme.gold} />
                        ) : (
                          <CheckCircle2 size={12} color={theme.sage} />
                        )}
                      </View>
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-sm font-black text-right flex-1 ml-2"
                      >
                        {item.nameAr}
                      </Text>
                    </View>

                    <Text
                      style={{ color: theme.textSecondary }}
                      className="text-xs text-right leading-5 mb-2.5"
                    >
                      {item.verificationNoteAr}
                    </Text>

                    <View
                      style={{ backgroundColor: theme.surfaceElevated }}
                      className="rounded-2xl p-3 flex-row items-center justify-between gap-2"
                    >
                      <Pressable
                        onPress={() => {
                          void shareText(item.nameAr, item.suggestedDuaAr);
                        }}
                        className="p-1.5"
                      >
                        <Share2 size={15} color={theme.sage} />
                      </Pressable>
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="flex-1 text-xs font-semibold text-right leading-5"
                      >
                        {item.suggestedDuaAr}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {activeTab === 'prophets' ? (
          <View className="gap-3">
            {TWELVE_PROPHETS_DUAS.map((item) => (
              <View
                key={item.id}
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                }}
                className="rounded-3xl border p-4"
              >
                <View className="flex-row items-center justify-between mb-2">
                  <View
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="rounded-full px-2.5 py-1"
                  >
                    <Text
                      style={{ color: theme.sage }}
                      className="text-[10px] font-bold"
                    >
                      {item.emotionalContextAr}
                    </Text>
                  </View>
                  <Text
                    style={{ color: theme.gold }}
                    className="text-sm font-black"
                  >
                    {item.prophetNameAr}
                  </Text>
                </View>

                <Text
                  style={{
                    color: theme.textPrimary,
                    fontFamily: 'UthmanicHafs',
                    fontSize: 20,
                    lineHeight: 34,
                  }}
                  className="text-right mb-2"
                >
                  {item.quranTextAr}
                </Text>

                <Text
                  style={{ color: theme.textMuted }}
                  className="text-[11px] text-right mb-2"
                >
                  [{item.surahRefAr}]
                </Text>

                <View
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="rounded-2xl p-2.5 flex-row items-center justify-end gap-1.5"
                >
                  <Text
                    style={{ color: theme.textSecondary }}
                    className="flex-1 text-[11px] text-right leading-5"
                  >
                    المشهد القلبي: {item.sceneIdeaAr}
                  </Text>
                  <Sparkles size={13} color={theme.gold} />
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {activeTab === 'adhkar' ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingBottom: 12 }}
            >
              {[
                { id: 'all', label: 'الكل' },
                { id: 'morning', label: 'الصباح' },
                { id: 'evening', label: 'المساء' },
                { id: 'sleep', label: 'النوم' },
                { id: 'nature', label: 'الطبيعة واليوم' },
                { id: 'companions', label: 'على خطى الصحابة' },
                { id: 'raqaiq', label: 'مناجاة الرقائق' },
              ].map((g) => {
                const active = adhkarGroup === g.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => setAdhkarGroup(g.id as AdhkarGroupFilter)}
                    style={{
                      backgroundColor: active ? theme.sage : theme.surface,
                      borderColor: theme.border,
                    }}
                    className="rounded-full border px-3 py-1.5"
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : theme.textPrimary,
                      }}
                      className="text-[11px] font-bold"
                    >
                      {g.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View className="gap-3">
              {filteredAdhkar.map((item) => {
                const badge = getGradeBadgeStyle(item.grade);
                return (
                  <View
                    key={item.id}
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    }}
                    className="rounded-3xl border p-4"
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <View
                        style={{ backgroundColor: badge.bg }}
                        className="rounded-full px-2.5 py-0.5"
                      >
                        <Text
                          style={{ color: badge.color }}
                          className="text-[10px] font-bold"
                        >
                          {badge.labelAr}
                        </Text>
                      </View>
                      <Text
                        style={{ color: theme.gold }}
                        className="text-xs font-bold"
                      >
                        التكرار: {item.repeatCount}
                      </Text>
                    </View>

                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-sm font-bold text-right mb-2"
                    >
                      {item.titleAr}
                    </Text>

                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-sm text-right leading-7 mb-3"
                    >
                      {item.textAr}
                    </Text>

                    <Pressable
                      onPress={() =>
                        setEvidencePayload({
                          titleAr: item.titleAr,
                          authenticText: item.textAr,
                          whyEvidenceAr: item.benefitAr,
                          sourceCitation: item.sourceCitation,
                          grade: item.grade,
                          disputeNote: item.disputeNote,
                        })
                      }
                      style={{ backgroundColor: theme.surfaceElevated }}
                      className="self-start flex-row items-center gap-1.5 rounded-xl px-3 py-1.5"
                    >
                      <BookOpen size={13} color={theme.sage} />
                      <Text
                        style={{ color: theme.sage }}
                        className="text-[11px] font-bold"
                      >
                        التخريج والمصدر
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {activeTab === 'radar' ? (
          <View className="gap-3">
            <View
              style={{
                backgroundColor: theme.coralSoftBg,
                borderColor: theme.coral,
              }}
              className="rounded-3xl border p-4 mb-1"
            >
              <View className="flex-row items-center justify-end gap-2 mb-1">
                <Text
                  style={{ color: theme.coral }}
                  className="text-sm font-black"
                >
                  مرصد التنقية (الدرجة الثالثة: الضعيف والموضوع)
                </Text>
                <AlertTriangle size={18} color={theme.coral} />
              </View>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs text-right leading-5"
              >
                يستبعد تطبيق «نفسي» الأذكار والأدعية الضعيفة أو الموضوعة من
                أوراده الأساسية، ويعرضها هنا للتوعية مع بديلها النبوي الصحيح.
              </Text>
            </View>

            {HADITH_WARNING_RADAR.map((alert) => (
              <View
                key={alert.id}
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                }}
                className="rounded-3xl border p-4"
              >
                <View
                  style={{ backgroundColor: theme.coralSoftBg }}
                  className="self-end rounded-full px-3 py-1 mb-2"
                >
                  <Text
                    style={{ color: theme.coral }}
                    className="text-[10px] font-bold"
                  >
                    {alert.rulingLabelAr}
                  </Text>
                </View>

                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-bold text-right mb-1.5"
                >
                  {alert.widespreadTextAr}
                </Text>

                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-xs text-right leading-5 mb-3"
                >
                  سبب الاستبعاد: {alert.scholarlyReasonAr}
                </Text>

                <View
                  style={{
                    backgroundColor: theme.sageSoftBg,
                    borderColor: theme.sage,
                  }}
                  className="rounded-2xl border p-3"
                >
                  <Text
                    style={{ color: theme.sage }}
                    className="text-xs font-bold text-right mb-1"
                  >
                    البديل الصحيح المعتمد ({alert.alternativeSourceAr}):
                  </Text>
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs text-right leading-5 font-semibold"
                  >
                    {alert.authenticAlternativeAr}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <EvidenceModal
        visible={Boolean(evidencePayload)}
        payload={evidencePayload}
        onClose={() => setEvidencePayload(null)}
      />
    </SafeAreaView>
  );
}
