import { Check } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import type { NafsiThemePalette } from '@/constants/themePalettes';
import { useQuranStore } from '@/store/useQuranStore';
import type { CustomInkColorId, MushafThemeMode } from '@/types/quran';

export interface MushafThemePreset {
  id: MushafThemeMode; label: string; desc: string; isDark: boolean;
  paperBg: string; frameBg: string; paperSurface: string;
  inkColor: string; mutedInk: string; borderCol: string; accentSage: string; accentGold: string;
}

export const MUSHAF_THEMES_LIST: MushafThemePreset[] = [
  { id: 'white_black', label: 'أبيض وخط أسود ناصع', desc: 'ورق أبيض نقي وخط أسود واضح جداً', isDark: false, paperBg: '#FFFFFF', frameBg: '#FFFFFF', paperSurface: '#F3F4F6', inkColor: '#000000', mutedInk: '#4B5563', borderCol: '#D1D5DB', accentSage: '#1F2937', accentGold: '#374151' },
  { id: 'white_blue', label: 'أبيض وخط أزرق', desc: 'ورق أبيض نقي وخط أزرق واضح', isDark: false, paperBg: '#FFFFFF', frameBg: '#FFFFFF', paperSurface: '#EFF6FF', inkColor: '#0F3D7A', mutedInk: '#4B6B94', borderCol: '#CBD5E1', accentSage: '#1D4ED8', accentGold: '#2563EB' },
  { id: 'ivory_day', label: 'عاجي كلاسيكي', desc: 'ورق كريمي دافئ وخط فحمي', isDark: false, paperBg: '#FBF8F1', frameBg: '#FCF9F3', paperSurface: '#F3EDE0', inkColor: '#1C242B', mutedInk: '#64707C', borderCol: '#E3DAC6', accentSage: '#5E8C72', accentGold: '#B8924A' },
  { id: 'marble_warm', label: 'بيج رخامي ناعم', desc: 'خلفية رخامية دافئة وتباين مريح', isDark: false, paperBg: '#F9F6F0', frameBg: '#FCFBF8', paperSurface: '#EFE9DD', inkColor: '#1F2933', mutedInk: '#5B6470', borderCol: '#DFD6C5', accentSage: '#4B7E62', accentGold: '#9A7835' },
  { id: 'madinah_cream', label: 'مصحف المدينة الدافئ', desc: 'ورق صفراء هادئة وخط بني عتيق', isDark: false, paperBg: '#F7EED7', frameBg: '#FAF3E0', paperSurface: '#EDE0C2', inkColor: '#2C1E12', mutedInk: '#78624D', borderCol: '#DECBA4', accentSage: '#7C5D2E', accentGold: '#A67C2E' },
  { id: 'mint_calm', label: 'ورقي زمردي هادئ', desc: 'خلفية نعناعية لطيفة وخط أخضر داكن', isDark: false, paperBg: '#F1F8F4', frameBg: '#F6FBF8', paperSurface: '#E1EFE7', inkColor: '#133A2A', mutedInk: '#4B6E5E', borderCol: '#C5DDD0', accentSage: '#2E7D5B', accentGold: '#8E7338' },
  { id: 'olive_parchment', label: 'زيتوني هادئ', desc: 'ورق زيتوني فاتح مريح للعين', isDark: false, paperBg: '#F3F6EE', frameBg: '#F8FAF4', paperSurface: '#E5ECD9', inkColor: '#1F2E1A', mutedInk: '#55694D', borderCol: '#CAD6B8', accentSage: '#4D7C3E', accentGold: '#8F7A33' },
  { id: 'sky_soft', label: 'سماوي وخط كحلي', desc: 'صفحة سماوية ناعمة وخط كحلي عميق', isDark: false, paperBg: '#EFF6FF', frameBg: '#F5F9FF', paperSurface: '#DBEAFE', inkColor: '#1E3A8A', mutedInk: '#475569', borderCol: '#BFDBFE', accentSage: '#1D4ED8', accentGold: '#0284C7' },
  { id: 'sand_rose', label: 'ورقي دافئ لطيف', desc: 'إضاءة دافئة ناعمة للقراءة الطويلة', isDark: false, paperBg: '#FDF6F3', frameBg: '#FFF9F7', paperSurface: '#F5E5DF', inkColor: '#2B1D1B', mutedInk: '#7A5B56', borderCol: '#E6CCC4', accentSage: '#8F4F48', accentGold: '#A6783E' },
  { id: 'pink_blossom', label: 'وردي ناعم', desc: 'صفحة وردية ناعمة ومريحة للعين وخط واضح جداً', isDark: false, paperBg: '#FDF3F6', frameBg: '#FFF8FA', paperSurface: '#F7E5EB', inkColor: '#241219', mutedInk: '#6E4F5B', borderCol: '#E8CBD5', accentSage: '#A84A69', accentGold: '#A37939' },
  { id: 'slate_night', label: 'ليلي هادئ', desc: 'وضع القراءة الليلية المريح للعين', isDark: true, paperBg: '#14171A', frameBg: '#171B20', paperSurface: '#1D2228', inkColor: '#EDE8DD', mutedInk: '#96A0AA', borderCol: '#2B323A', accentSage: '#6EA888', accentGold: '#C8A45D' },
  { id: 'navy_night', label: 'ليلي كحلي ذهبي', desc: 'سماء كحلية عميقة وخط ناصع مريح', isDark: true, paperBg: '#091224', frameBg: '#0D1830', paperSurface: '#132242', inkColor: '#F1F5F9', mutedInk: '#94A3B8', borderCol: '#1E335C', accentSage: '#60A5FA', accentGold: '#E0B95A' },
  { id: 'emerald_night', label: 'ليلي زمردي ذهبي', desc: 'عمق زمردي ليلي وخط عاجي دافئ', isDark: true, paperBg: '#071611', frameBg: '#0B1F18', paperSurface: '#112B22', inkColor: '#F3E7C9', mutedInk: '#8DB3A4', borderCol: '#1C3D31', accentSage: '#34D399', accentGold: '#EAB308' },
  { id: 'obsidian_amber', label: 'ليلي فحمي عنبري', desc: 'سكون فحمي دافئ مع وهج عنبري لطيف', isDark: true, paperBg: '#0C0B0A', frameBg: '#12100E', paperSurface: '#1B1815', inkColor: '#F5ECD8', mutedInk: '#A89F91', borderCol: '#2E2822', accentSage: '#D99B4E', accentGold: '#E8B85F' },
  { id: 'amoled_gold', label: 'أسود داكن وخط أبيض', desc: 'سواد عميق موفّر للبطارية وخط ناصع', isDark: true, paperBg: '#05070A', frameBg: '#090C11', paperSurface: '#11161F', inkColor: '#F8FAFC', mutedInk: '#94A3B8', borderCol: '#1E293B', accentSage: '#38BDF8', accentGold: '#F5C451' },
];

