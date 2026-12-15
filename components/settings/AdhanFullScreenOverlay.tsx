import { CheckCircle2, Sparkles, VolumeX, XCircle } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QASceneIllustration } from '@/components/qa/QASceneIllustration';
import { buildSmartRound } from '@/components/qa/qaHelpers';
import { useNafsiTheme } from '@/constants/theme';
import { dismissAdhanOverlay, subscribeAdhanOverlay, type AdhanOverlayPayload } from '@/lib/adhanNotifications';
import { stopActiveNativeAdhanAsync } from '@/modules/nafsi-adhan-alarm';
import { stopExternalAudioPreview } from '@/store/useQuranAudioStore';

export function AdhanFullScreenOverlay() {
  const theme = useNafsiTheme();
  const [payload, setPayload] = useState<AdhanOverlayPayload | null>(null);
  const [qNonce, setQNonce] = useState(1);
  const [picked, setPicked] = useState<number | null>(null);
  const tx = useSharedValue(0);
  useEffect(() => { if (!payload) return; const sub = BackHandler.addEventListener("hardwareBackPress", () => { closeAndStop(); return true; }); return () => sub.remove(); }, [payload]);
  useEffect(() => subscribeAdhanOverlay((p) => { tx.value = 0; setPicked(null); if (p) setQNonce((v) => v + 1); setPayload(p); }), [tx]);
  const q = useMemo(() => buildSmartRound('all', 1, qNonce, [])[0], [qNonce]);
  const closeAndStop = () => { void stopActiveNativeAdhanAsync(); stopExternalAudioPreview(); dismissAdhanOverlay(); };
  const pan = useMemo(() => Gesture.Pan().activeOffsetX([-18, 18]).failOffsetY([-22, 22]).onUpdate((e) => { tx.value = e.translationX; }).onEnd((e) => { if (Math.abs(e.translationX) > 95 || Math.abs(e.velocityX) > 550) { tx.value = withTiming(e.translationX > 0 ? 420 : -420, { duration: 170 }, (done) => { if (done) runOnJS(closeAndStop)(); }); } else { tx.value = withSpring(0); } }), [tx]);
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }], opacity: Math.max(0.25, 1 - Math.abs(tx.value) / 360) }));
  if (!payload) return null;
  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={closeAndStop}><GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
        <GestureDetector gesture={pan}>
          <Animated.View style={[{ flex: 1 }, cardStyle]}>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 18, paddingVertical: 14 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Pressable onPress={closeAndStop} style={{ flexGrow: 1, minHeight: 16 }} />
              <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border-2 p-5 gap-3">
                <View className="items-center gap-1"><Sparkles size={26} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-black">{payload.muezzinLabel}</Text><Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-center">{payload.title}</Text><Text style={{ color: theme.textSecondary }} className="text-xs text-center leading-5">{payload.body}</Text></View>
                <QASceneIllustration type={q?.item.sceneType ?? 'mihrab'} caption="تحدّي الأذان المعرفي (اسحب يميناً أو يساراً أو اضغط الخلفية للإخفاء)" />
                {q ? (<View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-2"><Text style={{ color: theme.gold }} className="text-[11px] font-black text-right">سؤال عشوائي • {q.item.levelLabelAr}</Text><Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right leading-6">{q.item.promptAr}</Text>{q.options.map((opt, idx) => { const ok = idx === q.correctIndex; const pk = idx === picked; return <Pressable key={opt} onPress={() => { if (picked === null) setPicked(idx); }} style={{ backgroundColor: picked === null ? theme.surface : ok ? theme.sageSoftBg : pk ? theme.coralSoftBg : theme.surface, borderColor: picked === null ? theme.border : ok ? theme.sage : pk ? theme.coral : theme.border }} className="rounded-xl border px-3 py-2 flex-row-reverse items-center justify-between gap-2"><Text style={{ color: theme.textPrimary }} className="flex-1 text-xs font-bold text-right">{opt}</Text>{picked !== null && ok ? <CheckCircle2 size={15} color={theme.sage} /> : picked !== null && pk ? <XCircle size={15} color={theme.coral} /> : null}</Pressable>; })}{picked !== null ? <Text style={{ color: theme.sage }} className="text-[11px] text-right leading-5">{q.item.referenceAr}</Text> : null}</View>) : null}
                <Pressable onPress={closeAndStop} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3.5 flex-row items-center justify-center gap-2"><VolumeX size={16} color="#FFF" /><Text className="text-white text-sm font-black">إيقاف الأذان والإغلاق</Text></Pressable>
              </View>
              <Pressable onPress={closeAndStop} style={{ flexGrow: 1, minHeight: 16 }} />
            </ScrollView>
          </Animated.View>
        </GestureDetector>
      </SafeAreaView>
    </GestureHandlerRootView></Modal>
  );
}