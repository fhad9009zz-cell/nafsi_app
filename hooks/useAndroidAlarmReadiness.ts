import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';
import {
  getNativeAdhanDiagnosticsAsync,
  openNativeBatterySettingsAsync,
  openNativeFullScreenSettingsAsync,
  requestNativeAdhanPermissionsAsync,
} from '@/modules/nafsi-adhan-alarm';

const isPermOk = (r: { granted?: boolean; status?: string } | null | undefined) =>
  Boolean(r && (typeof r.granted === 'boolean' ? r.granted : r.status === 'granted'));

export function useAndroidAlarmReadiness() {
  const [notificationsGranted, setNotificationsGranted] = useState(false);
  const [exactAlarmGranted, setExactAlarmGranted] = useState(Platform.OS !== 'android');
  const [batteryOptimizationIgnored, setBatteryOptimizationIgnored] = useState(Platform.OS !== 'android');
  const [fullScreenIntentGranted, setFullScreenIntentGranted] = useState(true);
  const [alarmVolume, setAlarmVolume] = useState(1);
  const [alarmMaxVolume, setAlarmMaxVolume] = useState(1);
  const [dndFilter, setDndFilter] = useState(1);
  const [alarmKitSupported, setAlarmKitSupported] = useState(false);
  const [alarmKitAuthorized, setAlarmKitAuthorized] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const refreshReadiness = useCallback(async () => {
    if (Platform.OS === 'web') { setIsChecking(false); return; }
    setIsChecking(true);
    try {
      const notifOk = isPermOk(await Notifications.getPermissionsAsync());
      let exactOk = Platform.OS !== 'android';
      if (Platform.OS === 'android' && typeof Notifications.getExactAlarmPermissionsAsync === 'function') {
        exactOk = isPermOk(await Notifications.getExactAlarmPermissionsAsync());
      }
      const diag = await getNativeAdhanDiagnosticsAsync();
      setNotificationsGranted(notifOk || diag.notificationsEnabled);
      setExactAlarmGranted(exactOk || (Platform.OS === 'android' && diag.available && diag.exactAlarmGranted));
      setBatteryOptimizationIgnored(diag.batteryOptimizationIgnored);
      setFullScreenIntentGranted(diag.fullScreenIntentGranted);
      setAlarmVolume(diag.alarmVolume);
      setAlarmMaxVolume(Math.max(1, diag.alarmMaxVolume));
      setDndFilter(diag.dndFilter);
      setAlarmKitSupported(diag.alarmKitSupported);
      setAlarmKitAuthorized(diag.alarmKitAuthorized);
      if (notifOk) void rescheduleIfPermittedSilentAsync().catch(() => {});
    } catch {} finally { setIsChecking(false); }
  }, []);

  useEffect(() => {
    void refreshReadiness();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void refreshReadiness(); });
    return () => sub.remove();
  }, [refreshReadiness]);

  const requestNotificationsOnly = useCallback(async () => {
    try {
      const resp = await Notifications.requestPermissionsAsync();
      const ok = isPermOk(resp);
      setNotificationsGranted(ok);
      if (!ok && resp && 'canAskAgain' in resp && resp.canAskAgain === false) {
        await Linking.openSettings();
      }
      await refreshReadiness();
      return ok;
    } catch { await Linking.openSettings(); return false; }
  }, [refreshReadiness]);

  const requestExactAlarmOnly = useCallback(async () => {
    try {
      if (Platform.OS === 'ios') {
        const ak = await requestNativeAdhanPermissionsAsync();
        setAlarmKitAuthorized(ak);
        await refreshReadiness();
        return ak;
      }
      if (typeof Notifications.requestExactAlarmPermissionsAsync === 'function') {
        const ok = isPermOk(await Notifications.requestExactAlarmPermissionsAsync());
        if (ok) { setExactAlarmGranted(true); await refreshReadiness(); return true; }
      }
      try {
        await IntentLauncher.startActivityAsync('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', { data: 'package:app.nafsi.serenity' });
      } catch { await Linking.openSettings(); }
      await refreshReadiness();
      return false;
    } catch { await Linking.openSettings(); return false; }
  }, [refreshReadiness]);

  const requestAllReadiness = useCallback(async () => {
    try {
      const notifOk = isPermOk(await Notifications.requestPermissionsAsync());
      setNotificationsGranted(notifOk);
      if (Platform.OS === 'android' && typeof Notifications.requestExactAlarmPermissionsAsync === 'function') {
        setExactAlarmGranted(isPermOk(await Notifications.requestExactAlarmPermissionsAsync()));
      }
      if (Platform.OS === 'ios') {
        const ak = await requestNativeAdhanPermissionsAsync();
        setAlarmKitAuthorized(ak);
      }
      await refreshReadiness();
    } catch { await Linking.openSettings(); }
  }, [refreshReadiness]);

  const openBatteryOptimizationSettings = useCallback(async () => {
    if (Platform.OS !== 'android') { await Linking.openSettings(); return; }
    const opened = await openNativeBatterySettingsAsync();
    if (!opened) {
      try { await IntentLauncher.startActivityAsync('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'); }
      catch { await Linking.openSettings(); }
    }
  }, []);

  const openFullScreenIntentSettings = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    if (!(await openNativeFullScreenSettingsAsync())) await Linking.openSettings();
  }, []);

  return {
    notificationsGranted, exactAlarmGranted, batteryOptimizationIgnored, fullScreenIntentGranted,
    alarmVolume, alarmMaxVolume, dndFilter, alarmKitSupported, alarmKitAuthorized,
    isChecking, refreshReadiness, requestAllReadiness, requestNotificationsOnly, requestExactAlarmOnly, openBatteryOptimizationSettings, openFullScreenIntentSettings,
  };
}
