export type ScreenName =
  | 'Home'
  | 'DailyWird'
  | 'Prophets'
  | 'Sunan'
  | 'Modesty'
  | 'Tahseen'
  | 'Sleep'
  | 'Arena'
  | 'Favorites'
  | 'Settings'
  | 'Community';

export interface NavigationContextType {
  currentScreen: ScreenName;
  navigate: (screen: ScreenName) => void;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
}
