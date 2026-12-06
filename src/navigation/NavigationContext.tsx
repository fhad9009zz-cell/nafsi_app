import React, { createContext, useContext, useState, ReactNode } from 'react';
import { type Href, useRouter } from 'expo-router';
import { ScreenName, NavigationContextType } from './types';

const LEGACY_TO_EXPO_ROUTE: Record<ScreenName, Href> = {
  Home: '/(tabs)',
  DailyWird: '/(tabs)/explore',
  Prophets: '/(tabs)/explore',
  Sunan: '/(tabs)/explore',
  Modesty: '/(tabs)/explore',
  Tahseen: '/(tabs)/explore',
  Sleep: '/(tabs)/explore',
  Arena: '/(tabs)/majlis',
  Favorites: '/(tabs)/profile',
  Settings: '/(tabs)/profile',
  Community: '/(tabs)/support',
};

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const router = useRouter();
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('Home');

  const navigate = (screen: ScreenName): void => {
    setCurrentScreen(screen);
    router.push(LEGACY_TO_EXPO_ROUTE[screen] ?? '/(tabs)');
  };

  const noop = (): void => undefined;

  return (
    <NavigationContext.Provider
      value={{
        currentScreen,
        navigate,
        isDrawerOpen: false,
        openDrawer: noop,
        closeDrawer: noop,
        toggleDrawer: noop,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = (): NavigationContextType => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
