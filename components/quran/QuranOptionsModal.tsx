import { BookOpen, Calendar, Compass, Minus, Palette, Plus, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { THEMATIC_SCHEME_GUIDE } from '@/lib/quranThemesDb';
import type { ThematicColorScheme } from '@/types/quran';

interface QuranOptionsModalProps {
  visible: boolean; paperSurface: string; inkColor: string; mutedInk: string; borderCol: string;
  accentSage: string; accentGold: string; fontSize: number; onChangeFontSize: (next: number) => void;
  tajweedEnabled: boolean; onToggleTajweed: () => void;
  thematicEnabled: boolean; onToggleThematic: () => void;
  thematicScheme?: ThematicColorScheme;
  onSelectThematicScheme?: (scheme: ThematicColorScheme) => void;
  isHifzMasked: boolean; onCycleHifzMask: () => void;
  isolateSurah: boolean; onToggleIsolateSurah: () => void;
  viewModeLabel: string; onCycleViewMode: () => void;
  onOpenTajweedGuide: () => void; onOpenThemes: () => void;
  onOpenWirdPlanner: () => void; onOpenTajweedJourney: () => void; onClose: () => void;
  hideQuickTools: boolean; onToggleHideQuickTools: () => void;
  hidePlayerBar: boolean; onToggleHidePlayerBar: () => void;
  hideBottomNav: boolean; onToggleHideBottomNav: () => void;
  hideWaqfFooter: boolean; onToggleHideWaqfFooter: () => void;
  onSetAllBarsHidden: (h: boolean) => void; onEnterImmersive: () => void;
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
            <OptionSwitchRow label="التلوين الموضوعي للآيات (3 أنماط)" hint="فعّل المقارنة واختر المنهج الأنسب لتدبرك دون تغيير رسم المصحف" value={p.thematicEnabled} onChange={p.onToggleThematic} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />
            <View style={{ borderColor: p.borderCol }} className="rounded-2xl border p-3 gap-2">
              <Text style={{ color: p.accentGold }} className="text-[11px] font-black text-right">بطاقة مقارنة وتوضيح أنماط التلوين الموضوعي الثلاثة:</Text>
              {THEMATIC_SCHEME_GUIDE.map((g) => {
                const isSelected = p.thematicScheme === g.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      p.onSelectThematicScheme?.(g.id as ThematicColorScheme);
                      if (!p.thematicEnabled) p.onToggleThematic();
                    }}
                    style={{
                      borderColor: isSelected ? p.accentGold : p.borderCol,
                      backgroundColor: isSelected ? 'rgba(184, 146, 74, 0.12)' : 'transparent',
                    }}
                    className="rounded-xl border p-2.5 gap-1"
                  >
                    <View className="flex-row-reverse items-center justify-between gap-2">
                      <Text style={{ color: isSelected ? p.accentGold : p.inkColor }} className="text-[11px] font-black text-right">{g.titleAr}</Text>
                      {isSelected ? (
                        <View style={{ backgroundColor: p.accentGold }} className="rounded-full px-2 py-0.5">
                          <Text style={{ color: '#101413' }} className="text-[9px] font-black">المفعل الآن</Text>
                        </View>
                      ) : (
                        <Text style={{ color: p.mutedInk }} className="text-[9px] font-bold">اضغط للتفعيل</Text>
                      )}
                    </View>
                    <Text style={{ color: p.inkColor }} className="text-[10px] text-right leading-4">النطاق: {g.scopeAr}</Text>
                    <Text style={{ color: p.mutedInk }} className="text-[10px] text-right leading-4">الفرق المنهجي: {g.differenceAr}</Text>
                  </Pressable>
                );
              })}
            </View>
            <OptionSwitchRow label="وضع التسميع والحفظ" hint="تغطية الكلمات لاختبار حفظك بالضغط عليها" value={p.isHifzMasked} onChange={p.onCycleHifzMask} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
            <OptionSwitchRow label="عرض السورة كاملة بمفردها" hint="التبديل بين عرض صفحة المصحف وعرض سورة مستقلة" value={p.isolateSurah} onChange={p.onToggleIsolateSurah} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />
            <View style={{ borderColor: p.borderCol }} className="rounded-2xl border p-3 gap-2">
              <Text style={{ color: p.accentSage }} className="text-[11px] font-black text-right">توسيع مساحة المصحف والإخفاء لقراءة صافية:</Text>
              <Pressable onPress={p.onEnterImmersive} style={{ backgroundColor: p.accentGold }} className="rounded-xl py-2.5 items-center"><Text style={{ color: '#101413' }} className="text-xs font-black">وضع ملء الشاشة الكامل (إخفاء الكل الآن)</Text></Pressable>
              <OptionSwitchRow label="إخفاء شريط الأدوات السريع" hint="يخفي صف التسميع وحجم الخط السريع" value={p.hideQuickTools} onChange={p.onToggleHideQuickTools} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <OptionSwitchRow label="إخفاء شريط التلاوة الصوتي" hint="لقراءة صامتة بدون شريط القارئ" value={p.hidePlayerBar} onChange={p.onToggleHidePlayerBar} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <OptionSwitchRow label="إخفاء أزرار التنقل السفلية" hint="استخدم السحب يميناً ويساراً بدل الأزرار" value={p.hideBottomNav} onChange={p.onToggleHideBottomNav} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <OptionSwitchRow label="إخفاء علامات الوقف أسفل الصفحة" hint="يجعل كامل الصفحة للآيات الكريمة فقط" value={p.hideWaqfFooter} onChange={p.onToggleHideWaqfFooter} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <View className="flex-row-reverse gap-2"><Pressable onPress={() => p.onSetAllBarsHidden(true)} style={{ borderColor: p.borderCol }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: p.inkColor }} className="text-[11px] font-bold">إخفاء كل الزوائد</Text></Pressable><Pressable onPress={() => p.onSetAllBarsHidden(false)} style={{ borderColor: p.borderCol }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: p.accentSage }} className="text-[11px] font-bold">إظهار الكل</Text></Pressable></View>
            </View>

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
              <Pressable onPress={() => { p.onClose(); p.onOpenWirdPlanner(); }} style={{ borderColor: p.accentGold }} className="flex-1 rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><Calendar size={14} color={p.accentGold} /><Text style={{ color: p.accentGold }} className="text-xs font-bold">خطة الورد والمراجعة</Text></Pressable>
            </View>

            <Pressable onPress={() => { p.onClose(); p.onOpenTajweedJourney(); }} style={{ backgroundColor: p.accentSage }} className="rounded-2xl py-3 px-4 flex-row-reverse items-center justify-center gap-2 mt-1">
              <Compass size={15} color="#FFFFFF" />
              <Text className="text-white text-xs font-black">رحلة القارئ المتقن (خيارات الترتيل والتجويد)</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
