import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Pressable } from 'react-native';
import { useTheme } from '../theme';
import { useNavigation } from '../navigation/NavigationContext';
import { ScreenName } from '../navigation/types';

interface MenuItem {
  key: ScreenName;
  label: string;
  icon: string;
  highlight?: boolean;
}

const MENU_ITEMS: MenuItem[] = [
  { key: 'Home', label: 'نَفْسِي • الرئيسية وهدي اليوم', icon: '✦', highlight: true },
  { key: 'NafsiJourney', label: 'رحلة الأيام والأسابيع', icon: '❖' },
  { key: 'Scenes', label: 'واحة السكينة والطمأنينة', icon: '◈' },
  { key: 'Quran', label: 'القرآن الكريم والتدبر', icon: '✦' },
  { key: 'Prophets', label: 'مواقف الأنبياء والصحابة', icon: '❖' },
  { key: 'Sunan', label: 'السنن والسنن المهجورة', icon: '◈' },
  { key: 'DailyWird', label: 'الورد اليومي والتسبيح بالأنامل', icon: '✦' },
  { key: 'Favorites', label: 'المفضلة والمحفوظات', icon: '❖' },
  { key: 'Community', label: 'مجلس الفوائد وخدمة المطورين', icon: '✦' },
  { key: 'Settings', label: 'الإعدادات والتوثيق', icon: '◈' },
];

export const Drawer: React.FC = () => {
  const { colors } = useTheme();
  const { isDrawerOpen, closeDrawer, currentScreen, navigate } = useNavigation();

  return (
    <Modal visible={isDrawerOpen} transparent animationType="fade" onRequestClose={closeDrawer}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={closeDrawer}>
        <Pressable style={[styles.drawerContainer, { backgroundColor: colors.surface, borderLeftColor: colors.border }]}>
          <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.brandTitle, { color: colors.primary }]}>نَفْسِي ✦</Text>
            <Text style={[styles.brandSubtitle, { color: colors.textSecondary }]}>
              تزكية النفس والسكينة على منهج الكتاب والسنة
            </Text>
          </View>
          <ScrollView style={styles.menuList} showsVerticalScrollIndicator={false}>
            {MENU_ITEMS.map((item) => {
              const isActive = currentScreen === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[
                    styles.menuItem,
                    item.highlight && !isActive && { backgroundColor: colors.surfaceCard, borderColor: colors.secondary, borderWidth: 1 },
                    isActive && { backgroundColor: colors.surfaceCard, borderColor: colors.primary, borderWidth: 1.5 },
                  ]}
                  onPress={() => navigate(item.key)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.menuIcon, { color: isActive ? colors.primary : colors.secondary }]}>
                    {item.icon}
                  </Text>
                  <Text
                    style={[
                      styles.menuLabel,
                      { color: isActive ? colors.primary : item.highlight ? colors.secondary : colors.textPrimary },
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, flexDirection: 'row', justifyContent: 'flex-start' },
  drawerContainer: { width: '82%', height: '100%', borderLeftWidth: 1.5, paddingVertical: 40, paddingHorizontal: 16 },
  drawerHeader: { paddingBottom: 20, marginBottom: 16, borderBottomWidth: 1 },
  brandTitle: { fontSize: 26, fontWeight: '700', textAlign: 'right' },
  brandSubtitle: { fontSize: 13, textAlign: 'right', marginTop: 4 },
  menuList: { flex: 1 },
  menuItem: { flexDirection: 'row-reverse', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, marginBottom: 8 },
  menuIcon: { fontSize: 18, fontWeight: '700', marginLeft: 12 },
  menuLabel: { fontSize: 15, fontWeight: '600' },
});
