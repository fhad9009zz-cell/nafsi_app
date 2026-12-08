import { useRouter } from 'expo-router';
import { ArrowUpLeft, HandHeart, Sparkles } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { getEncyclopediaLinksForAyah } from '@/lib/quranEncyclopediaBridge';

interface QuranEncyclopediaLinkCardProps {
  surah: number;
  ayah: number;
  onCloseSheet: () => void;
}

export function QuranEncyclopediaLinkCard({
  surah,
  ayah,
  onCloseSheet,
}: QuranEncyclopediaLinkCardProps) {
  const theme = useNafsiTheme();
  const router = useRouter();

  const links = useMemo(
    () => getEncyclopediaLinksForAyah(surah, ayah),
    [surah, ayah]
  );

  if (!links.hasAny) return null;

  const firstDua = links.duas[0];
  const firstAsma = links.asma[0];
  const firstDhikr = links.adhkar[0];

  const handleOpenInEncyclopedia = () => {
    onCloseSheet();
    if (firstDua) {
      router.push({
        pathname: '/duas',
        params: { tab: 'duas', q: firstDua.title },
      });
      return;
    }
    if (firstAsma) {
      router.push({
        pathname: '/duas',
        params: { tab: 'asma', q: firstAsma.namePlain },
      });
      return;
    }
    if (firstDhikr) {
      router.push('/tasbih');
    }
  };

  return (
    <View
      style={{
        backgroundColor: theme.goldSoftBg,
        borderColor: theme.gold,
      }}
      className="rounded-2xl border p-3 mb-3 gap-1.5"
    >
      <View className="flex-row-reverse items-center justify-between">
        <View className="flex-row-reverse items-center gap-1.5">
          <Sparkles size={14} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-xs font-bold">
            ارتباط الآية بموسوعة نفسي
          </Text>
        </View>
        <Pressable
          onPress={handleOpenInEncyclopedia}
          style={{ backgroundColor: theme.gold }}
          className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1"
        >
          <HandHeart size={12} color="#101413" />
          <Text style={{ color: '#101413' }} className="text-[10px] font-bold">
            افتح في الدعاء والأسماء
          </Text>
          <ArrowUpLeft size={11} color="#101413" />
        </Pressable>
      </View>

      {links.asma.length > 0 ? (
        <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">
          الأسماء الحسنى في الآية: {links.asma.map((a) => a.nameDiacritized).join(' • ')}
        </Text>
      ) : null}

      {links.duas.length > 0 ? (
        <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">
          دعاء مأثور: {links.duas.map((d) => d.title).join(' • ')}
        </Text>
      ) : null}

      {links.adhkar.length > 0 ? (
        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
          ورد يومي: {links.adhkar.map((z) => z.title).join(' • ')}
        </Text>
      ) : null}
    </View>
  );
}
