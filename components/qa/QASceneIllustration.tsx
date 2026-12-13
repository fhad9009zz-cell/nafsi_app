import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useNafsiTheme } from '@/constants/theme';

export type QASceneType = 'mihrab' | 'scroll' | 'crescent' | 'lantern' | 'balance' | 'shield';

export function QASceneIllustration({ type, caption }: { type: QASceneType; caption: string }) {
  const theme = useNafsiTheme();
  return (
    <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-3xl border p-3 items-center gap-1.5">
      <Svg width={236} height={88} viewBox="0 0 236 88">
        <Rect x={4} y={4} width={228} height={80} rx={20} fill={theme.surface} stroke={theme.border} strokeWidth={1.5} />
        {type === 'balance' ? (<><Line x1={118} y1={18} x2={118} y2={70} stroke={theme.gold} strokeWidth={2.5} strokeLinecap="round" /><Line x1={76} y1={32} x2={160} y2={32} stroke={theme.sage} strokeWidth={2.5} strokeLinecap="round" /><Path d="M62 54 Q76 66 90 54 Z" fill={theme.sageSoftBg} stroke={theme.sage} strokeWidth={1.8} /><Path d="M146 54 Q160 66 174 54 Z" fill={theme.goldSoftBg} stroke={theme.gold} strokeWidth={1.8} /><Line x1={76} y1={32} x2={64} y2={54} stroke={theme.border} strokeWidth={1.3} /><Line x1={76} y1={32} x2={88} y2={54} stroke={theme.border} strokeWidth={1.3} /><Line x1={160} y1={32} x2={148} y2={54} stroke={theme.border} strokeWidth={1.3} /><Line x1={160} y1={32} x2={172} y2={54} stroke={theme.border} strokeWidth={1.3} /></>)
        : type === 'shield' ? (<><Path d="M118 16 L154 28 V46 C154 62 136 72 118 76 C100 72 82 62 82 46 V28 Z" fill={theme.sageSoftBg} stroke={theme.sage} strokeWidth={2.2} /><Circle cx={118} cy={46} r={11} fill={theme.goldSoftBg} stroke={theme.gold} strokeWidth={1.8} /><Path d="M118 35 L121 43 L129 46 L121 49 L118 57 L115 49 L107 46 L115 43 Z" fill={theme.gold} /></>)
        : type === 'crescent' ? (<><Circle cx={118} cy={44} r={18} fill={theme.goldSoftBg} stroke={theme.gold} strokeWidth={2} /><Circle cx={125} cy={40} r={14} fill={theme.surface} /><Circle cx={74} cy={30} r={3} fill={theme.sage} /><Circle cx={162} cy={56} r={3} fill={theme.sage} /></>)
        : type === 'scroll' ? (<><Path d="M54 24 Q118 16 118 34 Q118 16 182 24 V64 Q118 56 118 72 Q118 56 54 64 Z" fill={theme.goldSoftBg} stroke={theme.gold} strokeWidth={2} /><Circle cx={190} cy={22} r={6} fill={theme.sageSoftBg} stroke={theme.sage} strokeWidth={1.5} /></>)
        : (<><Path d="M78 72 V40 C78 18 158 18 158 40 V72" fill={theme.sageSoftBg} stroke={theme.sage} strokeWidth={2} /><Path d="M118 14 V26" stroke={theme.gold} strokeWidth={2.5} strokeLinecap="round" /><Circle cx={118} cy={45} r={11} fill={theme.goldSoftBg} stroke={theme.gold} strokeWidth={2} /></>)}
      </Svg>
      <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-center">{caption}</Text>
    </View>
  );
}
