import { BookOpen } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface QuranEntranceVeilProps {
  ready: boolean;
  surahName: string;
  pageNumber: number;
  paperBg: string;
  paperSurface: string;
  inkColor: string;
  accentSage: string;
  accentGold: string;
  borderCol: string;
}

export function QuranEntranceVeil({
  ready,
  surahName,
  pageNumber,
  paperBg,
  paperSurface,
  inkColor,
  accentSage,
  accentGold,
  borderCol,
}: QuranEntranceVeilProps) {
  const [dismissed, setDismissed] = useState(() => ready);

  useEffect(() => {
    if (ready && !dismissed) {
      setDismissed(true);
    }
  }, [ready, dismissed]);

  useEffect(() => {
    if (dismissed) return;
    const maxT = setTimeout(() => setDismissed(true), 1200);
    return () => clearTimeout(maxT);
  }, [dismissed]);

  if (dismissed || ready) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: paperBg,
          zIndex: 40,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
        },
      ]}
    >
      <View
        style={{ backgroundColor: paperSurface, borderColor: accentGold }}
        className="w-full max-w-sm rounded-3xl border px-6 py-7 items-center"
      >
        <View
          style={{ backgroundColor: paperBg, borderColor: borderCol }}
          className="w-16 h-16 rounded-2xl border items-center justify-center mb-4"
        >
          <BookOpen size={30} color={accentGold} />
        </View>
        <Text
          style={{
            color: accentGold,
            fontFamily: 'UthmanicHafs',
            fontSize: 23,
            lineHeight: 40,
          }}
          className="text-center mb-2"
        >
          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
        </Text>
        <Text style={{ color: inkColor }} className="text-base font-black text-center">
          {surahName}
        </Text>
        <Text style={{ color: accentSage }} className="text-xs font-bold text-center mt-1">
          مصحف المدينة • صفحة {pageNumber}
        </Text>
      </View>
    </View>
  );
}