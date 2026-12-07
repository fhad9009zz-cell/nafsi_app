import { Check, MapPin, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { OFFLINE_CITIES } from '@/data/cities';

interface CitySelectorModalProps {
  visible: boolean;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  onClose: () => void;
}

export function CitySelectorModal({
  visible,
  selectedCityId,
  onSelectCity,
  onClose,
}: CitySelectorModalProps) {
  const theme = useNafsiTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/55 justify-end sm:justify-center px-4 pb-6 pt-12">
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="w-full max-w-md self-center rounded-3xl border overflow-hidden max-h-[80%]"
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
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-bold"
              >
                مدينة حساب المواقيت (بدون إنترنت)
              </Text>
              <MapPin size={18} color={theme.sage} />
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View className="gap-2">
              {OFFLINE_CITIES.map((city) => {
                const isSelected = city.id === selectedCityId;
                return (
                  <Pressable
                    key={city.id}
                    onPress={() => {
                      onSelectCity(city.id);
                      onClose();
                    }}
                    style={{
                      backgroundColor: isSelected
                        ? theme.sageSoftBg
                        : theme.surfaceElevated,
                      borderColor: isSelected ? theme.sage : theme.border,
                    }}
                    className="flex-row items-center justify-between rounded-2xl border px-4 py-3 active:opacity-80"
                  >
                    <View className="w-6 items-start">
                      {isSelected ? (
                        <Check size={16} color={theme.sage} />
                      ) : null}
                    </View>

                    <View className="items-end">
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-sm font-bold"
                      >
                        {city.nameAr}
                      </Text>
                      <Text
                        style={{ color: theme.textMuted }}
                        className="text-[11px]"
                      >
                        {city.countryAr}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