export function getMushafThemePreset(id: string): MushafThemePreset {
  return MUSHAF_THEMES_LIST.find((t) => t.id === id) ?? MUSHAF_THEMES_LIST[2];
}
export type CustomInkId = CustomInkColorId;
export const CUSTOM_INK_COLOR_OPTIONS: readonly { id: CustomInkId; labelAr: string; hex: string | null; swatch: string }[] = [
  { id: 'auto', labelAr: 'تلقائي', hex: null, swatch: '#6E7B85' },
  { id: 'black', labelAr: 'أسود', hex: '#000000', swatch: '#000000' },
  { id: 'white', labelAr: 'أبيض', hex: '#FFFFFF', swatch: '#FFFFFF' },
  { id: 'navy', labelAr: 'كحلي', hex: '#132F5C', swatch: '#132F5C' },
  { id: 'royal_blue', labelAr: 'أزرق', hex: '#1D4ED8', swatch: '#1D4ED8' },
  { id: 'emerald', labelAr: 'زمردي', hex: '#0C4232', swatch: '#0C4232' },
  { id: 'olive', labelAr: 'زيتوني', hex: '#365314', swatch: '#365314' },
  { id: 'brown', labelAr: 'بني', hex: '#3B2614', swatch: '#3B2614' },
  { id: 'burgundy', labelAr: 'عنابي', hex: '#6B1D2F', swatch: '#6B1D2F' },
  { id: 'charcoal', labelAr: 'رمادي', hex: '#334155', swatch: '#334155' },
  { id: 'gold', labelAr: 'ذهبي', hex: '#B8860B', swatch: '#D4AF37' },
  { id: 'silver', labelAr: 'فضي', hex: '#CBD5E1', swatch: '#CBD5E1' },
];

