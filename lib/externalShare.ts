import { Linking, Platform, Share } from 'react-native';
import { useNafsiStore } from '@/store/useNafsiStore';

const ANDROID_PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=app.nafsi.serenity';
// يُضاف معرّف App Store الرقمي في المرحلة 20 عند إنشاء سجل التطبيق على App Store Connect
const IOS_APP_STORE_URL = '';

export function getStoreShareUrl(): string {
  if (Platform.OS === 'ios' && IOS_APP_STORE_URL) return IOS_APP_STORE_URL;
  return ANDROID_PLAY_STORE_URL;
}

export interface ExternalShareResult {
  shared: boolean;
  channel: 'native_share' | 'whatsapp' | 'cancelled';
}

async function runNativeShareAsync(titleAr: string, messageAr: string): Promise<ExternalShareResult> {
  const res = await Share.share({ title: titleAr, message: messageAr });
  if (res.action === Share.dismissedAction) {
    return { shared: false, channel: 'cancelled' };
  }
  return { shared: true, channel: 'native_share' };
}

export async function shareAppReferralAsync(customIntroAr?: string): Promise<ExternalShareResult> {
  const url = getStoreShareUrl();
  const intro = customIntroAr?.trim() ||
    'أنصحك بتطبيق «صحبة القرآن» للقرآن الكريم والأذان والأذكار الموثقة والتزكية اليومية، خالٍ من الإعلانات:';
  const message = `${intro}\n${url}`;

  try {
    const result = await runNativeShareAsync('الدال على الخير كفاعله', message);
    if (result.shared) {
      useNafsiStore.getState().recordShareGood();
    }
    return result;
  } catch {
    return { shared: false, channel: 'cancelled' };
  }
}

export async function shareWirdOrStreakAsync(summaryAr: string): Promise<ExternalShareResult> {
  const url = getStoreShareUrl();
  const message = `${summaryAr.trim()}\n\nشاركني الهمة في تطبيق «صحبة القرآن»:\n${url}`;
  try {
    const result = await runNativeShareAsync('مشاركة إنجاز في صحبة القرآن', message);
    if (result.shared) {
      useNafsiStore.getState().recordShareGood();
    }
    return result;
  } catch {
    return { shared: false, channel: 'cancelled' };
  }
}

export async function shareMajlisInviteAsync(
  roomCode: string,
  modeLabelAr: string,
  preferWhatsApp = false
): Promise<ExternalShareResult> {
  const cleanCode = roomCode.trim();
  const url = getStoreShareUrl();
  const message =
    `أدعوك إلى مجلس تدارس وتنافس نافع (${modeLabelAr}) في تطبيق «صحبة القرآن».\n` +
    `رمز الغرفة: ${cleanCode}\n${url}`;

  if (preferWhatsApp) {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    try {
      const canOpen = await Linking.canOpenURL(waUrl);
      if (canOpen) {
        await Linking.openURL(waUrl);
        useNafsiStore.getState().recordShareGood();
        return { shared: true, channel: 'whatsapp' };
      }
    } catch {
      // الرجوع للمشاركة الافتراضية عند تعذر فتح واتساب
    }
  }

  try {
    const result = await runNativeShareAsync('دعوة مجلس علم في صحبة القرآن', message);
    if (result.shared) {
      useNafsiStore.getState().recordShareGood();
    }
    return result;
  } catch {
    return { shared: false, channel: 'cancelled' };
  }
}
