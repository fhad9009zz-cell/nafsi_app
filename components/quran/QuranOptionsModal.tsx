import { BookOpen, Calendar, Compass, Minus, Palette, Plus, Sparkles, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';

interface QuranOptionsModalProps {
  visible: boolean; paperSurface: string; inkColor: string; mutedInk: string; borderCol: string;
  accentSage: string; accentGold: string; fontSize: number; onChangeFontSize: (next: number) => void;
  tajweedEnabled: boolean; onToggleTajweed: () => void;
  thematicEnabled: boolean; onToggleThematic: () => void;
  isHifzMasked: boolean; onCycleHifzMask: () => void;
  isolateSurah: boolean; onToggleIsolateSurah: () => void;
  viewModeLabel: string; onCycleViewMode: () => void;
  onOpenTajweedGuide: () => void; onOpenThemes: () => void;
  onOpenWirdPlanner: () => void; onOpenTajweedJourney: () => void; onClose: () => void;
}

function OptionSwitchRow({ label, hint, value, onChange, surface, border, ink, muted, accent }: {
  label: string; hint: string; value: boolean; onChange: () => void;
  surface: string; border: string; ink: string; muted: string; accent: string;
}) {
  return (
    <View style={{ backgroundColor: surface, borderColor: border }} className="rounded-2xl border px-3.5 py-3 flex-row items-center justify-between gap-3">
      <Switch value={value} onValueChange={onChange} trackColor={{ false: border, true: accent }} />
      <View className="flex-1 items-end">
        <Text style={{ color: ink }} className="text-xs font-bold text-right">{label}</Text>
        <Text style={{ color: muted }} className="text-[10px] text-right mt-0.5">{hint}</Text>
      </View>
    </View>
  );
}

export function QuranOptionsModal(p: QuranOptionsModalProps) {
  return (
    <Modal visible={p.visible} transparent animationType="slide" onRequestClose={p.onClose}>
      <View className="flex-1 bg-black/55 justify-end pt-14">
        <View style={{ backgroundColor: p.paperSurface, borderTopColor: p.borderCol }} className="rounded-t-3xl border-t max-h-[88%] overflow-hidden">
          <View style={{ borderBottomColor: p.borderCol }} className="flex-row items-center justify-between px-5 py-3.5 border-b">
            <Pressable onPress={p.onClose} style={{ backgroundColor: 'rgba(128,128,128,0.14)' }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={p.inkColor} /></Pressable>
            <Text style={{ color: p.inkColor }} className="text-sm font-black">إعدادات وخيارات المصحف</Text>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 10 }} showsVerticalScrollIndicator={false}>
            <OptionSwitchRow label="تلوين أحكام التجويد" hint="إظهار أو إخفاء ألوان الغنة والمدود والقلقلة" value={p.tajweedEnabled} onChange={p.onToggleTajweed} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
            <OptionSwitchRow label="التلوين الموضوعي للآيات (6 محاور)" hint="تظليل هادئ حسب موضوع الآية (العقيدة، القصص، الدعاء...)" value={p.thematicEnabled} onChange={p.onToggleThematic} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />
            <OptionSwitchRow label="وضع التسميع والحفظ" hint="تغطية الكلمات لاختبار حفظك بالضغط عليها" value={p.isHifzMasked} onChange={p.onCycleHifzMask} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
            <OptionSwitchRow label="عرض السورة كاملة بمفردها" hint="التبديل بين عرض صفحة المصحف وعرض سورة مستقلة" value={p.isolateSurah} onChange={p.onToggleIsolateSurah} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />

            <View style={{ borderColor: p.borderCol }} className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Pressable onPress={() => p.onChangeFontSize(p.fontSize - 2)} style={{ borderColor: p.borderCol }} className="w-8 h-8 rounded-xl border items-center justify-center"><Minus size={14} color={p.inkColor} /></Pressable>
                <Text style={{ color: p.inkColor }} className="text-xs font-black px-1">{p.fontSize}</Text>
                <Pressable onPress={() => p.onChangeFontSize(p.fontSize + 2)} style={{ borderColor: p.borderCol }} className="w-8 h-8 rounded-xl border items-center justify-center"><Plus size={14} color={p.inkColor} /></Pressable>
              </View>
              <Text style={{ color: p.inkColor }} className="text-xs font-bold">حجم خط المصحف</Text>
            </View>

            <View className="flex-row-reverse gap-2 pt-1">
              <Pressable onPress={p.onCycleViewMode} style={{ borderColor: p.borderCol }} className="flex-1 rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><BookOpen size={14} color={p.accentGold} /><Text style={{ color: p.inkColor }} className="text-xs font-bold">العرض: {p.viewModeLabel}</Text></Pressable>
              <Pressable onPress={() => { p.onClose(); p.onOpenThemes(); }} style={{ borderColor: p.borderCol }} className="flex-1 rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><Palette size={14} color={p.accentGold} /><Text style={{ color: p.inkColor }} className="text-xs font-bold">ألوان الصفحة</Text></Pressable>
            </View>

            <View className="flex-row-reverse gap-2">
              <Pressable onPress={() => { p.onClose(); p.onOpenTajweedGuide(); }} style={{ borderColor: p.accentSage }} className="flex-1 rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><Sparkles size={14} color={p.accentSage} /><Text style={{ color: p.accentSage }} className="text-xs font-bold">دليل ألوان التجويد</Text></Pressable>
              <Pressable onPress={() => { p.onClose(); p.onOpenWirdPlanner(); }} style={{ borderColor: p.accentGold }} className="flex-1 rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><Calendar size={14} color={p.accentGold} /><Text style={{ color: p.accentGold }} className="text-xs font-bold">خطة الورد والمراجعة</Text></Pressable>
            </View>

            <Pressable onPress={() => { p.onClose(); p.onOpenTajweedJourney(); }} style={{ backgroundColor: p.accentSage }} className="rounded-2xl py-3 px-4 flex-row-reverse items-center justify-center gap-2 mt-1">
              <Compass size={15} color="#FFFFFF" />
              <Text className="text-white text-xs font-black">الانتقال إلى رحلة القارئ المتقن (التجويد)</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
