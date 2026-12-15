import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';
import {
  getNativeAdhanDiagnosticsAsync,
  openNativeBatterySettingsAsync,
  openNativeFullScreenSettingsAsync,
  openNativeOverlaySettingsAsync,
  requestNativeAdhanPermissionsAsync,
} from '@/modules/nafsi-adhan-alarm';

const isPermOk = (r: { granted?: boolean; status?: string } | null | undefined) =>
  Boolean(r && (typeof r.granted === 'boolean' ? r.granted : r.status === 'granted'));

interface ReadinessSnapshot {
  nativeAvailable: boolean;
  notificationsGranted: boolean;
  exactAlarmGranted: boolean;
  batteryOptimizationIgnored: boolean;
  fullScreenIntentGranted: boolean;
  overlayGranted: boolean;
  alarmVolume: number;
  alarmMaxVolume: number;
  dndFilter: number;
  alarmKitSupported: boolean;
  alarmKitAuthorized: boolean;
}

const RESCHEDULE_COOLDOWN_MS = 12_000;
const SNAPSHOT_DEDUPE_MS = 350;

let inflightReschedulePromise: Promise<number> | null = null;
let pendingForceReschedule = false;
let lastRescheduleAtMs = 0;

let inflightSnapshotPromise: Promise<ReadinessSnapshot> | null = null;
let lastSnapshot: ReadinessSnapshot | null = null;
let lastSnapshotAtMs = 0;

export function markSilentRescheduleRecentlyTriggered(): void {
  lastRescheduleAtMs = Date.now();
}

export function runSingleFlightSilentReschedule(force = false): Promise<number> {
  if (Platform.OS === 'web') return Promise.resolve(0);
  if (inflightReschedulePromise) {
    if (force) pendingForceReschedule = true;
    return inflightReschedulePromise;
  }
  const now = Date.now();
  if (!force && now - lastRescheduleAtMs < RESCHEDULE_COOLDOWN_MS) {
    return Promise.resolve(0);
  }
  lastRescheduleAtMs = now;
  inflightReschedulePromise = (async () => {
    let count = 0;
    try {
      count = await rescheduleIfPermittedSilentAsync();
    } catch {
      count = 0;
    } finally {
      lastRescheduleAtMs = Date.now();
      inflightReschedulePromise = null;
    }
    if (pendingForceReschedule) {
      pendingForceReschedule = false;
      return runSingleFlightSilentReschedule(true);
    }
    return count;
  })();
  return inflightReschedulePromise;
}

async function fetchSharedReadinessSnapshot(forceFresh = false): Promise<ReadinessSnapshot> {
  if (!forceFresh && lastSnapshot && Date.now() - lastSnapshotAtMs < SNAPSHOT_DEDUPE_MS) {
    return lastSnapshot;
  }
  if (inflightSnapshotPromise) return inflightSnapshotPromise;
  inflightSnapshotPromise = (async () => {
    const notifOk = isPermOk(await Notifications.getPermissionsAsync());
    let exactOk = Platform.OS !== 'android';
    if (Platform.OS === 'android' && typeof Notifications.getExactAlarmPermissionsAsync === 'function') {
      exactOk = isPermOk(await Notifications.getExactAlarmPermissionsAsync());
    }
    const diag = await getNativeAdhanDiagnosticsAsync();
    const snap: ReadinessSnapshot = {
      nativeAvailable: diag.available,
      notificationsGranted: notifOk || diag.notificationsEnabled,
      exactAlarmGranted: exactOk || (Platform.OS === 'android' && diag.available && diag.exactAlarmGranted),
      batteryOptimizationIgnored: diag.available ? diag.batteryOptimizationIgnored : Platform.OS !== 'android',
      fullScreenIntentGranted: diag.available ? diag.fullScreenIntentGranted : true,
      overlayGranted: diag.available ? Boolean(diag.overlayGranted) : Platform.OS !== 'android',
      alarmVolume: diag.alarmVolume,
      alarmMaxVolume: Math.max(1, diag.alarmMaxVolume),
      dndFilter: diag.dndFilter,
      alarmKitSupported: diag.alarmKitSupported,
      alarmKitAuthorized: diag.alarmKitAuthorized,
    };
    lastSnapshot = snap;
    lastSnapshotAtMs = Date.now();
    return snap;
  })().finally(() => {
    inflightSnapshotPromise = null;
  });
  return inflightSnapshotPromise;
}

