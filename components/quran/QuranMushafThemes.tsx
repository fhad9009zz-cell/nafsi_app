import { Check } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import type { MushafThemeMode } from '@/types/quran';

export interface MushafThemePreset {
  id: MushafThemeMode;
  label: string;
  desc: string;
  isDark: boolean;
  paperBg: string;
  frameBg: string;
  paperSurface: string;
  inkColor: string;
  mutedInk: string;
  borderCol: string;
  accentSage: string;
  accentGold: string;
}

export const MUSHAF_THEMES_LIST: MushafThemePreset[] = [
  {
    id: 'ivory_day',
    label: 'عاجي كلاسيكي',
    desc: 'ورق كريمي دافئ وخط فحمي',
    isDark: false,
    paperBg: '#FBF8F1',
    frameBg: '#FCF9F3',
    paperSurface: '#F3EDE0',
    inkColor: '#1C242B',
    mutedInk: '#64707C',
    borderCol: '#E3DAC6',
    accentSage: '#5E8C72',
    accentGold: '#B8924A',
  },
  {
    id: 'white_blue',
    label: 'أبيض وخط أزرق',
    desc: 'ورق أبيض نقي وخط أزرق واضح',
    isDark: false,
    paperBg: '#FFFFFF',
    frameBg: '#FFFFFF',
    paperSurface: '#EFF6FF',
    inkColor: '#0F3D7A',
    mutedInk: '#4B6B94',
    borderCol: '#CBD5E1',
    accentSage: '#1D4ED8',
    accentGold: '#2563EB',
  },
  {
    id: 'madinah_cream',
    label: 'مصحف المدينة الدافئ',
    desc: 'ورق صفراء هادئة وخط بني عتيق',
    isDark: false,
    paperBg: '#F7EED7',
    frameBg: '#FAF3E0',
    paperSurface: '#EDE0C2',
    inkColor: '#2C1E12',
    mutedInk: '#78624D',
    borderCol: '#DECBA4',
    accentSage: '#7C5D2E',
    accentGold: '#A67C2E',
  },
  {
    id: 'mint_calm',
    label: 'ورقي زمردي هادئ',
    desc: 'خلفية نعناعية لطيفة وخط أخضر داكن',
    isDark: false,
    paperBg: '#F1F8F4',
    frameBg: '#F6FBF8',
    paperSurface: '#E1EFE7',
    inkColor: '#133A2A',
    mutedInk: '#4B6E5E',
    borderCol: '#C5DDD0',
    accentSage: '#2E7D5B',
    accentGold: '#8E7338',
  },
  {
    id: 'sky_soft',
    label: 'سماوي وخط كحلي',
    desc: 'صفحة سماوية ناعمة وخط كحلي عميق',
    isDark: false,
    paperBg: '#EFF6FF',
    frameBg: '#F5F9FF',
    paperSurface: '#DBEAFE',
    inkColor: '#1E3A8A',
    mutedInk: '#475569',
    borderCol: '#BFDBFE',
    accentSage: '#1D4ED8',
    accentGold: '#0284C7',
  },
  {
    id: 'slate_night',
    label: 'ليلي هادئ',
    desc: 'وضع القراءة الليلية المريح للعين',
    isDark: true,
    paperBg: '#14171A',
    frameBg: '#171B20',
    paperSurface: '#1D2228',
    inkColor: '#EDE8DD',
    mutedInk: '#96A0AA',
    borderCol: '#2B323A',
    accentSage: '#6EA888',
    accentGold: '#C8A45D',
  },
  {
    id: 'emerald_night',
    label: 'ليلي زمردي ذهبي',
    desc: 'عمق زمردي ليلي وخط عاجي دافئ',
    isDark: true,
    paperBg: '#071611',
    frameBg: '#0B1F18',
    paperSurface: '#112B22',
    inkColor: '#F3E7C9',
    mutedInk: '#8DB3A4',
    borderCol: '#1C3D31',
    accentSage: '#34D399',
    accentGold: '#EAB308',
  },
  {
    id: 'amoled_gold',
    label: 'أسود AMOLED وخط أبيض',
    desc: 'سواد عميق موفر للبطارية وخط ناصع',
    isDark: true,
    paperBg: '#05070A',
    frameBg: '#090C11',
    paperSurface: '#11161F',
    inkColor: '#F8FAFC',
    mutedInk: '#94A3B8',
    borderCol: '#1E293B',
    accentSage: '#38BDF8',
    accentGold: '#F5C451',
  },
];

export function getMushafThemePreset(id: string): MushafThemePreset {
  return MUSHAF_THEMES_LIST.find((t) => t.id === id) ?? MUSHAF_THEMES_LIST[0];
}

interface QuranThemePickerModalProps {
  visible: boolean;
  activeTheme: MushafThemePreset;
  onSelectTheme: (id: MushafThemeMode) => void;
  onClose: () => void;
}

export function QuranThemePickerModal({
  visible,
  activeTheme,
  onSelectTheme,
  onClose,
}: QuranThemePickerModalProps) {
  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.52)', justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <Pressable
          style={{
            backgroundColor: activeTheme.paperBg,
            borderTopColor: activeTheme.borderCol,
            borderTopWidth: 1.5,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 18,
            maxHeight: '76%',
          }}
          onPress={(e) => e.stopPropagation()}
        >
          <View className="flex-row items-center justify-between mb-3">
            <Pressable
              onPress={onClose}
              style={{ backgroundColor: activeTheme.paperSurface }}
              className="rounded-xl px-3 py-1.5"
            >
              <Text style={{ color: activeTheme.inkColor }} className="text-xs font-bold">
                إغلاق
              </Text>
            </Pressable>
            <Text style={{ color: activeTheme.inkColor }} className="text-base font-bold">
              أنماط وألوان المصحف
            </Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
          >
            {MUSHAF_THEMES_LIST.map((preset) => {
              const selected = preset.id === activeTheme.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    onSelectTheme(preset.id);
                    onClose();
                  }}
                  style={{
                    backgroundColor: preset.paperBg,
                    borderColor: selected ? preset.accentGold : preset.borderCol,
                    borderWidth: selected ? 2 : 1.2,
                  }}
                  className="rounded-2xl px-3.5 py-3 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-2">
                    {selected ? (
                      <View
                        style={{ backgroundColor: preset.accentGold }}
                        className="w-6 h-6 rounded-full items-center justify-center"
                      >
                        <Check size={14} color={preset.isDark ? '#05070A' : '#FFFFFF'} />
                      </View>
                    ) : (
                      <View
                        style={{ borderColor: preset.borderCol }}
                        className="w-6 h-6 rounded-full border"
                      />
                    )}
                    <View
                      style={{
                        backgroundColor: preset.paperSurface,
                        borderColor: preset.borderCol,
                      }}
                      className="rounded-xl border px-2.5 py-1"
                    >
                      <Text
                        style={{ color: preset.inkColor, fontFamily: 'UthmanicHafs' }}
                        className="text-sm"
                      >
                        بِسْمِ اللَّهِ
                      </Text>
                    </View>
                  </View>

                  <View className="items-end flex-1 ml-3">
                    <Text
                      style={{ color: preset.inkColor }}
                      className="text-sm font-bold text-right"
                    >
                      {preset.label}
                    </Text>
                    <Text
                      style={{ color: preset.mutedInk }}
                      className="text-[11px] text-right mt-0.5"
                    >
                      {preset.desc}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
