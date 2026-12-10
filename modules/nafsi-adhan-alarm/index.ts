import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export interface NativeAdhanAlarmItem {
  id: string;
  triggerAtMs: number;
  title: string;
  body: string;
  soundName: string;
  iosSoundName?: string;
}

export interface NativeAdhanDiagnostics {
  platform: 'android' | 'ios' | 'web';
  available: boolean;
  notificationsEnabled: boolean;
  exactAlarmGranted: boolean;
  batteryOptimizationIgnored: boolean;
  fullScreenIntentGranted: boolean;
  alarmVolume: number;
  alarmMaxVolume: number;
  dndFilter: number;
  alarmKitSupported: boolean;
  alarmKitAuthorized: boolean;
}

interface NativeMod {
  scheduleAlarms(itemsJson: string): Promise<number>;
  cancelAllAlarms(): Promise<void>;
  stopActiveAdhan(): Promise<void>;
  triggerTestAlarm(delaySec: number, title: string, body: string, soundName: string, iosSoundName?: string): Promise<boolean>;
  getDiagnostics(): Promise<Partial<NativeAdhanDiagnostics>>;
  requestNativeAlarmPermissions(): Promise<boolean>;
  openBatterySettings(): Promise<boolean>;
  openFullScreenSettings(): Promise<boolean>;
}

const nativeMod = Platform.OS === 'web' ? null : requireOptionalNativeModule<NativeMod>('NafsiAdhanAlarm');
export const isNativeAdhanModuleAvailable = (): boolean => Boolean(nativeMod);
export async function scheduleNativeAdhanAlarmsAsync(items: NativeAdhanAlarmItem[]): Promise<number> {
  if (!nativeMod) return 0;
  try { return await nativeMod.scheduleAlarms(JSON.stringify(items)); } catch { return 0; }
}
export async function cancelAllNativeAdhanAlarmsAsync(): Promise<void> {
  if (!nativeMod) return;
  try { await nativeMod.cancelAllAlarms(); } catch {}
}
export async function stopActiveNativeAdhanAsync(): Promise<void> {
  if (!nativeMod) return;
  try { await nativeMod.stopActiveAdhan(); } catch {}
}
export async function triggerNativeTestAdhanAsync(delaySec: number, title: string, body: string, soundName: string, iosSoundName?: string): Promise<boolean> {
  if (!nativeMod) return false;
  try { return await nativeMod.triggerTestAlarm(delaySec, title, body, soundName, iosSoundName); } catch { return false; }
}
export async function requestNativeAdhanPermissionsAsync(): Promise<boolean> {
  if (!nativeMod) return false;
  try { return await nativeMod.requestNativeAlarmPermissions(); } catch { return false; }
}
export async function openNativeBatterySettingsAsync(): Promise<boolean> {
  if (!nativeMod) return false;
  try { return await nativeMod.openBatterySettings(); } catch { return false; }
}
export async function openNativeFullScreenSettingsAsync(): Promise<boolean> {
  if (!nativeMod) return false;
  try { return await nativeMod.openFullScreenSettings(); } catch { return false; }
}
export async function getNativeAdhanDiagnosticsAsync(): Promise<NativeAdhanDiagnostics> {
  const base: NativeAdhanDiagnostics = {
    platform: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
    available: Boolean(nativeMod), notificationsEnabled: false, exactAlarmGranted: Platform.OS !== 'android',
    batteryOptimizationIgnored: Platform.OS !== 'android', fullScreenIntentGranted: true,
    alarmVolume: 1, alarmMaxVolume: 1, dndFilter: 1, alarmKitSupported: false, alarmKitAuthorized: false,
  };
  if (!nativeMod) return base;
  try { return { ...base, ...(await nativeMod.getDiagnostics()), available: true }; } catch { return base; }
}
