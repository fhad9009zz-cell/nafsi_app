import { X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import type { NafsiThemePalette } from '@/constants/theme';
import { MAJLIS_CREATE_TEMPLATES } from '@/data/majalisCompetitionsData';

interface Props {
  visible: boolean;
  title: string;
  topic: string;
  category: 'quran' | 'quiz' | 'family';
  theme: NafsiThemePalette;
  onChangeTitle: (v: string) => void;
  onChangeTopic: (v: string) => void;
  onChangeCategory: (c: 'quran' | 'quiz' | 'family') => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function CreateMajlisModal(p: Props) {
  const { theme } = p;
  return (
    <Modal visible={p.visible} transparent animationType="slide" onRequestClose={p.onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View style={{ backgroundColor: theme.surface, borderTopColor: theme.border }} className="rounded-t-3xl border-t p-5 gap-3">
          <View className="flex-row items-center justify-between gap-2 mb-1">
            <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right flex-1">إنشاء مجلس صحبة ومسابقات</Text>
            <Pressable onPress={p.onClose} style={{ minWidth: 36, minHeight: 36 }} className="items-center justify-center"><X size={20} color={theme.textPrimary} /></Pressable>
          </View>
          <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">اختر قالباً جاهزاً أو اكتب عنواناً هادئاً (المجالس مخصصة للتنافس العلمي دون محادثات حرة):</Text>
          <View className="flex-row-reverse flex-wrap gap-1.5">
            {MAJLIS_CREATE_TEMPLATES.map((tpl) => (
              <Pressable key={tpl.titleAr} onPress={() => { p.onChangeTitle(tpl.titleAr); p.onChangeTopic(tpl.topicAr); p.onChangeCategory(tpl.category); }}
                style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-xl border px-2.5 py-1.5">
                <Text style={{ color: theme.gold }} className="text-[10px] font-bold">{tpl.titleAr}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={p.title} onChangeText={p.onChangeTitle} placeholder="اسم المجلس..." placeholderTextColor={theme.textMuted} maxLength={45}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary, minHeight: 44 }} className="rounded-2xl border px-3.5 py-2.5 text-xs text-right" />
          <TextInput value={p.topic} onChangeText={p.onChangeTopic} placeholder="هدف المسابقة أو التدارس..." placeholderTextColor={theme.textMuted} maxLength={80}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary, minHeight: 44 }} className="rounded-2xl border px-3.5 py-2.5 text-xs text-right" />
          <View className="flex-row gap-2">
            {([{ id: 'quran', label: 'قرآن وتلاوة' }, { id: 'quiz', label: 'مسابقات' }, { id: 'family', label: 'عائلة' }] as const).map((c) => (
              <Pressable key={c.id} onPress={() => p.onChangeCategory(c.id)} style={{ backgroundColor: p.category === c.id ? theme.sage : theme.surfaceElevated, minHeight: 40 }} className="flex-1 rounded-xl py-2.5 items-center justify-center">
                <Text style={{ color: p.category === c.id ? '#FFFFFF' : theme.textPrimary }} className="text-xs font-bold">{c.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={p.onSubmit} style={{ backgroundColor: theme.sage, minHeight: 46 }} className="rounded-2xl py-3 items-center justify-center mt-1">
            <Text className="text-white text-sm font-bold">فتح مجلس الصحبة والانضمام</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
