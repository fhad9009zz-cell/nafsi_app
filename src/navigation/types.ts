export type ScreenName =
  | 'Home'
  | 'NafsiJourney'
  | 'Scenes'
  | 'Quran'
  | 'Prophets'
  | 'Sunan'
  | 'DailyWird'
  | 'Favorites'
  | 'Community'
  | 'Settings';

export interface NavigationContextType {
  currentScreen: ScreenName;
  navigate: (screen: ScreenName) => void;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
}
