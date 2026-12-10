import { CheckCircle2, Sparkles, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { CosmicDhikrScene } from '@/components/tasbih/CosmicDhikrScene';
import { FingerTasbihHand } from '@/components/tasbih/FingerTasbihHand';
import { useNafsiCardShapeClass, useNafsiTheme } from '@/constants/theme';
import { getEncyclopediaSceneMeta, resolveCosmicSceneId } from '@/data/tasbihScenesData';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { DhikrEntry } from '@/types/adhkar';

interface AdhkarSceneModalProps {
  item: DhikrEntry | null;
  currentCount: number;
  onIncrement: () => void;
  onClose: () => void;
}

export function AdhkarSceneModal({ item, currentCount, onIncrement, onClose }: AdhkarSceneModalProps) {
  const theme = useNafsiTheme();
  const cardShape = useNafsiCardShapeClass();
  const { width } = useWindowDimensions();
  const showPhalangesGuide = useAppPrefsStore((s) => s.showPhalangesGuide);

  if (!item) return null;
  const sceneId = resolveCosmicSceneId(item.visualSceneId);
  const meta = getEncyclopediaSceneMeta(item.visualSceneId);
  const done = currentCount >= item.repeatCount;
  const pct = Math.min(100, Math.round((currentCount / Math.max(1, item.repeatCount)) * 100));
  const sceneW = Math.max(240, Math.min(400, width - 68));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 items-center justify-center px-4">
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border, maxHeight: '88%', width: '100%' }} className={`${cardShape} p-4`}>
          <View className="flex-row-reverse items-center justify-between gap-2 mb-2.5">
            <View className="flex-row-reverse items-center gap-1.5 flex-1">
              <Sparkles size={15} color={theme.gold} />
              <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ color: theme.gold }} className="text-sm font-black text-right flex-1">
                {meta.titleAr}
              </Text>
            </View>
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center">
              <X size={16} color={theme.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            <Pressable onPress={onIncrement} style={{ height: 162, borderColor: theme.border }} className="rounded-2xl overflow-hidden border justify-end active:opacity-95">
              <CosmicDhikrScene sceneId={sceneId} count={currentCount} target={item.repeatCount} width={sceneW} height={162} />
              <View style={{ backgroundColor: 'rgba(11, 15, 20, 0.6)' }} className="px-3 py-1.5">
                <Text maxFontSizeMultiplier={1.25} numberOfLines={2} className="text-[11px] font-bold text-white text-right leading-4">
                  {meta.hadithBasis}
                </Text>
              </View>
            </Pressable>

            <Text maxFontSizeMultiplier={1.35} style={{ color: theme.textPrimary }} className="text-sm leading-7 text-right font-bold">
              {item.textDiacritized}
            </Text>

            <View style={{ backgroundColor: theme.surfaceElevated }} className="h-2 w-full rounded-full overflow-hidden">
              <View style={{ width: `${pct}%`, backgroundColor: theme.sage }} className="h-full rounded-full" />
            </View>

            {showPhalangesGuide && item.repeatCount >= 3 ? <FingerTasbihHand count={currentCount} /> : null}

            <Pressable
              onPress={done ? onClose : onIncrement}
              style={{ backgroundColor: done ? theme.sage : theme.gold }}
              className="rounded-2xl py-3 px-4 flex-row-reverse items-center justify-center gap-2"
            >
              {done ? <CheckCircle2 size={16} color="#FFFFFF" /> : null}
              <Text maxFontSizeMultiplier={1.3} style={{ color: done ? '#FFFFFF' : '#101413' }} className="text-xs font-black">
                {done ? `أتممت الذكر بحمد الله (${item.repeatCount})` : `اعقد التسبيحة بالأنامل (${currentCount} / ${item.repeatCount})`}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
