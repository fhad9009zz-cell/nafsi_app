import { BookOpen, Calendar, Compass, Minus, Palette, Plus, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { THEMATIC_SCHEME_GUIDE } from '@/lib/quranThemesDb';
import { CUSTOM_INK_COLOR_OPTIONS } from '@/components/quran/QuranMushafThemes';
import type { CustomInkColorId, MushafThemeMode, TajweedPaletteId, ThematicColorScheme, ThematicIntensityMode } from '@/types/quran';

interface QuranOptionsModalProps {
  visible: boolean; paperBg: string; paperSurface: string; inkColor: string; mutedInk: string; borderCol: string;
  accentSage: string; accentGold: string; fontSize: number; onChangeFontSize: (next: number) => void;
  tajweedEnabled: boolean; onToggleTajweed: () => void;
  tajweedPalette: TajweedPaletteId; onSelectTajweedPalette: (p: TajweedPaletteId) => void;
  tajweedUnderlines: boolean; onToggleTajweedUnderlines: () => void;
  customInkColor: CustomInkColorId; onSelectCustomInkColor: (c: CustomInkColorId) => void;
  isPaperDark: boolean; onSelectMushafTheme: (m: MushafThemeMode) => void;
  thematicEnabled: boolean; onToggleThematic: () => void;
  thematicScheme?: ThematicColorScheme; onSelectThematicScheme?: (scheme: ThematicColorScheme) => void;
  thematicIntensity?: ThematicIntensityMode; onSelectThematicIntensity?: (m: ThematicIntensityMode) => void;
  isHifzMasked: boolean; onCycleHifzMask: () => void;
  isolateSurah: boolean; onToggleIsolateSurah: () => void;
  viewModeLabel: string; onCycleViewMode: () => void;
  onOpenTajweedGuide: () => void; onOpenThemes: () => void;
  onOpenWirdPlanner: () => void; onOpenTajweedJourney: () => void; onClose: () => void;
  hideQuickTools: boolean; onToggleHideQuickTools: () => void;
  hidePlayerBar: boolean; onToggleHidePlayerBar: () => void;
  hideBottomNav: boolean; onToggleHideBottomNav: () => void;
  hideWaqfFooter: boolean; onToggleHideWaqfFooter: () => void;
  immersiveShowZoom: boolean; onToggleImmersiveShowZoom: () => void;
  immersiveShowAudio: boolean; onToggleImmersiveShowAudio: () => void;
  immersiveShowPageNav: boolean; onToggleImmersiveShowPageNav: () => void;
  onSetAllBarsHidden: (h: boolean) => void; onEnterImmersive: () => void;
}

function getReadableTextOnAccent(hex: string, fallback: '#FFFFFF' | '#101413'): '#FFFFFF' | '#101413' {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length < 6) return fallback;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness < 145 ? '#FFFFFF' : '#101413';
}

function OptionSwitchRow({ label, hint, value, onChange, surface, border, ink, muted, accent }: {
  label: string; hint: string; value: boolean; onChange: () => void;
  surface: string; border: string; ink: string; muted: string; accent: string;
}) {
  return (
    <View style={{ backgroundColor: surface, borderColor: border }} className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between gap-3">
      <Switch value={value} onValueChange={onChange} trackColor={{ false: border, true: accent }} />
      <View className="flex-1 items-end">
        <Text style={{ color: ink }} className="text-xs font-bold text-right">{label}</Text>
        <Text style={{ color: muted }} className="text-[10px] text-right mt-0.5">{hint}</Text>
      </View>
    </View>
  );
}

