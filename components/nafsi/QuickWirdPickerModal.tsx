import { BookOpen, Minus, Plus, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { changeWirdFromHomeAsync, WIRD_PRESETS, type WirdDailySummary, type WirdPresetId } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

export function QuickWirdPickerModal({ visible, currentPages, onUpdated, onClose }: { visible: boolean; currentPages: number; onUpdated: (s: WirdDailySummary) => void; onClose: () => void }) {
  const theme = useNafsiTheme();
  const [pages, setPages] = useState(Math.max(1, currentPages || 4));
  const [preset, setPreset] = useState<WirdPresetId>('daily_page');

  const applySelection = async (pId: WirdPresetId, count: number) => {
    useAppPrefsStore.getState().updatePrefs({ dailyWirdTargetPages: count });
    onUpdated(await changeWirdFromHomeAsync(pId, count));
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/60 justify-center px-5">
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
          <View className="flex-row items-center justify-between"><Pressable onPress={onClose} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable><Text style={{ color: theme.textPrimary }} className="text-sm font-black">تغيير وردك اليومي</Text></View>
          <View className="gap-2">
            {WIRD_PRESETS.map((p) => (
              <Pressable key={p.id} onPress={() => { setPreset(p.id); setPages(p.dailyPages); void applySelection(p.id, p.dailyPages); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3.5 py-2.5 flex-row-reverse items-center justify-between">
                <View className="items-end"><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{p.titleAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">{p.descAr}</Text></View>
                <BookOpen size={15} color={theme.gold} />
              </Pressable>
            ))}
          </View>
          <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 flex-row items-center justify-between">
            <Pressable onPress={() => void applySelection(preset, pages)} style={{ backgroundColor: theme.sage }} className="rounded-xl px-3.5 py-1.5"><Text className="text-white text-xs font-bold">اعتماد {pages} ص</Text></Pressable>
            <View className="flex-row items-center gap-3">
              <Pressable onPress={() => setPages((v) => Math.max(1, v - 1))} className="w-8 h-8 rounded-xl items-center justify-center bg-black/10"><Minus size={14} color={theme.textPrimary} /></Pressable>
              <Text style={{ color: theme.textPrimary }} className="text-sm font-black">{pages} ص</Text>
              <Pressable onPress={() => setPages((v) => Math.min(40, v + 1))} className="w-8 h-8 rounded-xl items-center justify-center bg-black/10"><Plus size={14} color={theme.textPrimary} /></Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
