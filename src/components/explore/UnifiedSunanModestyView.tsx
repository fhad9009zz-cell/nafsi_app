import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme';
import { SunanScreen } from '../../screens/SunanScreen';
import { ModestyScreen } from '../../screens/ModestyScreen';
import { ProphetsScreen } from '../../screens/ProphetsScreen';
import { playNafsiInteraction } from '../../services/soundEngine';

type SubSection = 'sunan' | 'modesty' | 'duas';

export const UnifiedSunanModestyView: React.FC = () => {
  const { colors, isDark } = useTheme();
  const [sub, setSub] = useState<SubSection>('sunan');

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
        }}
        className="flex-row-reverse gap-2 px-3.5 py-2.5"
      >
        {(
          [
            { key: 'sunan', label: 'السنن المهجورة' },
            { key: 'modesty', label: 'الستر وغض البصر' },
            { key: 'duas', label: 'أدعية الأنبياء' },
          ] as const
        ).map((tab) => {
          const active = sub === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => {
                void playNafsiInteraction('navigate');
                setSub(tab.key);
              }}
              activeOpacity={0.82}
              style={{
                backgroundColor: active ? colors.primary : colors.surfaceCard,
                borderColor: active ? colors.primary : colors.border,
                borderWidth: 1,
              }}
              className="flex-1 py-2 rounded-xl items-center"
            >
              <Text
                style={{
                  color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary,
                }}
                className="text-xs font-bold"
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flex: 1 }}>
        {sub === 'sunan' && <SunanScreen />}
        {sub === 'modesty' && <ModestyScreen />}
        {sub === 'duas' && <ProphetsScreen />}
      </View>
    </View>
  );
};
