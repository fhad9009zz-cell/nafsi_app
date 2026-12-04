import React, { createContext, useContext, useState, ReactNode } from 'react';
import { ColorPalette, darkColors, lightColors } from './colors';
import { typography } from './typography';

interface ThemeContextType {
  isDark: boolean;
  colors: ColorPalette;
  typography: typeof typography;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState<boolean>(true);

  const toggleTheme = (): void => {
    setIsDark((prev) => !prev);
  };

  const value: ThemeContextType = {
    isDark,
    colors: isDark ? darkColors : lightColors,
    typography,
    toggleTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
