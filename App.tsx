import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { configureRTL } from './src/utils/rtl';
import { ThemeProvider, useTheme } from './src/theme';
import { NavigationProvider, useNavigation } from './src/navigation/NavigationContext';
import { ScreenName } from './src/navigation/types';
import { Header } from './src/components/Header';
import { Drawer } from './src/components/Drawer';
import { SplashEntry } from './src/components/SplashEntry';
import { HomeScreen } from './src/screens/HomeScreen';
import { NafsiJourneyScreen } from './src/screens/NafsiJourneyScreen';
import { ScenesScreen } from './src/screens/ScenesScreen';
import { QuranScreen } from './src/screens/QuranScreen';
import { ProphetsScreen } from './src/screens/ProphetsScreen';
import { SunanScreen } from './src/screens/SunanScreen';
import { DailyWirdScreen } from './src/screens/DailyWirdScreen';
import { FavoritesScreen } from './src/screens/FavoritesScreen';
import { CommunityScreen } from './src/screens/CommunityScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

const SCREEN_TITLES: Record<ScreenName, string> = {
  Home: 'نَفْسِي ✦',
  NafsiJourney: 'رحلة الأيام والأسابيع ❖',
  Scenes: 'واحة السكينة والطمأنينة',
  Quran: 'القرآن الكريم والتدبر',
  Prophets: 'مواقف الأنبياء والصحابة',
  Sunan: 'السنن المهجورة',
  DailyWird: 'الورد والتسبيح بالأنامل',
  Favorites: 'المفضلة والمحفوظات',
  Community: 'مجلس الفوائد والدعم',
  Settings: 'الإعدادات والتوثيق',
};

const MainNavigator: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { currentScreen } = useNavigation();
  const [showSplash, setShowSplash] = useState<boolean>(true);

  const renderScreen = (): React.ReactElement => {
    switch (currentScreen) {
      case 'Home': return <HomeScreen />;
      case 'NafsiJourney': return <NafsiJourneyScreen />;
      case 'Scenes': return <ScenesScreen />;
      case 'Quran': return <QuranScreen />;
      case 'Prophets': return <ProphetsScreen />;
      case 'Sunan': return <SunanScreen />;
      case 'DailyWird': return <DailyWirdScreen />;
      case 'Favorites': return <FavoritesScreen />;
      case 'Community': return <CommunityScreen />;
      case 'Settings': return <SettingsScreen />;
      default: return <HomeScreen />;
    }
  };

  const safeTopPadding = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, paddingTop: safeTopPadding }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Header title={SCREEN_TITLES[currentScreen]} />
      <View style={[styles.body, { backgroundColor: colors.background }]}>{renderScreen()}</View>
      <Drawer />
      {showSplash && <SplashEntry onFinish={() => setShowSplash(false)} />}
    </View>
  );
};

export default function App(): React.JSX.Element {
  useEffect(() => {
    configureRTL();
  }, []);

  return (
    <ThemeProvider>
      <NavigationProvider>
        <MainNavigator />
      </NavigationProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { flex: 1 },
});