export function resolveMushafInkColor(id: CustomInkId | undefined, fallbackInk: string): string {
  const found = CUSTOM_INK_COLOR_OPTIONS.find((x) => x.id === id);
  return found?.hex ?? fallbackInk;
}

function hexSoft(hex: string, alpha = 0.13): string {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  if (Number.isNaN(n)) return 'rgba(128,128,128,0.12)';
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function useMushafModalTheme(): NafsiThemePalette {
  const id = useQuranStore((s) => s.mushafTheme);
  const p = getMushafThemePreset(id);
  return {
    id: 'ivory_sage', labelAr: p.label, descAr: p.desc, isDark: p.isDark,
    background: p.paperBg, surface: p.frameBg, surfaceElevated: p.paperSurface, border: p.borderCol,
    textPrimary: p.inkColor, textSecondary: p.mutedInk, textMuted: p.mutedInk,
    sage: p.accentSage, sageSoftBg: hexSoft(p.accentSage, 0.14), onSage: '#FFFFFF',
    gold: p.accentGold, goldSoftBg: hexSoft(p.accentGold, 0.14), onGold: p.isDark ? '#101413' : '#FFFFFF',
    coral: p.isDark ? '#E07D6D' : '#C26D5B', coralSoftBg: p.isDark ? 'rgba(224,125,109,0.16)' : 'rgba(194,109,91,0.12)',
    sky: p.accentSage, violet: p.accentGold, tabBarBg: p.paperBg, tabBarBorder: p.borderCol,
    tabActive: p.accentSage, tabInactive: p.mutedInk, recommendedMushafTheme: p.id,
  };
}

export function QuranThemePickerModal({ visible, activeTheme, onSelectTheme, onClose }: {
  visible: boolean; activeTheme: MushafThemePreset; onSelectTheme: (id: MushafThemeMode) => void; onClose: () => void;
}) {
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.52)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable style={{ backgroundColor: activeTheme.paperBg, borderTopColor: activeTheme.borderCol, borderTopWidth: 1.5, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '78%' }} onPress={(e) => e.stopPropagation()}>
          <View className="flex-row items-center justify-between mb-3">
            <Pressable onPress={onClose} style={{ backgroundColor: activeTheme.paperSurface }} className="rounded-xl px-3 py-1.5"><Text style={{ color: activeTheme.inkColor }} className="text-xs font-bold">إغلاق</Text></Pressable>
            <Text style={{ color: activeTheme.inkColor }} className="text-base font-bold">أنماط وألوان المصحف ({MUSHAF_THEMES_LIST.length})</Text>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 12 }}>
            {MUSHAF_THEMES_LIST.map((preset) => {
              const selected = preset.id === activeTheme.id;
              return (
                <Pressable key={preset.id} onPress={() => { onSelectTheme(preset.id); onClose(); }} style={{ backgroundColor: preset.paperBg, borderColor: selected ? preset.accentGold : preset.borderCol, borderWidth: selected ? 2 : 1.2 }} className="rounded-2xl px-3.5 py-3 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    {selected ? <View style={{ backgroundColor: preset.accentGold }} className="w-6 h-6 rounded-full items-center justify-center"><Check size={14} color={preset.isDark ? '#05070A' : '#FFFFFF'} /></View> : <View style={{ borderColor: preset.borderCol }} className="w-6 h-6 rounded-full border" />}
                    <View style={{ backgroundColor: preset.paperSurface, borderColor: preset.borderCol }} className="rounded-xl border px-2.5 py-1"><Text style={{ color: preset.inkColor, fontFamily: 'UthmanicHafs' }} className="text-sm">بِسْمِ اللَّهِ</Text></View>
                  </View>
                  <View className="items-end flex-1 ml-3"><Text style={{ color: preset.inkColor }} className="text-sm font-bold text-right">{preset.label}</Text><Text style={{ color: preset.mutedInk }} className="text-[11px] text-right mt-0.5">{preset.desc}</Text></View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}