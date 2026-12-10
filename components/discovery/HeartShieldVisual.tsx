import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useNafsiTheme } from '@/constants/theme';

export function HeartShieldVisual({ victoriesCount }: { victoriesCount: number }) {
  const theme = useNafsiTheme();
  const level = Math.min(5, Math.floor(victoriesCount / 2) + (victoriesCount > 0 ? 1 : 0));
  const glowOpacity = Math.min(0.9, 0.25 + level * 0.12);

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-3xl border p-4 mb-4 items-center gap-2">
      <Svg width={170} height={140} viewBox="0 0 170 140">
        <Defs>
          <RadialGradient id="heartAura" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={theme.gold} stopOpacity={glowOpacity} />
            <Stop offset="65%" stopColor={theme.sage} stopOpacity={glowOpacity * 0.45} />
            <Stop offset="100%" stopColor={theme.sage} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={85} cy={70} r={64} fill="url(#heartAura)" />
        <Circle cx={85} cy={70} r={52} stroke={theme.sage} strokeWidth={2} strokeDasharray="6 4" fill="none" opacity={0.85} />
        <Circle cx={85} cy={70} r={40} stroke={theme.gold} strokeWidth={1.6} fill="none" opacity={0.7 + level * 0.05} />
        {/* رمز ماسة/جوهرة القلب داخل هالة الستر */}
        <Path
          d="M 85 38 L 108 62 L 85 102 L 62 62 Z"
          fill={theme.sage}
          stroke={theme.gold}
          strokeWidth={2}
        />
        <Path d="M 85 46 L 97 62 L 85 88 L 73 62 Z" fill={theme.gold} opacity={0.55 + level * 0.07} />
        {/* سهام مشتتة مرتدة عن هالة الستر */}
        <Path d="M 16 42 L 32 52 M 24 55 L 32 52 L 29 44" stroke={theme.coral} strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.75} />
        <Path d="M 154 98 L 138 88 M 146 85 L 138 88 L 141 96" stroke={theme.coral} strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.75} />
      </Svg>
      <Text style={{ color: theme.sage }} className="text-xs font-black text-center">
        حرم القلب وهالة الستر (مستوى الصفاء {level + 1})
      </Text>
      <Text style={{ color: theme.textSecondary }} className="text-[11px] text-center leading-5">
        كل نظرة تغضّها لله تزيد قلبك نوراً وحصانةً أمام المشتتات والفتن
      </Text>
    </View>
  );
}
