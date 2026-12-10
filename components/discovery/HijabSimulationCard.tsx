import { Eye, Lock, ShieldCheck, Sparkles } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useNafsiTheme } from '@/constants/theme';

const RULES = [
  { id: 'loose', label: 'فضفاض لا يصف', ok: 'الستار الواسع يخفي التفصيل ويحفظ الهيبة والوقار', bad: 'الضيق الملتصق يُظهر التفصيل ويزيل حكمة الستر' },
  { id: 'opaque', label: 'صفيق لا يشف', ok: 'نسيج محكم يحجب الرؤية والأشعة بنسبة 100%', bad: 'الشفاف يُنفذ النظر ويفقد مقصود الستر بالكامل' },
  { id: 'khimar', label: 'إرخاء الخمار على الجيب', ok: 'يُحكم الستر من أعلى الرأس حتى الصدر (النور: ٣١)', bad: 'انكشاف العنق والصدر يخالف صريح أمر الخمار' },
  { id: 'dignity', label: 'وقور غير زينة في نفسه', ok: 'اللباس الهادي يصرف أنظار التطفل ويمنح سكينة', bad: 'المبهرج اللافت يجلب الأنظار ويُذهب معنى الحشمة' },
] as const;

export function HijabSimulationCard() {
  const theme = useNafsiTheme();
  const [protectedMode, setProtectedMode] = useState(true);
  const [ruleIdx, setRuleIdx] = useState(0);
  const r = RULES[ruleIdx];

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: protectedMode ? theme.sage : theme.coral }} className="rounded-3xl border p-4 mb-4 gap-3">
      <View className="flex-row-reverse items-center justify-between">
        <View className="flex-row-reverse items-center gap-2">
          <ShieldCheck size={17} color={protectedMode ? theme.sage : theme.coral} />
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black">محاكاة: لماذا الحجاب صونٌ وكرامة؟</Text>
        </View>
        <Pressable onPress={() => setProtectedMode((v) => !v)} style={{ backgroundColor: protectedMode ? theme.sage : theme.coral }} className="rounded-full px-3 py-1">
          <Text className="text-[10px] font-black text-white">{protectedMode ? 'حجاب شرعي ✓' : 'ترك الستر ✕'}</Text>
        </Pressable>
      </View>

      <View className="items-center">
        <Svg width={240} height={138} viewBox="0 0 240 138">
          <Defs>
            <RadialGradient id="pearlAura" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={protectedMode ? theme.gold : theme.coral} stopOpacity={protectedMode ? 0.5 : 0.28} />
              <Stop offset="100%" stopColor={theme.sage} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={120} cy={69} r={62} fill="url(#pearlAura)" />
          {protectedMode ? (
            <>
              <Path d="M 66 90 C 62 42 88 22 120 20 C 152 22 178 42 174 90 Q 120 118 66 90 Z" fill={theme.sageSoftBg} stroke={theme.sage} strokeWidth={2.4} />
              <Path d="M 80 86 C 78 52 96 36 120 34 C 144 36 162 52 160 86 Q 120 105 80 86 Z" fill="none" stroke={theme.gold} strokeWidth={1.6} strokeDasharray="5 4" />
              <Path d="M 22 44 L 54 58 M 44 60 L 54 58 L 49 49 M 218 44 L 186 58 M 196 60 L 186 58 L 191 49" stroke={theme.coral} strokeWidth={2} strokeLinecap="round" fill="none" />
              <Path d="M 50 56 L 34 40 M 190 56 L 206 40" stroke={theme.sage} strokeWidth={2} strokeLinecap="round" />
            </>
          ) : (
            <>
              <Path d="M 88 94 Q 120 112 152 94" stroke={theme.coral} strokeWidth={2} strokeDasharray="4 4" fill="none" />
              <Path d="M 24 38 L 98 62 M 90 66 L 98 62 L 94 54 M 216 38 L 142 62 M 150 66 L 142 62 L 146 54 M 26 96 L 96 76 M 214 96 L 144 76" stroke={theme.coral} strokeWidth={2} strokeLinecap="round" fill="none" />
            </>
          )}
          <Circle cx={120} cy={69} r={17} fill="#FFFDF7" stroke={protectedMode ? theme.gold : theme.coral} strokeWidth={2} />
          <Circle cx={114} cy={63} r={4.5} fill="#FFFFFF" opacity={0.9} />
        </Svg>
        <Text style={{ color: protectedMode ? theme.sage : theme.coral }} className="text-xs font-black text-center">
          {protectedMode ? 'اللؤلؤة المكنونة: الغلاف المزدوج يرد الأذى ويحفظ النقاء ﴿فَلَا يُؤْذَيْنَ﴾' : 'انكشاف اللؤلؤة: النظرات المؤذية والشتات تصل للجوهر بلا حاجز'}
        </Text>
      </View>

      <View className="flex-row-reverse gap-2">
        {[
          { icon: <Lock size={12} color={theme.sage} />, t: 'الحفظ والوقار', v: protectedMode ? '١٠٠٪' : '٢٥٪' },
          { icon: <Sparkles size={12} color={theme.gold} />, t: 'طمأنينة القلب', v: protectedMode ? 'عالية' : 'مشتتة' },
          { icon: <Eye size={12} color={theme.coral} />, t: 'دفع الأذى', v: protectedMode ? 'محصّنة' : 'معرّضة' },
        ].map((m) => (
          <View key={m.t} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-1 rounded-2xl border p-2 items-center gap-0.5">
            {m.icon}<Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">{m.t}</Text>
            <Text style={{ color: protectedMode ? theme.sage : theme.coral }} className="text-xs font-black">{m.v}</Text>
          </View>
        ))}
      </View>

      <View className="flex-row-reverse flex-wrap gap-1.5">
        {RULES.map((item, idx) => (
          <Pressable key={item.id} onPress={() => setRuleIdx(idx)} style={{ backgroundColor: idx === ruleIdx ? theme.gold : theme.surfaceElevated, borderColor: idx === ruleIdx ? theme.gold : theme.border }} className="rounded-xl border px-2.5 py-1.5">
            <Text style={{ color: idx === ruleIdx ? theme.onGold : theme.textPrimary }} className="text-[10px] font-bold">{item.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ backgroundColor: protectedMode ? theme.sageSoftBg : theme.coralSoftBg }} className="rounded-2xl p-3 gap-1">
        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right leading-5">{protectedMode ? `✓ ${r.ok}` : `✕ ${r.bad}`}</Text>
      </View>
    </View>
  );
}