export function useAndroidAlarmReadiness() {
  const [nativeAvailable, setNativeAvailable] = useState(false);
  const [notificationsGranted, setNotificationsGranted] = useState(false);
  const [exactAlarmGranted, setExactAlarmGranted] = useState(Platform.OS !== 'android');
  const [batteryOptimizationIgnored, setBatteryOptimizationIgnored] = useState(Platform.OS !== 'android');
  const [fullScreenIntentGranted, setFullScreenIntentGranted] = useState(true);
  const [overlayGranted, setOverlayGranted] = useState(Platform.OS !== 'android');
  const [alarmVolume, setAlarmVolume] = useState(1);
  const [alarmMaxVolume, setAlarmMaxVolume] = useState(1);
  const [dndFilter, setDndFilter] = useState(1);
  const [alarmKitSupported, setAlarmKitSupported] = useState(false);
  const [alarmKitAuthorized, setAlarmKitAuthorized] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const recheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const hasSeededPermsRef = useRef(false);
  const prevNotifRef = useRef(false);
  const prevExactRef = useRef(false);
  const prevAlarmKitRef = useRef(false);

  const refreshReadiness = useCallback(async (forceFresh = false) => {
    if (Platform.OS === 'web') {
      if (mountedRef.current) setIsChecking(false);
      return;
    }
    if (mountedRef.current) setIsChecking(true);
    try {
      const snap = await fetchSharedReadinessSnapshot(forceFresh);
      if (!mountedRef.current) return;
      setNativeAvailable(snap.nativeAvailable);
      setNotificationsGranted(snap.notificationsGranted);
      setExactAlarmGranted(snap.exactAlarmGranted);
      setBatteryOptimizationIgnored(snap.batteryOptimizationIgnored);
      setFullScreenIntentGranted(snap.fullScreenIntentGranted);
      setOverlayGranted(snap.overlayGranted);
      setAlarmVolume(snap.alarmVolume);
      setAlarmMaxVolume(snap.alarmMaxVolume);
      setDndFilter(snap.dndFilter);
      setAlarmKitSupported(snap.alarmKitSupported);
      setAlarmKitAuthorized(snap.alarmKitAuthorized);

      if (!hasSeededPermsRef.current) {
        hasSeededPermsRef.current = true;
        prevNotifRef.current = snap.notificationsGranted;
        prevExactRef.current = snap.exactAlarmGranted;
        prevAlarmKitRef.current = snap.alarmKitAuthorized;
      } else {
        const newlyGranted =
          (!prevNotifRef.current && snap.notificationsGranted) ||
          (!prevExactRef.current && snap.exactAlarmGranted) ||
          (!prevAlarmKitRef.current && snap.alarmKitAuthorized);
        prevNotifRef.current = snap.notificationsGranted;
        prevExactRef.current = snap.exactAlarmGranted;
        prevAlarmKitRef.current = snap.alarmKitAuthorized;
        if (newlyGranted) {
          void runSingleFlightSilentReschedule(true);
        }
      }
    } catch {} finally {
      if (mountedRef.current) setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refreshReadiness(false);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (recheckTimerRef.current) clearTimeout(recheckTimerRef.current);
        recheckTimerRef.current = setTimeout(() => {
          recheckTimerRef.current = null;
          void refreshReadiness(true);
        }, 350);
      }
    });
    return () => {
      mountedRef.current = false;
      sub.remove();
      if (recheckTimerRef.current) clearTimeout(recheckTimerRef.current);
    };
  }, [refreshReadiness]);

  const requestNotificationsOnly = useCallback(async () => {
    try {
      const resp = await Notifications.requestPermissionsAsync();
      const ok = isPermOk(resp);
      setNotificationsGranted(ok);
      if (!ok && resp && 'canAskAgain' in resp && resp.canAskAgain === false) await Linking.openSettings();
      await refreshReadiness(true);
      return ok;
    } catch { await Linking.openSettings(); return false; }
  }, [refreshReadiness]);

  const requestExactAlarmOnly = useCallback(async () => {
    try {
      if (Platform.OS === 'ios') {
        const ak = await requestNativeAdhanPermissionsAsync();
        setAlarmKitAuthorized(ak);
        await refreshReadiness(true);
        return ak;
      }
      if (typeof Notifications.requestExactAlarmPermissionsAsync === 'function') {
        const ok = isPermOk(await Notifications.requestExactAlarmPermissionsAsync());
        if (ok) { setExactAlarmGranted(true); await refreshReadiness(true); return true; }
      }
      try { await IntentLauncher.startActivityAsync('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', { data: 'package:app.nafsi.serenity' }); }
      catch { await Linking.openSettings(); }
      await refreshReadiness(true);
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
      if (Platform.OS === 'ios') setAlarmKitAuthorized(await requestNativeAdhanPermissionsAsync());
      await refreshReadiness(true);
    } catch { await Linking.openSettings(); }
  }, [refreshReadiness]);

  const openBatteryOptimizationSettings = useCallback(async () => {
    if (Platform.OS !== 'android') { await Linking.openSettings(); return; }
    if (!(await openNativeBatterySettingsAsync())) {
      try { await IntentLauncher.startActivityAsync('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'); }
      catch { await Linking.openSettings(); }
    }
  }, []);

  const openOverlaySettings = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    if (!(await openNativeOverlaySettingsAsync())) {
      try { await IntentLauncher.startActivityAsync('android.settings.action.MANAGE_OVERLAY_PERMISSION', { data: 'package:app.nafsi.serenity' }); }
      catch { await Linking.openSettings(); }
    }
  }, []);

  const openFullScreenIntentSettings = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    if (!(await openNativeFullScreenSettingsAsync())) await Linking.openSettings();
  }, []);

  return {
    nativeAvailable, notificationsGranted, exactAlarmGranted, batteryOptimizationIgnored, fullScreenIntentGranted, overlayGranted,
    alarmVolume, alarmMaxVolume, dndFilter, alarmKitSupported, alarmKitAuthorized,
    isChecking, refreshReadiness, requestAllReadiness, requestNotificationsOnly, requestExactAlarmOnly,
    openBatteryOptimizationSettings, openOverlaySettings, openFullScreenIntentSettings,
  };
}