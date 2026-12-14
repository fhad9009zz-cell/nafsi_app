import { Canvas, Circle, Line } from '@shopify/react-native-skia';
import React, { Component, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import type { MakhrajFocusId } from '@/data/tajweedJourneyData';

const POINTS: { id: MakhrajFocusId; labelAr: string; cx: number; cy: number }[] = [
  { id: 'khayshum', labelAr: 'الخيشوم', cx: 88, cy: 26 },
  { id: 'shafatan', labelAr: 'الشفتان', cx: 48, cy: 58 },
  { id: 'lisan', labelAr: 'اللسان', cx: 112, cy: 50 },
  { id: 'jawf', labelAr: 'الجوف', cx: 164, cy: 58 },
  { id: 'halq', labelAr: 'الحلق', cx: 212, cy: 86 },
];

class DiagramBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const MAKHRAJ_DETAILS: Record<MakhrajFocusId, { lettersAr: string; tipAr: string }> = {
  jawf: { lettersAr: 'الألف والواو والياء المدية', tipAr: 'يمتد الصوت في خلاء الحلق والفم دون انضغاط.' },
  halq: { lettersAr: 'أقصى الحلق: ء هـ\nوسط الحلق: ع ح\nأدنى الحلق: غ خ', tipAr: 'مخرج حلقي صافٍ دون غنة من الأنف.' },
  lisan: { lettersAr: '18 حرفاً من أقصى اللسان ووسطه وحافتيه وطرفه', tipAr: 'انتبه لموضع انطباق طرف اللسان أو استعلاء أقصاه.' },
  shafatan: { lettersAr: 'بطن الشفة السفلى مع أطراف الثنايا: ف\nالشفتان معاً: ب م و', tipAr: 'تجنب الكزّ الشديد في الميم والباء عند الإخفاء والإقلاب.' },
  khayshum: { lettersAr: 'صوت الغنة المصاحب للنون والميم', tipAr: 'يمر الصوت من أعلى تجويف الأنف بمقدار حركتين.' },
};
export function TajweedMakharijDiagram({ focus, maddBeats, activePulse }: { focus?: MakhrajFocusId; maddBeats?: number; activePulse: boolean }) {
  const theme = useNafsiTheme();
  const [beat, setBeat] = useState(0);
  const [manualFocus, setManualFocus] = useState<MakhrajFocusId | null>(null);
  const activeFocus = manualFocus ?? focus;

  useEffect(() => {
    if (!maddBeats || !activePulse) {
      setBeat(0);
      return;
    }
    setBeat(1);
    const id = setInterval(() => {
      setBeat((b) => (b >= maddBeats ? 1 : b + 1));
    }, 520);
    return () => clearInterval(id);
  }, [maddBeats, activePulse]);

  const chipRow = (
    <View className="flex-row-reverse flex-wrap justify-center gap-1.5 mt-2">
      {POINTS.map((pt) => {
        const isOn = pt.id === activeFocus;
        return (
          <Pressable key={pt.id} onPress={() => setManualFocus(pt.id === manualFocus ? null : pt.id)} style={{ backgroundColor: isOn ? theme.sage : theme.surface, borderColor: isOn ? theme.sage : theme.border }} className="rounded-lg border px-2.5 py-1">
            <Text style={{ color: isOn ? '#FFFFFF' : theme.textSecondary }} className="text-[10px] font-bold">{pt.labelAr}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3">
      {focus ? (
        <>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-right mb-1.5">
            موضع النطق التوضيحي (رسم تخطيطي هادئ):
          </Text>
          <DiagramBoundary fallback={null}>
            {Platform.OS !== 'web' ? (
              <View className="items-center">
                <Canvas style={{ width: 260, height: 106 }}>
                  <Line p1={{ x: 48, y: 58 }} p2={{ x: 112, y: 50 }} color={theme.border} strokeWidth={2.5} />
                  <Line p1={{ x: 112, y: 50 }} p2={{ x: 164, y: 58 }} color={theme.border} strokeWidth={2.5} />
                  <Line p1={{ x: 164, y: 58 }} p2={{ x: 212, y: 86 }} color={theme.border} strokeWidth={2.5} />
                  <Line p1={{ x: 88, y: 26 }} p2={{ x: 112, y: 50 }} color={theme.border} strokeWidth={2} />
                  {POINTS.map((pt) => {
                    const active = pt.id === activeFocus;
                    return (
                      <React.Fragment key={pt.id}>
                        {active ? <Circle cx={pt.cx} cy={pt.cy} r={14} color={theme.goldSoftBg} /> : null}
                        <Circle cx={pt.cx} cy={pt.cy} r={active ? 8 : 5} color={active ? theme.sage : theme.gold} />
                      </React.Fragment>
                    );
                  })}
                </Canvas>
              </View>
            ) : null}
          </DiagramBoundary>
          {chipRow}
          {activeFocus ? <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-xl border p-2.5 mt-2 gap-0.5"><Text style={{ color: theme.gold }} className="text-[11px] font-black text-right">الحروف: {MAKHRAJ_DETAILS[activeFocus].lettersAr}</Text><Text style={{ color: theme.textSecondary }} className="text-[10px] text-right">{MAKHRAJ_DETAILS[activeFocus].tipAr}</Text></View> : null}
        </>
      ) : null}

      {maddBeats ? (
        <View style={{ borderTopColor: theme.border }} className={focus ? 'mt-2.5 pt-2.5 border-t' : ''}>
          <View className="flex-row items-center justify-between mb-1.5">
            <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
              {activePulse && beat > 0 ? `الحركة ${beat} من ${maddBeats}` : `الميزان: ${maddBeats} حركات`}
            </Text>
            <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">العدّاد البصري للحركات</Text>
          </View>
          <View className="flex-row-reverse gap-1.5">
            {Array.from({ length: maddBeats }, (_, i) => i + 1).map((n) => {
              const lit = activePulse && n <= beat;
              return (
                <View key={n} style={{ backgroundColor: lit ? theme.sage : theme.surface, borderColor: lit ? theme.sage : theme.border }} className="flex-1 rounded-lg border py-1 items-center">
                  <Text style={{ color: lit ? '#FFFFFF' : theme.textMuted }} className="text-[10px] font-bold">{n}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}
