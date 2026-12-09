import { BookOpen, ChevronLeft, Sparkles } from 'lucide-react-native';
import React, { memo, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import {
  fetchSalafiTafsirPassage,
  getLocalQuranPassage,
  SALAFI_FIVE_TAFSIRS,
} from '@/lib/discoveryQuranBridge';
import type { DiscoveryQuranAnchor, SalafiTafsirFive } from '@/types/discovery';

interface ShieldQuranCardProps {
  anchor: DiscoveryQuranAnchor;
  onOpenInMushaf: (surah: number, ayah: number, page: number, label: string) => void;
}

export const ShieldQuranCard = memo(function ShieldQuranCard({
  anchor,
  onOpenInMushaf,
}: ShieldQuranCardProps) {
  const theme = useNafsiTheme();
  const passage = useMemo(
    () => getLocalQuranPassage(anchor.surah, anchor.ayah, anchor.ayahEnd),
    [anchor.surah, anchor.ayah, anchor.ayahEnd]
  );

  const [tafsirOpen, setTafsirOpen] = useState(false);
  const [activeSource, setActiveSource] = useState<SalafiTafsirFive>('muyassar');
  const [tafsirText, setTafsirText] = useState(passage.muyassarJoined);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSelectSource = (src: SalafiTafsirFive) => {
    setActiveSource(src);
    setTafsirOpen(true);
    setNotice(null);
    if (src === 'muyassar') {
      setTafsirText(passage.muyassarJoined);
      setLoading(false);
      return;
    }
    setLoading(true);
    void fetchSalafiTafsirPassage(
      src,
      anchor.surah,
      anchor.ayah,
      anchor.ayahEnd
    ).then((res) => {
      setTafsirText(res.text);
      setNotice(res.notice ?? null);
      setLoading(false);
    });
  };

  return (
    <View
      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
      className="rounded-3xl border p-4 gap-2.5"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text
          style={{ color: theme.gold }}
          className="text-xs font-black text-right flex-1"
        >
          {anchor.labelAr}
        </Text>
        <View
          style={{ backgroundColor: theme.sageSoftBg }}
          className="rounded-xl px-2.5 py-1"
        >
          <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
            ص {passage.page}
          </Text>
        </View>
      </View>

      <View
        style={{ backgroundColor: theme.surfaceElevated }}
        className="rounded-2xl p-3.5"
      >
        <Text
          style={{
            color: theme.textPrimary,
            fontFamily: 'UthmanicHafs',
            fontSize: 19,
            lineHeight: 34,
            writingDirection: 'rtl',
          }}
          className="text-right"
        >
          {passage.ayahs.map((a, idx) => (
            <Text key={a.ayah}>
              {idx > 0 ? ' ' : ''}
              {a.uthmani}{' '}
              <Text style={{ color: theme.gold, fontFamily: 'UthmanicHafs' }}>
                {a.ayahArabic}
              </Text>
            </Text>
          ))}
        </Text>
      </View>

      <Text
        style={{ color: theme.textPrimary }}
        className="text-xs text-right leading-5"
      >
        {anchor.tafsirSummaryAr}
      </Text>
      <Text
        style={{ color: theme.textMuted }}
        className="text-[10px] text-right"
      >
        المرجع: {anchor.scholarlyRefAr}
      </Text>

      <View className="flex-row flex-wrap items-center gap-2 pt-1">
        <Pressable
          onPress={() => setTafsirOpen((v) => !v)}
          style={{
            backgroundColor: tafsirOpen ? theme.sage : theme.sageSoftBg,
            borderColor: theme.sage,
            minHeight: 36,
          }}
          className="rounded-xl border px-3.5 py-1.5 flex-row items-center gap-1.5"
        >
          <Sparkles size={12} color={tafsirOpen ? '#FFFFFF' : theme.sage} />
          <Text
            style={{ color: tafsirOpen ? '#FFFFFF' : theme.sage, lineHeight: 18 }}
            className="text-[11px] font-bold"
          >
            {tafsirOpen ? 'إخفاء التفاسير الـ 5' : 'التفاسير السلفية الـ 5'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() =>
            onOpenInMushaf(anchor.surah, anchor.ayah, passage.page, anchor.labelAr)
          }
          style={{
            backgroundColor: theme.goldSoftBg,
            borderColor: theme.gold,
            minHeight: 36,
          }}
          className="rounded-xl border px-3.5 py-1.5 flex-row items-center gap-1.5"
        >
          <BookOpen size={12} color={theme.gold} />
          <Text
            style={{ color: theme.gold, lineHeight: 18 }}
            className="text-[11px] font-bold"
          >
            في المصحف
          </Text>
          <ChevronLeft size={12} color={theme.gold} />
        </Pressable>
      </View>

      {tafsirOpen ? (
        <View
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.border,
          }}
          className="rounded-2xl border p-3 gap-2"
        >
          <View className="flex-row flex-wrap gap-2">
            {SALAFI_FIVE_TAFSIRS.map((src) => {
              const active = activeSource === src.id;
              return (
                <Pressable
                  key={src.id}
                  onPress={() => handleSelectSource(src.id)}
                  style={{
                    backgroundColor: active ? theme.sage : theme.surface,
                    borderColor: active ? theme.sage : theme.border,
                    minHeight: 34,
                  }}
                  className="rounded-xl border px-3 py-1.5 justify-center"
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : theme.textSecondary,
                      lineHeight: 16,
                    }}
                    className="text-[11px] font-bold"
                  >
                    {src.shortAr}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {notice ? (
            <Text style={{ color: theme.gold }} className="text-[10px] text-right">
              {notice}
            </Text>
          ) : null}

          {loading ? (
            <View className="py-3 items-center">
              <ActivityIndicator size="small" color={theme.sage} />
            </View>
          ) : (
            <Text
              style={{ color: theme.textPrimary }}
              className="text-xs text-right leading-6"
            >
              {tafsirText}
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
});
