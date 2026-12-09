import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';

const isPermOk = (r: { granted?: boolean; status?: string } | null | undefined) =>
  Boolean(r && (typeof r.granted === 'boolean' ? r.granted : r.status === 'granted'));

export function useAndroidAlarmReadiness() {
  const [notificationsGranted, setNotificationsGranted] = useState(false);
  const [exactAlarmGranted, setExactAlarmGranted] = useState(Platform.OS !== 'android');
  const [isChecking, setIsChecking] = useState(true);

  const refreshReadiness = useCallback(async () => {
    if (Platform.OS === 'web') { setIsChecking(false); return; }
    setIsChecking(true);
    try {
      setNotificationsGranted(isPermOk(await Notifications.getPermissionsAsync()));
      if (Platform.OS === 'android' && typeof Notifications.getExactAlarmPermissionsAsync === 'function') {
        setExactAlarmGranted(isPermOk(await Notifications.getExactAlarmPermissionsAsync()));
      }
    } catch { /* unsupported */ } finally { setIsChecking(false); }
  }, []);

  useEffect(() => { void refreshReadiness(); }, [refreshReadiness]);

  const requestAllReadiness = useCallback(async () => {
    try {
      setNotificationsGranted(isPermOk(await Notifications.requestPermissionsAsync()));
      if (Platform.OS === 'android' && typeof Notifications.requestExactAlarmPermissionsAsync === 'function') {
        setExactAlarmGranted(isPermOk(await Notifications.requestExactAlarmPermissionsAsync()));
      }
    } catch { await Linking.openSettings(); }
  }, []);

  const openBatteryOptimizationSettings = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try { await IntentLauncher.startActivityAsync('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'); }
    catch { await Linking.openSettings(); }
  }, []);

  return { notificationsGranted, exactAlarmGranted, isChecking, refreshReadiness, requestAllReadiness, openBatteryOptimizationSettings };
}
