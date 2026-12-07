import { Box, Check, RotateCcw, Sparkles, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import type { CharacterGender } from '@/types/phase2';

interface GlbStudioModalProps {
  visible: boolean;
  currentGlbUrl: string;
  characterGender: CharacterGender;
  onSaveGlbUrl: (url: string) => void;
  onClose: () => void;
}

const SAFE_MALE_PROMPT =
  '3D stylized character sheet of an Arab Muslim man wearing a clean white Saudi thobe, dark navy bisht with subtle gold trim, white ghutra and black iqal. Full body standing straight in A-pose. Completely smooth blank faceless head with zero eyes, zero nose, and zero mouth (strictly faceless aesthetic), smooth sleeve ends without finger details. Pixar-like 3D render style, soft studio lighting, light grey background.';

const SAFE_FEMALE_PROMPT =
  '3D stylized character sheet of a modest Arab Muslim woman wearing a loose flowing dark emerald-slate abaya with subtle gold trim and a modest draped hijab covering head and shoulders. Full body standing straight in A-pose. Completely smooth blank faceless head with zero eyes, zero nose, and zero mouth (strictly faceless aesthetic), smooth sleeve ends without finger details. Pixar-like 3D render style, soft studio lighting, light grey background.';

export function GlbStudioModal({
  visible,
  currentGlbUrl,
  characterGender,
  onSaveGlbUrl,
  onClose,
}: GlbStudioModalProps) {
  const theme = useNafsiTheme();
  const [draftUrl, setDraftUrl] = useState(currentGlbUrl);
  const [promptTab, setPromptTab] = useState<CharacterGender>(characterGender);

  useEffect(() => {
    setDraftUrl(currentGlbUrl);
    setPromptTab(characterGender);
  }, [currentGlbUrl, characterGender, visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/55 justify-end sm:justify-center px-4 pb-6 pt-12">
        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          className="w-full max-w-lg self-center rounded-3xl border overflow-hidden max-h-[86%]"
        >
          <View
            style={{ borderBottomColor: theme.border }}
            className="flex-row items-center justify-between px-5 py-4 border-b"
          >
            <Pressable
              onPress={onClose}
              style={{ backgroundColor: theme.surfaceElevated }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <X size={18} color={theme.textPrimary} />
            </Pressable>
            <View className="flex-row items-center gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-base font-bold">
                استوديو المجسم الثلاثي الأبعاد (.GLB)
              </Text>
              <Box size={18} color={theme.gold} />
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5 mb-4">
              عندما تصمم مجسمك الاحترافي عبر Imagen 4 ثم Meshy أو Tripo بصيغة .GLB،
              ارفعه على رابط عام والصقه هنا ليعمل فوراً بحركات Idle وJump وTasbeeh.
            </Text>

            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-1.5">
              رابط ملف المجسم (.glb)
            </Text>
            <TextInput
              value={draftUrl}
              onChangeText={setDraftUrl}
              placeholder="https://.../nafsi-character.glb"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
              }}
              className="rounded-2xl border px-3.5 py-3 text-xs text-left mb-4"
            />

            <View className="flex-row items-center gap-2.5 mb-5">
              <Pressable
                onPress={() => {
                  onSaveGlbUrl('');
                  onClose();
                }}
                style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                className="flex-row items-center justify-center gap-1.5 rounded-2xl border px-4 py-3 active:opacity-80"
              >
                <RotateCcw size={15} color={theme.textPrimary} />
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                  الافتراضي
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  onSaveGlbUrl(draftUrl);
                  onClose();
                }}
                style={{ backgroundColor: theme.sage }}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-3 active:opacity-85"
              >
                <Check size={16} color="#FFFFFF" />
                <Text className="text-white text-xs font-bold">تطبيق المجسم الآن</Text>
              </Pressable>
            </View>

            <View
              style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
              className="rounded-2xl border p-4"
            >
              <View className="flex-row items-center justify-between mb-2.5">
                <View className="flex-row gap-1.5">
                  <Pressable
                    onPress={() => setPromptTab('female')}
                    style={{ backgroundColor: promptTab === 'female' ? theme.gold : theme.surface }}
                    className="rounded-full px-3 py-1"
                  >
                    <Text
                      style={{ color: promptTab === 'female' ? '#FFFFFF' : theme.textPrimary }}
                      className="text-[11px] font-bold"
                    >
                      وصف الفتاة
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setPromptTab('male')}
                    style={{ backgroundColor: promptTab === 'male' ? theme.gold : theme.surface }}
                    className="rounded-full px-3 py-1"
                  >
                    <Text
                      style={{ color: promptTab === 'male' ? '#FFFFFF' : theme.textPrimary }}
                      className="text-[11px] font-bold"
                    >
                      وصف الشاب
                    </Text>
                  </Pressable>
                </View>

                <View className="flex-row items-center gap-1">
                  <Text style={{ color: theme.gold }} className="text-xs font-bold">
                    وصف Imagen 4 الشرعي
                  </Text>
                  <Sparkles size={13} color={theme.gold} />
                </View>
              </View>

              <Text style={{ color: theme.textPrimary }} className="text-[11px] leading-5" selectable>
                {promptTab === 'female' ? SAFE_FEMALE_PROMPT : SAFE_MALE_PROMPT}
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
