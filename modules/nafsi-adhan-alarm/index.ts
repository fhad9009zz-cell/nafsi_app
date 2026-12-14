import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export interface NativeAdhanAlarmItem {
  id: string;
  triggerAtMs: number;
  title: string;
  body: string;
  soundName: string;
  iosSoundName?: string;
  volume?: number;
}

export interface NativeAdhanDiagnostics {
  platform: 'android' | 'ios' | 'web';
  available: boolean;
  notificationsEnabled: boolean;
  exactAlarmGranted: boolean;
  batteryOptimizationIgnored: boolean;
  fullScreenIntentGranted: boolean;
  overlayGranted?: boolean;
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
  showCountdownBanner?(title: string, body: string, durationSec: number): Promise<boolean>;
  showTaskCountdownBanner?(title: string, body: string, durationSec: number, windowId: string, dateKey: string): Promise<boolean>;
  setDefaultAdhanVolume?(volume: number): Promise<boolean>;
  consumeCompletedTaskIds?(): Promise<string[]>;
  openOverlaySettings?(): Promise<boolean>;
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
export async function openNativeOverlaySettingsAsync(): Promise<boolean> {
  if (!nativeMod?.openOverlaySettings) return false;
  try { return await nativeMod.openOverlaySettings(); } catch { return false; }
}
export async function openNativeFullScreenSettingsAsync(): Promise<boolean> {
  if (!nativeMod) return false;
  try { return await nativeMod.openFullScreenSettings(); } catch { return false; }
}
export async function getNativeAdhanDiagnosticsAsync(): Promise<NativeAdhanDiagnostics> {
  const base: NativeAdhanDiagnostics = {
    platform: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
    available: Boolean(nativeMod), notificationsEnabled: false, exactAlarmGranted: Platform.OS !== 'android',
    batteryOptimizationIgnored: Platform.OS !== 'android', fullScreenIntentGranted: true, overlayGranted: Platform.OS !== 'android',
    alarmVolume: 1, alarmMaxVolume: 1, dndFilter: 1, alarmKitSupported: false, alarmKitAuthorized: false,
  };
  if (!nativeMod) return base;
  try { return { ...base, ...(await nativeMod.getDiagnostics()), available: true }; } catch { return base; }
}

export async function showNativeCountdownBannerAsync(title: string, body: string, durationSec: number): Promise<boolean> {
  if (!nativeMod?.showCountdownBanner) return false;
  try { return await nativeMod.showCountdownBanner(title, body, durationSec); } catch { return false; }
}

export async function setDefaultNativeAdhanVolumeAsync(volume: number): Promise<boolean> {
  if (!nativeMod?.setDefaultAdhanVolume) return false;
  try { return await nativeMod.setDefaultAdhanVolume(Math.max(0.05, Math.min(1, volume))); } catch { return false; }
}

export async function showTaskCountdownBannerAsync(title: string, body: string, durationSec: number, windowId: string, dateKey: string): Promise<boolean> {
  if (nativeMod?.showTaskCountdownBanner) {
    try { return await nativeMod.showTaskCountdownBanner(title, body, durationSec, windowId, dateKey); } catch { return false; }
  }
  return showNativeCountdownBannerAsync(title, body, durationSec);
}

export async function consumeNativeCompletedTaskIdsAsync(): Promise<string[]> {
  if (!nativeMod?.consumeCompletedTaskIds) return [];
  try { return await nativeMod.consumeCompletedTaskIds(); } catch { return []; }
}
