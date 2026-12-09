import { useRouter } from 'expo-router';
import {
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ShieldQuranCard } from '@/components/discovery/ShieldQuranCard';
import { useNafsiTheme } from '@/constants/theme';
import {
  DISCOVERY_BIDAH_WARNINGS,
  DISCOVERY_GENTLE_PATHS,
  DISCOVERY_MODESTY_FIQH_RULES,
  DISCOVERY_MODESTY_QURAN_ANCHORS,
  DISCOVERY_MODESTY_SUNNAH,
  DISCOVERY_SIHR_FOUNDATIONS,
  DISCOVERY_SIHR_PROTOCOL,
  DISCOVERY_SOURCE_MATRIX,
} from '@/data/discoveryShieldData';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';

const HIJAB_QURAN_IDS = new Set(['mod_q_noor_31','mod_q_ahzab_53','mod_q_ahzab_59','mod_q_ahzab_33','mod_q_noor_60','mod_q_taha_118']);
const HIJAB_SUNNAH_IDS = new Set(['sun_muhajirat','sun_umm_atiyyah']);
const HIJAB_FIQH_IDS = new Set(['fiqh_strangers','fiqh_niqab','fiqh_ihram','fiqh_mahrams','fiqh_adornment']);

interface SectionNavProps {
  onOpenInMushaf: (surah: number, ayah: number, page: number, label: string) => void;
  controlledTab?: 'quran' | 'sunnah' | 'fiqh' | 'sources';
}

