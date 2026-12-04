import { I18nManager } from 'react-native';

export const configureRTL = (): void => {
  if (!I18nManager.isRTL) {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(true);
  }
};
