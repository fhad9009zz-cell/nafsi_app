import { Clock, Lock, Settings, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

const DURATIONS = [15, 30, 60] as const;

export function ChastityFocusShieldCard() {
  const theme = useNafsiTheme();
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pauseModalOpen, setPauseModalOpen] = useState(false);

  useEffect(() => {
    if (!endsAtMs) return;
    const t = setInterval(() => {
      const cur = Date.now();
      setNowMs(cur);
      if (cur >= endsAtMs) setEndsAtMs(null);
    }, 1000);
    return () => clearInterval(t);
  }, [endsAtMs]);

  const remainingSec = endsAtMs ? Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000)) : 0;
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: endsAtMs ? theme.gold : theme.border }} className="rounded-3xl border p-4 mb-4 gap-3">
      <View className="flex-row-reverse items-center justify-between">
        <View className="flex-row-reverse items-center gap-2">
          <Lock size={16} color={theme.gold} />
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black">درع العفة والتركيز (مؤقت السكينة)</Text>
        </View>
        {endsAtMs ? (
          <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1 flex-row items-center gap-1">
            <Clock size={12} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-black">{mins}:{String(secs).padStart(2, '0')}</Text>
          </View>
        ) : null}
      </View>

      <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">
        فعّل درع المجاهدة في ساعات السهر المتأخرة أو أثناء نافذة الصلاة لكسر الاندفاع نحو المشتتات مع خيار فتح وضع التركيز في نظام جهازك.
      </Text>

      <View className="flex-row-reverse gap-2">
        {DURATIONS.map((m) => (
          <Pressable
            key={m}
            onPress={() => { setNowMs(Date.now()); setEndsAtMs(Date.now() + m * 60_000); }}
            style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
            className="flex-1 rounded-2xl border py-2.5 items-center"
          >
            <Text style={{ color: theme.sage }} className="text-xs font-bold">{m} دقيقة</Text>
          </Pressable>
        ))}
      </View>

      <View className="flex-row-reverse gap-2">
        {endsAtMs ? (
          <Pressable onPress={() => setPauseModalOpen(true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-xl border py-2 items-center">
            <Text style={{ color: theme.gold }} className="text-[11px] font-bold">وقفة محاسبة قبل الإنهاء</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => { void Linking.openSettings().catch(() => {}); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-1 rounded-xl border py-2 flex-row-reverse items-center justify-center gap-1.5">
          <Settings size={13} color={theme.textPrimary} />
          <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold">وضع التركيز بالنظام</Text>
        </Pressable>
      </View>

      <Modal visible={pauseModalOpen} transparent animationType="fade" onRequestClose={() => setPauseModalOpen(false)}>
        <View className="flex-1 bg-black/70 justify-center px-6">
          <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 gap-3">
            <View className="flex-row-reverse items-center gap-2"><ShieldCheck size={18} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">استوقف نفسك لحظةً للذكر</Text></View>
            <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">«ألم يعلم بأن الله يرى» — ردّد: «اللهم إني أعوذ بك من شر سمعي ومن شر بصري ومن شر قلبي» قبل إنهاء الدرع.</Text>
            <Pressable onPress={() => setPauseModalOpen(false)} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-2.5 items-center"><Text className="text-white text-xs font-bold">أكمل المجاهدة وأبقِ الدرع مفعّلاً</Text></Pressable>
            <Pressable onPress={() => { setEndsAtMs(null); setPauseModalOpen(false); }} className="py-1.5 items-center"><Text style={{ color: theme.textMuted }} className="text-[11px]">إنهاء الدرع الآن</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
