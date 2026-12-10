import * as Haptics from 'expo-haptics';
import { CheckCircle2, Heart, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

type RuqyahTargetMode = 'self' | 'other';

const VISIT_PATIENT_DUAS = [
  {
    id: 'dua_seven',
    titleAr: 'دعاء شفاء المريض سبع مرات',
    textAr: '«أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ»',
    sourceAr: 'سنن أبي داود (3106) والترمذي (2083) — يقال 7 مرات عند رأس المريض',
    target: 7,
  },
  {
    id: 'dua_tahoor',
    titleAr: 'التبشير بالشفاء والطهور',
    textAr: '«لَا بَأْسَ طَهُورٌ إِنْ شَاءَ اللَّهُ»',
    sourceAr: 'صحيح البخاري (3616)',
    target: 1,
  },
  {
    id: 'dua_rab_nas',
    titleAr: 'دعاء المسح وكشف الضر',
    textAr: '«أَذْهِبِ الْبَاسَ رَبَّ النَّاسِ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَماً»',
    sourceAr: 'متفق عليه: البخاري (5675) ومسلم (2191)',
    target: 3,
  },
] as const;

export function RuqyahModeSwitchCard() {
  const theme = useNafsiTheme();
  const [mode, setMode] = useState<RuqyahTargetMode>('self');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const tapDua = (id: string, target: number) => {
    const cur = counts[id] ?? 0;
    if (cur >= target) return;
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setCounts((prev) => ({ ...prev, [id]: cur + 1 }));
  };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
      <View style={{ backgroundColor: theme.surfaceElevated }} className="flex-row-reverse rounded-2xl p-1 gap-1">
        <Pressable
          onPress={() => setMode('self')}
          style={{ backgroundColor: mode === 'self' ? theme.sage : 'transparent' }}
          className="flex-1 rounded-xl py-2 flex-row-reverse items-center justify-center gap-1.5"
        >
          <ShieldCheck size={14} color={mode === 'self' ? '#FFFFFF' : theme.textMuted} />
          <Text style={{ color: mode === 'self' ? '#FFFFFF' : theme.textPrimary }} className="text-xs font-black">ارقِ نفسك</Text>
        </Pressable>
        <Pressable
          onPress={() => setMode('other')}
          style={{ backgroundColor: mode === 'other' ? theme.gold : 'transparent' }}
          className="flex-1 rounded-xl py-2 flex-row-reverse items-center justify-center gap-1.5"
        >
          <Heart size={14} color={mode === 'other' ? '#FFFFFF' : theme.textMuted} />
          <Text style={{ color: mode === 'other' ? '#FFFFFF' : theme.textPrimary }} className="text-xs font-black">ارقِ غيرك (عيادة المريض)</Text>
        </Pressable>
      </View>

      {mode === 'self' ? (
        <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 gap-1">
          <View className="flex-row-reverse items-center gap-1.5">
            <Sparkles size={14} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-xs font-black">آداب رقية النفس</Text>
          </View>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">
            ضع يدك على موضع الألم وقل: «بسم الله» ثلاثاً، و«أعوذ بالله وقدرته من شر ما أجد وأحاذر» سبعاً، واقرأ المعوذات والفاتحة مع النفث الخفيف دون تعليق تمائم.
          </Text>
        </View>
      ) : (
        <View className="gap-2.5">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={() => setCounts({})} className="flex-row items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: theme.surfaceElevated }}>
              <RotateCcw size={12} color={theme.textPrimary} />
              <Text style={{ color: theme.textPrimary }} className="text-[10px] font-bold">تصفير</Text>
            </Pressable>
            <Text style={{ color: theme.gold }} className="text-xs font-black">أدعية رقية الأبناء والمريض عند عيادته</Text>
          </View>
          {VISIT_PATIENT_DUAS.map((d) => {
            const cur = counts[d.id] ?? 0;
            const done = cur >= d.target;
            return (
              <Pressable key={d.id} onPress={() => tapDua(d.id, d.target)} style={{ backgroundColor: theme.surfaceElevated, borderColor: done ? theme.sage : theme.border }} className="rounded-2xl border p-3 gap-1.5">
                <View className="flex-row items-center justify-between gap-2">
                  <View style={{ backgroundColor: done ? theme.sage : theme.goldSoftBg }} className="rounded-xl px-2.5 py-1 flex-row items-center gap-1">
                    {done ? <CheckCircle2 size={12} color="#FFFFFF" /> : null}
                    <Text style={{ color: done ? '#FFFFFF' : theme.gold }} className="text-[11px] font-black">{cur} / {d.target}</Text>
                  </View>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{d.titleAr}</Text>
                </View>
                <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right leading-6">{d.textAr}</Text>
                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{d.sourceAr}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
