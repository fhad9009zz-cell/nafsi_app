import { useRouter } from 'expo-router';
import { BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, RotateCcw, Share2, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Share, Text, TextInput, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { ASMA_LIFE_NEED_LABELS, getAsmaById, getRecommendedAsmaForNeed } from '@/data/asmaAllah';
import {
  PROPHETIC_THANA_FORMULAS,
  SALAWAT_IBRAHIMIYYA,
  getDuasForNeedKey,
} from '@/data/duasEncyclopedia';
import { DUA_ETIQUETTE_GUIDE } from '@/data/warningObserver';
import { getAyahPageNumber } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';
import { useEncyclopediaStore, type DuaBuilderStep } from '@/store/useEncyclopediaStore';
import type { AsmaLifeNeedKey } from '@/types/adhkar';

const STEP_TITLES: readonly { step: DuaBuilderStep; shortAr: string; fullAr: string }[] = [
  { step: 0, shortAr: 'التهيئة', fullAr: 'التمهيد: الوضوء والقبلة ورفع اليدين' },
  { step: 1, shortAr: 'الثناء', fullAr: 'الخطوة 1: الثناء المطلق وتمجيد الله' },
  { step: 2, shortAr: 'الصلاة ﷺ', fullAr: 'الخطوة 2: الصلاة الإبراهيمية على النبي ﷺ' },
  { step: 3, shortAr: 'التوبة والاسم', fullAr: 'الخطوة 3: التوبة والافتقار والتوسل بالاسم المناسب' },
  { step: 4, shortAr: 'الدعاء والإلحاح', fullAr: 'الخطوة 4: الدعاء الجامع وحاجتك وإلحاح الثلاث' },
  { step: 5, shortAr: 'الختم والتأمين', fullAr: 'الخطوة 5: البطاقة المجمعة والختم بآمين' },
];

const NEED_KEYS: readonly AsmaLifeNeedKey[] = [
  'distress',
  'provision',
  'marriage_family',
  'guidance',
  'concealment',
  'healing',
  'repentance',
  'parents_kin',
  'knowledge_work',
  'victory_justice',
  'travel_safety',
  'gratitude',
];

export function PropheticDuaBuilder() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const [thanaFilter, setThanaFilter] = useState<'all' | 'quran' | 'sunnah'>('all');
  const builder = useEncyclopediaStore((s) => s.builder);
  const setStep = useEncyclopediaStore((s) => s.setBuilderStep);
  const togglePrep = useEncyclopediaStore((s) => s.toggleBuilderPrep);
  const setThana = useEncyclopediaStore((s) => s.setBuilderThana);
  const setNeed = useEncyclopediaStore((s) => s.setBuilderNeed);
  const toggleAsma = useEncyclopediaStore((s) => s.toggleBuilderAsmaId);
  const setConfession = useEncyclopediaStore((s) => s.setBuilderConfession);
  const setDuaId = useEncyclopediaStore((s) => s.setBuilderDuaId);
  const setPetition = useEncyclopediaStore((s) => s.setPersonalPetition);
  const advanceRep = useEncyclopediaStore((s) => s.advanceBuilderRepetition);
  const resetDraft = useEncyclopediaStore((s) => s.resetBuilderDraft);

  const filteredThana = useMemo(() => {
    if (thanaFilter === 'quran') {
      return PROPHETIC_THANA_FORMULAS.filter((t) => t.attributionStatus === 'QURAN');
    }
    if (thanaFilter === 'sunnah') {
      return PROPHETIC_THANA_FORMULAS.filter((t) => t.attributionStatus !== 'QURAN');
    }
    return PROPHETIC_THANA_FORMULAS;
  }, [thanaFilter]);

  const activeThana = useMemo(
    () => PROPHETIC_THANA_FORMULAS.find((t) => t.id === builder.thanaId) ?? PROPHETIC_THANA_FORMULAS[0],
    [builder.thanaId]
  );

  const recommendedAsma = useMemo(
    () => getRecommendedAsmaForNeed(builder.needKey),
    [builder.needKey]
  );

  const candidateDuas = useMemo(
    () => getDuasForNeedKey(builder.needKey).slice(0, 6),
    [builder.needKey]
  );

  const activeDua = useMemo(
    () => candidateDuas.find((d) => d.id === builder.selectedDuaId) ?? candidateDuas[0],
    [candidateDuas, builder.selectedDuaId]
  );

  const selectedAsmaEntries = useMemo(
    () => builder.selectedAsmaIds.map((id) => getAsmaById(id)).filter((x) => Boolean(x)),
    [builder.selectedAsmaIds]
  );

  const composedPrayerText = useMemo(() => {
    const confessionText =
      builder.confessionMode === 'dhul_nun'
        ? 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ'
        : 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ';
    const asmaLine =
      selectedAsmaEntries.length > 0
        ? `أسألك باسمك ${selectedAsmaEntries.map((a) => a!.nameDiacritized).join(' و')}:`
        : '';
    const lines = [
      activeThana.textDiacritized,
      SALAWAT_IBRAHIMIYYA.textDiacritized,
      confessionText,
      asmaLine,
      activeDua ? activeDua.textDiacritized : '',
      builder.personalPetition.trim(),
      'وَصَلِّ اللَّهُمَّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ، آمِين.',
    ].filter((l) => l.length > 0);
    return lines.join('\n\n');
  }, [activeThana, builder.confessionMode, builder.personalPetition, activeDua, selectedAsmaEntries]);

  const currentMeta = STEP_TITLES[builder.step];
  const postureNotes = useMemo(
    () => DUA_ETIQUETTE_GUIDE.filter((x) => x.section === 'HAND_POSTURE' || x.section === 'FACE_WIPING'),
    []
  );

  const handleShareComposed = async () => {
    try {
      await Share.share({ message: `${composedPrayerText}\n\n— مُنشئ الدعاء النبوي (تطبيق صحبة القرآن)` });
    } catch {
      // تجاهل آمن
    }
  };

  return (
    <View className="gap-3 pb-6">
      <View
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        className="rounded-3xl border p-4"
      >
        <View className="flex-row items-center justify-between mb-2">
          <Pressable
            onPress={resetDraft}
            style={{ backgroundColor: theme.surfaceElevated }}
            className="flex-row items-center gap-1 rounded-xl px-2.5 py-1"
          >
            <RotateCcw size={12} color={theme.textMuted} />
            <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">
              بدء جديد
            </Text>
          </Pressable>
          <View className="flex-row items-center gap-1.5">
            <Text style={{ color: theme.gold }} className="text-xs font-bold">
              مُنشئ الدعاء النبوي التفاعلي
            </Text>
            <Sparkles size={15} color={theme.gold} />
          </View>
        </View>

        <View className="flex-row-reverse flex-wrap gap-1.5 mt-1">
          {STEP_TITLES.map((item) => {
            const active = builder.step === item.step;
            const passed = builder.step > item.step;
            return (
              <Pressable
                key={item.step}
                onPress={() => setStep(item.step)}
                style={{
                  backgroundColor: active
                    ? theme.sage
                    : passed
                      ? theme.sageSoftBg
                      : theme.surfaceElevated,
                  borderColor: active || passed ? theme.sage : theme.border,
                }}
                className="rounded-xl border px-2.5 py-1.5"
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : passed ? theme.sage : theme.textMuted,
                  }}
                  className="text-[10px] font-bold"
                >
                  {item.step + 1}. {item.shortAr}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right mt-3">
          {currentMeta.fullAr}
        </Text>
      </View>

      {builder.step === 0 ? (
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5">
          {[
            { key: 'prepWudu' as const, label: 'الطهارة والوضوء إن تيسّر (الدعاء جائز على كل حال، والوضوء أكمل أدباً)' },
            { key: 'prepQiblah' as const, label: 'استقبال القبلة واستحضار القلب واليقين بالإجابة' },
            { key: 'prepHandsRaised' as const, label: 'رفع باطن الكفين حذو المنكبين (في غير مواطن الصلاة ودبر الفرائض)' },
          ].map((chk) => {
            const checked = builder[chk.key];
            return (
              <Pressable
                key={chk.key}
                onPress={() => togglePrep(chk.key)}
                style={{
                  backgroundColor: checked ? theme.sageSoftBg : theme.surfaceElevated,
                  borderColor: checked ? theme.sage : theme.border,
                }}
                className="rounded-2xl border p-3 flex-row-reverse items-center justify-between gap-2"
              >
                <Text style={{ color: theme.textPrimary }} className="flex-1 text-xs font-semibold text-right leading-5">
                  {chk.label}
                </Text>
                <View
                  style={{
                    backgroundColor: checked ? theme.sage : 'transparent',
                    borderColor: checked ? theme.sage : theme.textMuted,
                  }}
                  className="w-5 h-5 rounded-full border items-center justify-center"
                >
                  {checked ? <Check size={12} color="#FFFFFF" /> : null}
                </View>
              </Pressable>
            );
          })}

          <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 mt-1 gap-1.5">
            <Text style={{ color: theme.gold }} className="text-xs font-bold text-right">
              تنبيه السنة في رفع اليدين ومسح الوجه:
            </Text>
            {postureNotes.map((note) => (
              <Text key={note.id} style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">
                • {note.titleAr}: {note.detailAr}
              </Text>
            ))}
          </View>
          <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3 gap-1">
            <Text style={{ color: theme.sage }} className="text-xs font-bold text-right">
              خلاصة طريقة الدعاء الصحيحة (حديث فضالة بن عبيد):
            </Text>
            <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">
              ابدأ بتحميد الله والثناء عليه (بآيات القرآن أو الثناء النبوي) ثم صلِّ على النبي ﷺ، ثم اعترف بذنبك وتوسّل بأسماء الله الحسنى المناسبة، ثم ادعُ بجوامع الدعاء وحاجتك الخاصة بقلب موقن وكرّرها ثلاثاً، واختم بالصلاة على النبي ﷺ وقول «آمين».
            </Text>
          </View>
        </View>
      ) : null}

      {builder.step === 1 ? (
        <View className="gap-2.5">
          <View className="flex-row-reverse flex-wrap gap-1.5">
            {[
              { id: 'all' as const, label: 'الكل (20)' },
              { id: 'quran' as const, label: 'ثناء قرآني (14)' },
              { id: 'sunnah' as const, label: 'ثناء نبوي (6)' },
            ].map((tf) => {
              const on = thanaFilter === tf.id;
              return (
                <Pressable
                  key={tf.id}
                  onPress={() => setThanaFilter(tf.id)}
                  style={{
                    backgroundColor: on ? theme.gold : theme.surface,
                    borderColor: on ? theme.gold : theme.border,
                  }}
                  className="rounded-2xl border px-3 py-1.5"
                >
                  <Text style={{ color: on ? '#101413' : theme.textPrimary }} className="text-xs font-bold">
                    {tf.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {filteredThana.map((f) => {
            const active = builder.thanaId === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setThana(f.id)}
                style={{
                  backgroundColor: active ? theme.sageSoftBg : theme.surface,
                  borderColor: active ? theme.sage : theme.border,
                }}
                className="rounded-3xl border p-4"
              >
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text style={{ color: active ? theme.sage : theme.textMuted }} className="text-[10px] font-bold">
                    {active ? 'مختارة ✓' : f.sourceRef}
                  </Text>
                  <Text style={{ color: theme.gold }} className="text-xs font-bold">
                    {f.title}
                  </Text>
                </View>
                <Text style={{ color: theme.textPrimary }} className="text-sm leading-7 text-right font-semibold">
                  {f.textDiacritized}
                </Text>
                {f.quranRef ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      const q = f.quranRef!;
                      const page = getAyahPageNumber(q.surah, q.ayah);
                      const jump = prepareQuranJumpAndReturn({ ...q, page }, f.title, '/duas');
                      router.push({ pathname: '/quran', params: jump });
                    }}
                    style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                    className="self-end rounded-xl border px-2.5 py-1 flex-row-reverse items-center gap-1 mt-2"
                  >
                    <BookOpen size={12} color={theme.sage} />
                    <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                      اقرأ في المصحف
                    </Text>
                  </Pressable>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {builder.step === 2 ? (
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2">
          <Text style={{ color: theme.gold }} className="text-xs font-bold text-right">
            {SALAWAT_IBRAHIMIYYA.title}
          </Text>
          <Text style={{ color: theme.textPrimary }} className="text-base leading-8 text-right font-semibold">
            {SALAWAT_IBRAHIMIYYA.textDiacritized}
          </Text>
          <Text style={{ color: theme.textMuted }} className="text-[11px] leading-5 text-right">
            {SALAWAT_IBRAHIMIYYA.contextOrSecretOfAcceptance} — {SALAWAT_IBRAHIMIYYA.sourceRef}
          </Text>
        </View>
      ) : null}

      {builder.step === 3 ? (
        <View className="gap-3">
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">
              اختر حاجتك الحالية ليرشح لك النظام الأسماء الحسنى المناسبة:
            </Text>
            <View className="flex-row-reverse flex-wrap gap-2">
              {NEED_KEYS.map((k) => {
                const active = builder.needKey === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setNeed(k)}
                    style={{
                      backgroundColor: active ? theme.gold : theme.surfaceElevated,
                      borderColor: active ? theme.gold : theme.border,
                    }}
                    className="rounded-2xl border px-3 py-1.5"
                  >
                    <Text style={{ color: active ? '#101413' : theme.textPrimary }} className="text-xs font-bold">
                      {ASMA_LIFE_NEED_LABELS[k].labelAr}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View className="flex-row-reverse flex-wrap gap-2 mt-3">
              {recommendedAsma.map((a) => {
                const active = builder.selectedAsmaIds.includes(a.id);
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => toggleAsma(a.id)}
                    style={{
                      backgroundColor: active ? theme.sageSoftBg : theme.surfaceElevated,
                      borderColor: active ? theme.sage : theme.border,
                    }}
                    className="rounded-2xl border px-3 py-2"
                  >
                    <Text style={{ color: active ? theme.sage : theme.textPrimary }} className="text-xs font-bold text-right">
                      {a.nameDiacritized}{a.pairing ? ` (+ ${a.pairing.pairedNameLabel})` : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
              صيغة التوبة والاعتراف بالذنب:
            </Text>
            {[
              { id: 'dhul_nun' as const, label: 'دعاء ذي النون: لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ' },
              { id: 'sayyid_istighfar' as const, label: 'سيد الاستغفار: اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ... أَبُوءُ بِذَنْبِي فَاغْفِرْ لِي' },
            ].map((c) => {
              const active = builder.confessionMode === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setConfession(c.id)}
                  style={{
                    backgroundColor: active ? theme.sageSoftBg : theme.surfaceElevated,
                    borderColor: active ? theme.sage : theme.border,
                  }}
                  className="rounded-2xl border p-3"
                >
                  <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right">
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {builder.step === 4 ? (
        <View className="gap-3">
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
            <Text style={{ color: theme.gold }} className="text-xs font-bold text-right">
              اختر دعاءً جامعاً موافقاً لحالتك:
            </Text>
            {candidateDuas.map((d) => {
              const active = (activeDua?.id ?? '') === d.id;
              return (
                <Pressable
                  key={d.id}
                  onPress={() => setDuaId(d.id)}
                  style={{
                    backgroundColor: active ? theme.sageSoftBg : theme.surfaceElevated,
                    borderColor: active ? theme.sage : theme.border,
                  }}
                  className="rounded-2xl border p-3"
                >
                  <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right mb-1">
                    {d.title}
                  </Text>
                  <Text style={{ color: theme.textPrimary }} className="text-xs leading-6 text-right">
                    {d.textDiacritized}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
              أضف حاجتك الخاصة بصيغة خاشعة (اختياري):
            </Text>
            <TextInput
              value={builder.personalPetition}
              onChangeText={setPetition}
              placeholder="اكتب حاجتك هنا لتُدمج في بطاقة دعائك..."
              placeholderTextColor={theme.textMuted}
              multiline
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
                textAlign: 'right',
              }}
              className="rounded-2xl border p-3 min-h-[76px] text-xs leading-5"
            />
            <Pressable
              onPress={advanceRep}
              style={{
                backgroundColor: builder.repetitionCount === 3 ? theme.sage : theme.goldSoftBg,
                borderColor: builder.repetitionCount === 3 ? theme.sage : theme.gold,
              }}
              className="rounded-2xl border py-2.5 px-4 flex-row-reverse items-center justify-between mt-1"
            >
              <Text
                style={{ color: builder.repetitionCount === 3 ? '#FFFFFF' : theme.gold }}
                className="text-xs font-bold"
              >
                سنة الإلحاح: كرّر الدعاء ثلاثاً ({builder.repetitionCount} / 3)
              </Text>
              <CheckCircle2 size={16} color={builder.repetitionCount === 3 ? '#FFFFFF' : theme.gold} />
            </Pressable>
          </View>
        </View>
      ) : null}

      {builder.step === 5 ? (
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
          <Text style={{ color: theme.gold }} className="text-sm font-bold text-right">
            بطاقة دعائك المركب على الهدي النبوي
          </Text>
          <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-4">
            <Text style={{ color: theme.textPrimary }} className="text-sm leading-7 text-right">
              {composedPrayerText}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => {
                void handleShareComposed();
              }}
              style={{ backgroundColor: theme.sage }}
              className="flex-1 rounded-2xl py-3 flex-row items-center justify-center gap-1.5"
            >
              <Share2 size={14} color="#FFFFFF" />
              <Text className="text-white text-xs font-bold">مشاركة الدعاء كاملاً</Text>
            </Pressable>
            <Pressable
              onPress={() => setStep(0)}
              style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
              className="rounded-2xl border px-4 py-3"
            >
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">مراجعة</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View className="flex-row items-center justify-between gap-2 pt-1">
        <Pressable
          disabled={builder.step === 5}
          onPress={() => setStep((builder.step < 5 ? builder.step + 1 : 5) as DuaBuilderStep)}
          style={{
            backgroundColor: builder.step === 5 ? theme.surfaceElevated : theme.sage,
            opacity: builder.step === 5 ? 0.5 : 1,
          }}
          className="flex-1 rounded-2xl py-3 flex-row items-center justify-center gap-1"
        >
          <ChevronLeft size={16} color={builder.step === 5 ? theme.textMuted : '#FFFFFF'} />
          <Text style={{ color: builder.step === 5 ? theme.textMuted : '#FFFFFF' }} className="text-xs font-bold">
            الخطوة التالية
          </Text>
        </Pressable>

        <Pressable
          disabled={builder.step === 0}
          onPress={() => setStep((builder.step > 0 ? builder.step - 1 : 0) as DuaBuilderStep)}
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.border,
            opacity: builder.step === 0 ? 0.5 : 1,
          }}
          className="flex-1 rounded-2xl border py-3 flex-row items-center justify-center gap-1"
        >
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">الخطوة السابقة</Text>
          <ChevronRight size={16} color={theme.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}
