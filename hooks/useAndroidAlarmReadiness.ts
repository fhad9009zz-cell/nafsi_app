import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';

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
      const notifOk = isPermOk(await Notifications.getPermissionsAsync());
      setNotificationsGranted(notifOk);
      if (Platform.OS === 'android' && typeof Notifications.getExactAlarmPermissionsAsync === 'function') {
        setExactAlarmGranted(isPermOk(await Notifications.getExactAlarmPermissionsAsync()));
      }
      if (notifOk) void rescheduleIfPermittedSilentAsync().catch(() => {});
    } catch {} finally { setIsChecking(false); }
  }, []);

  useEffect(() => {
    void refreshReadiness();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void refreshReadiness(); });
    return () => sub.remove();
  }, [refreshReadiness]);

  const requestAllReadiness = useCallback(async () => {
    try {
      const notifOk = isPermOk(await Notifications.requestPermissionsAsync());
      setNotificationsGranted(notifOk);
      if (Platform.OS === 'android' && typeof Notifications.requestExactAlarmPermissionsAsync === 'function') {
        const exactOk = isPermOk(await Notifications.requestExactAlarmPermissionsAsync());
        setExactAlarmGranted(exactOk);
      }
      if (notifOk) void rescheduleIfPermittedSilentAsync().catch(() => {});
    } catch { await Linking.openSettings(); }
  }, []);

  const openBatteryOptimizationSettings = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try { await IntentLauncher.startActivityAsync('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'); }
    catch { await Linking.openSettings(); }
  }, []);

  return { notificationsGranted, exactAlarmGranted, isChecking, refreshReadiness, requestAllReadiness, openBatteryOptimizationSettings };
}
