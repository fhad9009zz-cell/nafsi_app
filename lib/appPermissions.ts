import * as LocalAuthentication from 'expo-local-authentication';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type PermissionKind = 'notifications' | 'location_once' | 'biometric';

export interface PermissionCheckResult {
  granted: boolean;
  canAskAgain: boolean;
  messageAr: string;
}

export async function requestJustInTimePermission(
  kind: PermissionKind
): Promise<PermissionCheckResult> {
  if (kind === 'notifications') {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) {
      return { granted: true, canAskAgain: true, messageAr: 'تنبيهات الأذان والأذكار مفعّلة.' };
    }
    const req = await Notifications.requestPermissionsAsync();
    return {
      granted: req.granted,
      canAskAgain: req.canAskAgain,
      messageAr: req.granted ? 'تم تفعيل تنبيهات الصلاة والأوراد.' : 'يمكنك تفعيل التنبيهات من إعدادات الجهاز لاحقاً.',
    };
  }

  if (kind === 'location_once') {
    const cur = await Location.getForegroundPermissionsAsync();
    if (cur.granted) {
      return { granted: true, canAskAgain: true, messageAr: 'إذن الموقع التقريبي جاهز.' };
    }
    const req = await Location.requestForegroundPermissionsAsync();
    return {
      granted: req.granted,
      canAskAgain: req.canAskAgain,
      messageAr: req.granted ? 'تم السماح بالموقع لحساب المواقيت.' : 'يمكنك اختيار مدينتك يدوياً دون أي صلاحية موقع.',
    };
  }

  if (Platform.OS === 'web') {
    return { granted: false, canAskAgain: false, messageAr: 'القفل الحيوي متاح على الجوال.' };
  }
  const hasHw = await LocalAuthentication.hasHardwareAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  return {
    granted: hasHw && enrolled,
    canAskAgain: hasHw,
    messageAr: hasHw && enrolled ? 'القفل بالبصمة جاهز.' : 'فعّل البصمة أو رمز القفل في الجهاز أولاً.',
  };
}
