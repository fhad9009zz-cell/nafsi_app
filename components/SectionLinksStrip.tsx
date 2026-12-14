import { useRouter } from 'expo-router';
import { ArrowUpLeft } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

export interface SectionCrossLink {
  labelAr: string;
  pathname: '/quran' | '/tasbih' | '/duas' | '/gaze' | '/modesty' | '/ruqyah' | '/dreams' | '/prophets' | '/verify';
  params?: Record<string, string>;
  tone?: 'sage' | 'gold' | 'coral' | 'violet' | 'sky';
}

interface SectionLinksStripProps {
  titleAr?: string;
  links: readonly SectionCrossLink[];
}

export function SectionLinksStrip({ titleAr = 'أقسام مرتبطة في صحبة القرآن', links }: SectionLinksStripProps) {
  const theme = useNafsiTheme();
  const router = useRouter();

  const resolveTone = (tone: SectionCrossLink['tone']) => {
    if (tone === 'gold') return { fg: theme.gold, bg: theme.goldSoftBg };
    if (tone === 'coral') return { fg: theme.coral, bg: theme.coralSoftBg };
    if (tone === 'violet') return { fg: theme.violet, bg: 'rgba(126, 107, 158, 0.14)' };
    if (tone === 'sky') return { fg: theme.sky, bg: 'rgba(78, 128, 152, 0.14)' };
    return { fg: theme.sage, bg: theme.sageSoftBg };
  };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-3.5 gap-2 mt-2">
      <Text style={{ color: theme.textMuted }} className="text-[11px] font-black text-right">{titleAr}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
        {links.map((item) => {
          const palette = resolveTone(item.tone);
          return (
            <Pressable
              key={`${item.pathname}:${item.labelAr}`}
              onPress={() => router.push({ pathname: item.pathname, params: item.params } as never)}
              style={{ backgroundColor: palette.bg, borderColor: palette.fg, minHeight: 34 }}
              className="rounded-xl border px-3 py-1.5 flex-row items-center gap-1.5 active:opacity-80"
            >
              <Text style={{ color: palette.fg }} className="text-[11px] font-bold">{item.labelAr}</Text>
              <ArrowUpLeft size={12} color={palette.fg} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
