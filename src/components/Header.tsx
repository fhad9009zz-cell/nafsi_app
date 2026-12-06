import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../theme';
import { useNavigation } from '../navigation/NavigationContext';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';
import { scaleFont, scaleSize } from '../utils/responsiveScale';

interface HeaderProps {
  title: string;
  onNotificationsPress?: () => void;
  notificationsEnabled?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  onNotificationsPress,
  notificationsEnabled = true,
}) => {
  const { colors, toggleTheme, isDark } = useTheme();
  const { toggleDrawer } = useNavigation();

  const iconBoxSize = scaleSize(48);
  const menuIconSize = scaleSize(28);
  const actionIconSize = scaleSize(26);

  return (
    <View
      style={[
        styles.header,
        {
          minHeight: scaleSize(66),
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <TouchableOpacity
        onPress={() => {
          void triggerNafsiSoundAndHaptic('tap', 'tasbih');
          toggleDrawer();
        }}
        style={[styles.iconButton, { width: iconBoxSize, height: iconBoxSize }]}
        activeOpacity={0.7}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityLabel="فتح القائمة الجانبية"
      >
        <Svg width={menuIconSize} height={menuIconSize} viewBox="0 0 24 24">
          <Line x1="3.5" y1="6" x2="20.5" y2="6" stroke={colors.primary} strokeWidth="2.4" strokeLinecap="round" />
          <Line x1="3.5" y1="12" x2="20.5" y2="12" stroke={colors.primary} strokeWidth="2.4" strokeLinecap="round" />
          <Line x1="3.5" y1="18" x2="15" y2="18" stroke={colors.primary} strokeWidth="2.4" strokeLinecap="round" />
        </Svg>
      </TouchableOpacity>

      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>

      <View style={styles.rightActions}>
        {onNotificationsPress && (
          <TouchableOpacity
            onPress={() => {
              void triggerNafsiSoundAndHaptic('tap', 'morning');
              onNotificationsPress();
            }}
            style={[styles.iconButton, { width: iconBoxSize, height: iconBoxSize }]}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            accessibilityLabel="ضبط الإشعارات والتنبيهات"
          >
            <Svg width={actionIconSize} height={actionIconSize} viewBox="0 0 24 24">
              <Path
                d="M 18 8 A 6 6 0 0 0 6 8 C 6 15 3 17 3 17 L 21 17 C 21 17 18 15 18 8 Z"
                fill="none"
                stroke={colors.secondary}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Circle cx="12" cy="20.2" r="1.5" fill={colors.secondary} />
              {notificationsEnabled && <Circle cx="18.5" cy="5.5" r="2.8" fill={colors.primary} />}
            </Svg>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => {
            void triggerNafsiSoundAndHaptic('tap', isDark ? 'morning' : 'night');
            toggleTheme();
          }}
          style={[styles.iconButton, { width: iconBoxSize, height: iconBoxSize }]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
          accessibilityLabel="تبديل المظهر الليلي والنهاري"
        >
          {isDark ? (
            <Svg width={actionIconSize} height={actionIconSize} viewBox="0 0 24 24">
              <Path
                d="M 14.5 4 A 7.5 7.5 0 1 0 20 16.5 A 6 6 0 1 1 14.5 4 Z"
                fill={colors.primary}
              />
            </Svg>
          ) : (
            <Svg width={actionIconSize} height={actionIconSize} viewBox="0 0 24 24">
              <Circle cx="12" cy="12" r="4.6" fill="none" stroke={colors.primary} strokeWidth="2.2" />
              <Circle cx="12" cy="3.5" r="1.4" fill={colors.primary} />
              <Circle cx="12" cy="20.5" r="1.4" fill={colors.primary} />
              <Circle cx="3.5" cy="12" r="1.4" fill={colors.primary} />
              <Circle cx="20.5" cy="12" r="1.4" fill={colors.primary} />
            </Svg>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scaleSize(12),
    borderBottomWidth: 1,
  },
  iconButton: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleSize(4),
  },
  title: {
    fontSize: scaleFont(20),
    fontWeight: '700',
  },
});