export function QuranOptionsModal(p: QuranOptionsModalProps) {
  const onGoldText = getReadableTextOnAccent(p.accentGold, p.isPaperDark ? '#101413' : '#FFFFFF');
  const onSageText = getReadableTextOnAccent(p.accentSage, '#FFFFFF');

  return (
    <Modal visible={p.visible} transparent animationType="slide" onRequestClose={p.onClose}>
      <View className="flex-1 bg-black/55 justify-end pt-14">
        <View style={{ backgroundColor: p.paperBg, borderTopColor: p.borderCol }} className="rounded-t-3xl border-t max-h-[88%] overflow-hidden">
          <View style={{ borderBottomColor: p.borderCol }} className="flex-row items-center justify-between px-5 py-3.5 border-b">
            <Pressable onPress={p.onClose} style={{ backgroundColor: 'rgba(128,128,128,0.14)' }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={p.inkColor} /></Pressable>
            <Text style={{ color: p.inkColor }} className="text-sm font-black">إعدادات وخيارات المصحف</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 10 }} showsVerticalScrollIndicator={false}>
            <View style={{ borderColor: p.accentSage }} className="rounded-2xl border p-3 gap-2">
              <OptionSwitchRow label="تلوين أحكام التجويد (المد والغنة والقلقلة)" hint="يلوّن مواضع الأحكام لتسهيل التلاوة" value={p.tajweedEnabled} onChange={p.onToggleTajweed} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <View className="flex-row-reverse gap-1.5">{([{ id: 'calm_nafsi', l: 'ألوان هادئة' }, { id: 'open_arabic', l: 'ألوان واضحة' }, { id: 'easy_quran', l: 'مصحف التجويد' }] as const).map((pal) => <Pressable key={pal.id} onPress={() => { p.onSelectTajweedPalette(pal.id); if (!p.tajweedEnabled) p.onToggleTajweed(); }} style={{ backgroundColor: p.tajweedPalette === pal.id ? p.accentSage : 'transparent', borderColor: p.tajweedPalette === pal.id ? p.accentSage : p.borderCol }} className="flex-1 rounded-xl border py-1.5 items-center"><Text style={{ color: p.tajweedPalette === pal.id ? onSageText : p.inkColor }} className="text-[10px] font-bold">{pal.l}</Text></Pressable>)}</View>
              <OptionSwitchRow label="خطوط مساعدة تحت أحكام التجويد" hint="تسطير خفيف لمواضع الأحكام" value={p.tajweedUnderlines} onChange={p.onToggleTajweedUnderlines} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />
              <Pressable onPress={() => { p.onClose(); p.onOpenTajweedGuide(); }} style={{ borderColor: p.accentGold }} className="rounded-xl border py-2 items-center"><Text style={{ color: p.accentGold }} className="text-[11px] font-black">دليل ألوان التجويد والأحكام</Text></Pressable>
            </View>
            <View style={{ borderColor: p.borderCol }} className="rounded-2xl border p-3 gap-2">
              <Text style={{ color: p.inkColor }} className="text-xs font-black text-right">لون خط المصحف (اختر بحرية في أي خلفية):</Text>
              <View className="flex-row-reverse flex-wrap gap-1.5">{CUSTOM_INK_COLOR_OPTIONS.map((c) => { const act = p.customInkColor === c.id; return <Pressable key={c.id} onPress={() => p.onSelectCustomInkColor(c.id)} style={{ borderColor: act ? p.accentGold : p.borderCol, backgroundColor: act ? 'rgba(184,146,74,0.14)' : 'transparent' }} className="rounded-xl border px-2.5 py-1.5 flex-row-reverse items-center gap-1.5"><View style={{ backgroundColor: c.swatch, borderColor: p.borderCol }} className="w-3.5 h-3.5 rounded-full border" /><Text style={{ color: act ? p.accentGold : p.inkColor }} className="text-[11px] font-bold">{c.labelAr}</Text></Pressable>; })}</View>
            </View>
            <OptionSwitchRow label="التلوين الموضوعي للآيات (٣ أنماط)" hint="اختر نمط التدبر الموضوعي دون تغيير رسم المصحف" value={p.thematicEnabled} onChange={p.onToggleThematic} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />
            <View style={{ borderColor: p.borderCol }} className="rounded-2xl border p-3 gap-2">
              <Text style={{ color: p.accentGold }} className="text-[11px] font-black text-right">درجة وضوح وشفافية التظليل الموضوعي:</Text>
              <View className="flex-row-reverse gap-1.5">{([{ id: 'auto', l: 'تلقائي' }, { id: 'soft', l: 'خفيف' }, { id: 'medium', l: 'متوسط' }, { id: 'strong', l: 'واضح' }, { id: 'deep', l: 'غامق' }] as const).map((lv) => { const act = (p.thematicIntensity ?? 'auto') === lv.id; return <Pressable key={lv.id} onPress={() => { p.onSelectThematicIntensity?.(lv.id); if (!p.thematicEnabled) p.onToggleThematic(); }} style={{ backgroundColor: act ? p.accentGold : 'transparent', borderColor: act ? p.accentGold : p.borderCol }} className="flex-1 rounded-xl border py-1.5 items-center"><Text style={{ color: act ? onGoldText : p.inkColor }} className="text-[10px] font-black">{lv.l}</Text></Pressable>; })}</View>
              <Text style={{ color: p.accentGold }} className="text-[11px] font-black text-right pt-1">مقارنة أنماط التلوين الموضوعي الثلاثة:</Text>
              {THEMATIC_SCHEME_GUIDE.map((g) => {
                const isSelected = p.thematicScheme === g.id;
                return (
                  <Pressable key={g.id} onPress={() => { p.onSelectThematicScheme?.(g.id as ThematicColorScheme); if (!p.thematicEnabled) p.onToggleThematic(); }} style={{ borderColor: isSelected ? p.accentGold : p.borderCol, backgroundColor: isSelected ? 'rgba(184, 146, 74, 0.12)' : 'transparent' }} className="rounded-xl border p-2.5 gap-1">
                    <View className="flex-row-reverse items-center justify-between gap-2"><Text style={{ color: isSelected ? p.accentGold : p.inkColor }} className="text-[11px] font-black text-right">{g.titleAr}</Text><Text style={{ color: isSelected ? p.accentGold : p.mutedInk }} className="text-[9px] font-black">{isSelected ? 'المُفعّل الآن ✓' : 'اضغط للتفعيل'}</Text></View>
                    <Text style={{ color: p.inkColor }} className="text-[10px] text-right leading-4">{g.scopeAr}</Text>
                  </Pressable>
                );
              })}
            </View>
            <OptionSwitchRow label="وضع التسميع والحفظ" hint="إخفاء الكلمات لاختبار حفظك" value={p.isHifzMasked} onChange={p.onCycleHifzMask} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
            <OptionSwitchRow label="عرض السورة كاملة بمفردها" hint="التبديل بين عرض الصفحة وعرض السورة" value={p.isolateSurah} onChange={p.onToggleIsolateSurah} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />
            <View style={{ borderColor: p.borderCol }} className="rounded-2xl border p-3 gap-2">
              <Text style={{ color: p.accentSage }} className="text-[11px] font-black text-right">تخصيص الإخفاء ووضع القراءة الصافية:</Text>
              <Pressable onPress={p.onEnterImmersive} style={{ backgroundColor: p.accentGold }} className="rounded-xl py-2.5 items-center"><Text style={{ color: onGoldText }} className="text-xs font-black">تفعيل وضع القراءة الصافية (ملء الشاشة) الآن</Text></Pressable>
              <Text style={{ color: p.mutedInk }} className="text-[10px] font-bold text-right pt-1">الأزرار التي تبقى ظاهرة أثناء الإخفاء الكامل:</Text>
              <OptionSwitchRow label="أزرار التكبير والتصغير (− / +)" hint="ضبط حجم الخط وأنت في وضع القراءة الصافية" value={p.immersiveShowZoom} onChange={p.onToggleImmersiveShowZoom} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <OptionSwitchRow label="أزرار التلاوة وتقليب الآيات (السابقة / التالية)" hint="تشغيل/إيقاف مؤقت والانتقال للآية التالية أو السابقة" value={p.immersiveShowAudio} onChange={p.onToggleImmersiveShowAudio} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentGold} />
              <OptionSwitchRow label="أزرار تقليب الصفحات (السابقة / التالية)" hint="التنقل السريع باللمس بجانب السحب" value={p.immersiveShowPageNav} onChange={p.onToggleImmersiveShowPageNav} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <Text style={{ color: p.mutedInk }} className="text-[10px] font-bold text-right pt-1">تخصيص الأشرطة في الوضع العادي:</Text>
              <OptionSwitchRow label="إخفاء شريط الأدوات السريع" hint="إخفاء أزرار التسميع والحجم العلوية" value={p.hideQuickTools} onChange={p.onToggleHideQuickTools} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <OptionSwitchRow label="إخفاء شريط التلاوة الصوتي" hint="للقراءة الصامتة دون شريط القارئ" value={p.hidePlayerBar} onChange={p.onToggleHidePlayerBar} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <OptionSwitchRow label="إخفاء أزرار التنقل السفلية" hint="الاكتفاء بالسحب يميناً ويساراً" value={p.hideBottomNav} onChange={p.onToggleHideBottomNav} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <OptionSwitchRow label="إخفاء علامات الوقف أسفل الصفحة" hint="لتصفية أسفل الصفحة للآيات فقط" value={p.hideWaqfFooter} onChange={p.onToggleHideWaqfFooter} surface={p.paperSurface} border={p.borderCol} ink={p.inkColor} muted={p.mutedInk} accent={p.accentSage} />
              <View className="flex-row-reverse gap-2"><Pressable onPress={() => p.onSetAllBarsHidden(true)} style={{ borderColor: p.borderCol }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: p.inkColor }} className="text-[11px] font-bold">إخفاء جميع الأشرطة</Text></Pressable><Pressable onPress={() => p.onSetAllBarsHidden(false)} style={{ borderColor: p.borderCol }} className="flex-1 rounded-xl border py-2 items-center"><Text style={{ color: p.accentSage }} className="text-[11px] font-bold">إظهار الكل</Text></Pressable></View>
            </View>
            <View style={{ borderColor: p.borderCol }} className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between"><View className="flex-row items-center gap-2"><Pressable onPress={() => p.onChangeFontSize(p.fontSize - 2)} style={{ borderColor: p.borderCol }} className="w-8 h-8 rounded-xl border items-center justify-center"><Minus size={14} color={p.inkColor} /></Pressable><Text style={{ color: p.inkColor }} className="text-xs font-black px-1">{p.fontSize}</Text><Pressable onPress={() => p.onChangeFontSize(p.fontSize + 2)} style={{ borderColor: p.borderCol }} className="w-8 h-8 rounded-xl border items-center justify-center"><Plus size={14} color={p.inkColor} /></Pressable></View><Text style={{ color: p.inkColor }} className="text-xs font-bold">حجم خط المصحف</Text></View>
            <View className="flex-row-reverse gap-2 pt-1"><Pressable onPress={p.onCycleViewMode} style={{ borderColor: p.borderCol }} className="flex-1 rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><BookOpen size={14} color={p.accentGold} /><Text style={{ color: p.inkColor }} className="text-xs font-bold">العرض: {p.viewModeLabel}</Text></Pressable><Pressable onPress={() => { p.onClose(); p.onOpenThemes(); }} style={{ borderColor: p.borderCol }} className="flex-1 rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><Palette size={14} color={p.accentGold} /><Text style={{ color: p.inkColor }} className="text-xs font-bold">ألوان الصفحة</Text></Pressable></View>
            <Pressable onPress={() => { p.onClose(); p.onOpenWirdPlanner(); }} style={{ borderColor: p.accentGold }} className="rounded-2xl border py-2.5 px-3 flex-row-reverse items-center justify-center gap-1.5"><Calendar size={14} color={p.accentGold} /><Text style={{ color: p.accentGold }} className="text-xs font-bold">خطة الورد والمراجعة</Text></Pressable>
            <Pressable onPress={() => { p.onClose(); p.onOpenTajweedJourney(); }} style={{ backgroundColor: p.accentSage }} className="rounded-2xl py-3 px-4 flex-row-reverse items-center justify-center gap-2 mt-1"><Compass size={15} color={onSageText} /><Text style={{ color: onSageText }} className="text-xs font-black">رحلة القارئ المتقن (التجويد والترتيل)</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}