export function ShieldAxisSection({ onOpenInMushaf, controlledTab }: SectionNavProps) {
  const theme = useNafsiTheme();
  const [subTab, setSubTab] = useState<'quran' | 'sunnah' | 'fiqh' | 'sources'>('quran');
  const activeTab = controlledTab ?? subTab;

  const tabs: { id: typeof subTab; label: string }[] = [
    { id: 'quran', label: 'الآيات والتفاسير الـ 5' },
    { id: 'sunnah', label: 'السنة والسلف' },
    { id: 'fiqh', label: 'الضوابط الفقهية' },
    { id: 'sources', label: 'المصادر السعودية' },
  ];

  return (
    <View className="gap-3">
      {!controlledTab ? (<View className="flex-row flex-wrap gap-2">
        {tabs.map((t) => {
          const active = subTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setSubTab(t.id)}
              style={{
                backgroundColor: active ? theme.sage : theme.surface,
                borderColor: active ? theme.sage : theme.border,
                minHeight: 38,
              }}
              className="rounded-xl border px-3 py-2 items-center justify-center"
            >
              <Text
                style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                className="text-[11px] font-bold leading-4"
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>) : null}

      {activeTab === 'quran' ? (
        <View className="gap-3">
          {DISCOVERY_MODESTY_QURAN_ANCHORS.filter((a) => HIJAB_QURAN_IDS.has(a.id)).map((anchor) => (
            <ShieldQuranCard
              key={anchor.id}
              anchor={anchor}
              onOpenInMushaf={onOpenInMushaf}
            />
          ))}
        </View>
      ) : null}

      {activeTab === 'sunnah' ? (
        <View className="gap-3">
          {DISCOVERY_MODESTY_SUNNAH.filter((x) => HIJAB_SUNNAH_IDS.has(x.id)).map((item) => (
            <View
              key={item.id}
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="rounded-3xl border p-4 gap-2"
            >
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-sm font-black text-right flex-1"
                >
                  {item.titleAr}
                </Text>
                <View
                  style={{ backgroundColor: theme.sageSoftBg }}
                  className="rounded-xl px-2.5 py-1 shrink-0 justify-center"
                >
                  <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                    صحيح ثابت
                  </Text>
                </View>
              </View>
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">
                {item.contextAr}
              </Text>
              <View
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-2xl p-3"
              >
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs text-right leading-6 font-medium"
                >
                  {item.textAr}
                </Text>
              </View>
              {item.lessonsAr.map((lesson, idx) => (
                <View key={idx} className="flex-row items-start gap-2">
                  <View className="pt-0.5">
                    <CheckCircle2 size={14} color={theme.sage} />
                  </View>
                  <Text
                    style={{ color: theme.textSecondary }}
                    className="flex-1 text-xs text-right leading-5"
                  >
                    {lesson}
                  </Text>
                </View>
              ))}
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                {item.sourceRefAr}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {activeTab === 'fiqh' ? (
        <View className="gap-3">
          {DISCOVERY_MODESTY_FIQH_RULES.filter((r) => HIJAB_FIQH_IDS.has(r.id)).map((rule) => (
            <View
              key={rule.id}
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="rounded-3xl border p-4 gap-2"
            >
              <Text style={{ color: theme.gold }} className="text-sm font-black text-right">
                {rule.domainAr}
              </Text>
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-bold text-right leading-5"
              >
                {rule.verdictAr}
              </Text>
              <View
                style={{ backgroundColor: theme.surfaceElevated }}
                className="rounded-2xl p-3"
              >
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-xs text-right leading-5"
                >
                  {rule.detailsAr}
                </Text>
              </View>
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                المرجع: {rule.refAr}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {activeTab === 'sources' ? (
        <View className="gap-3">
          {DISCOVERY_SOURCE_MATRIX.map((src) => {
            const isExcluded = src.tier === 'excluded_non_salafi';
            return (
              <View
                key={src.id}
                style={{
                  backgroundColor: theme.surface,
                  borderColor: isExcluded ? theme.coral : theme.sage,
                }}
                className="rounded-3xl border p-4 gap-1.5"
              >
                <Text
                  style={{ color: isExcluded ? theme.coral : theme.sage }}
                  className="text-xs font-black text-right"
                >
                  {src.tierTitleAr}
                </Text>
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs text-right leading-5 font-semibold"
                >
                  {src.sourcesAr}
                </Text>
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-[11px] text-right leading-5"
                >
                  {src.policyAr}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export function GentleDialogueSection() {
  const theme = useNafsiTheme();
  return (
    <View className="gap-3">
      <View
        style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
        className="rounded-3xl border p-4 gap-1.5"
      >
        <View className="flex-row items-center gap-1.5">
          <HeartHandshake size={16} color={theme.sage} />
          <Text style={{ color: theme.sage }} className="text-xs font-black text-right flex-1">
            نافذة «حوار هادئ» للشباب والفتيات
          </Text>
        </View>
        <Text
          style={{ color: theme.textPrimary }}
          className="text-xs text-right leading-5"
        >
          أربعة مسارات تربوية لطيفة تعالج التحديات اليومية بالعدل والفطرة وبشرى العوض الرباني دون تقريع أو يأس.
        </Text>
      </View>

      {DISCOVERY_GENTLE_PATHS.map((p) => (
        <View
          key={p.id}
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          className="rounded-3xl border p-4 gap-2"
        >
          <View className="flex-row items-center justify-between gap-2">
            <Text
              style={{ color: theme.textPrimary }}
              className="text-sm font-black text-right flex-1"
            >
              {p.stepNumber}. {p.titleAr}
            </Text>
            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="rounded-xl px-2.5 py-1 shrink-0 justify-center"
            >
              <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                {p.badgeAr}
              </Text>
            </View>
          </View>
          <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">
            التساؤل: {p.painPointAr}
          </Text>
          <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">
            {p.gentleTruthAr}
          </Text>
          <View
            style={{ backgroundColor: theme.surfaceElevated }}
            className="rounded-2xl p-3"
          >
            <Text style={{ color: theme.gold }} className="text-xs font-bold text-right leading-5">
              {p.evidenceTextAr}
            </Text>
          </View>
          <View
            style={{ backgroundColor: theme.sageSoftBg }}
            className="rounded-2xl p-3"
          >
            <Text style={{ color: theme.sage }} className="text-xs font-bold text-right leading-5">
              الخطوة العملية: {p.practicalStepAr}
            </Text>
          </View>
          <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
            {p.sourceRefAr}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function SihrFoundationsAndBidahSection() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [view, setView] = useState<'aqeedah' | 'protocol' | 'bidah'>('bidah');

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        {[
          { id: 'bidah' as const, label: 'البدع الـ 7 المحرمة' },
          { id: 'aqeedah' as const, label: 'حقيقة السحر والشرع' },
          { id: 'protocol' as const, label: 'بروتوكول الإبطال والتحصين' },
        ].map((t) => {
          const active = view === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setView(t.id)}
              style={{
                backgroundColor: active ? theme.coral : theme.surface,
                borderColor: active ? theme.coral : theme.border,
                minHeight: 38,
              }}
              className="rounded-xl border px-3 py-2 items-center justify-center"
            >
              <Text
                style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                className="text-[11px] font-bold leading-4"
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {view === 'bidah' ? (
        <View className="gap-3">
          {DISCOVERY_BIDAH_WARNINGS.map((b) => (
            <View
              key={b.id}
              style={{ backgroundColor: theme.surface, borderColor: theme.coral }}
              className="rounded-3xl border p-4 gap-1.5"
            >
              <Text style={{ color: theme.coral }} className="text-xs font-black text-right">
                {b.titleAr}
              </Text>
              <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">
                {b.verdictAr}
              </Text>
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                {b.scholarRefAr}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {view === 'aqeedah' ? (
        <View className="gap-3">
          {DISCOVERY_SIHR_FOUNDATIONS.map((f) => (
            <View
              key={f.id}
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="rounded-3xl border p-4 gap-2"
            >
              <Text style={{ color: theme.gold }} className="text-sm font-black text-right">
                {f.titleAr}
              </Text>
              <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">
                {f.summaryAr}
              </Text>
              <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3">
                <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">
                  {f.evidenceAr}
                </Text>
              </View>
              <Text style={{ color: theme.sage }} className="text-xs font-bold text-right leading-5">
                {f.scholarNoteAr}
              </Text>
              <View className="flex-row items-center justify-between gap-2">
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right flex-1">
                  {f.sourceRefAr}
                </Text>
                {f.quranRef ? (
                  <Pressable
                    onPress={() => {
                      const params = prepareQuranJumpAndReturn(
                        f.quranRef!,
                        f.titleAr,
                        '/ruqyah'
                      );
                      router.push({ pathname: '/quran', params });
                    }}
                    style={{ backgroundColor: theme.sageSoftBg, minHeight: 38 }}
                    className="rounded-xl px-3 py-1.5 flex-row items-center justify-center gap-1.5 shrink-0"
                  >
                    <BookOpen size={12} color={theme.sage} />
                    <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                      في المصحف
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {view === 'protocol' ? (
        <View className="gap-3">
          {DISCOVERY_SIHR_PROTOCOL.map((p) => (
            <View
              key={p.id}
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="rounded-3xl border p-4 gap-2"
            >
              <View className="flex-row items-center justify-between gap-2">
                <Text style={{ color: theme.sage }} className="text-xs font-black text-right flex-1">
                  {p.titleAr}
                </Text>
                <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1 shrink-0 justify-center">
                  <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                    {p.badgeAr}
                  </Text>
                </View>
              </View>
              {p.stepsAr.map((st, idx) => (
                <Text key={idx} style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">
                  • {st}
                </Text>
              ))}
              <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                {p.sourceRefAr}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Pressable
        onPress={() => router.push({ pathname: '/duas', params: { tab: 'radar' } })}
        style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold, minHeight: 46 }}
        className="rounded-2xl border px-3.5 py-3 flex-row items-center justify-center gap-2"
      >
        <ShieldCheck size={16} color={theme.gold} />
        <Text style={{ color: theme.gold }} className="text-xs font-black text-center shrink">
          فتح مرصد التحذير الحديثي الكامل (الصحيح والضعيف والموضوع)
        </Text>
        <Sparkles size={14} color={theme.gold} />
      </Pressable>
    </View>
  );
}
