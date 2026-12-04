import React, { createContext, useContext, useState, ReactNode } from 'react';
import { ScreenName, NavigationContextType } from './types';

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('Home');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  const navigate = (screen: ScreenName): void => {
    setCurrentScreen(screen);
    setIsDrawerOpen(false);
  };

  const openDrawer = (): void => setIsDrawerOpen(true);
  const closeDrawer = (): void => setIsDrawerOpen(false);
  const toggleDrawer = (): void => setIsDrawerOpen((prev) => !prev);

  const value: NavigationContextType = {
    currentScreen,
    navigate,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    toggleDrawer,
  };

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
};

export const useNavigation = (): NavigationContextType => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
