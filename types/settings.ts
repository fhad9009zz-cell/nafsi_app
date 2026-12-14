import type { AppThemeId } from '@/constants/themePalettes';
import type { CalculationPresetKey, HighLatitudeRulePreset } from '@/types/phase2';

export type MuezzinChoice = 'makkah' | 'madinah' | 'dosari' | 'zahrani' | 'raad' | 'marwan' | 'alafasy' | 'makkah_fajr' | 'madinah_fajr' | 'chime';
export type LocationMode = 'manual_city' | 'auto_once';
export type AsrJuristicMode = 'shafi' | 'hanafi';
export type GraphicsQuality = 'high_3d' | 'balanced' | 'battery_saver';
export type StartupScreen = 'nafsi_scene' | 'quran';
export type CardShapePreset = 'modern_soft' | 'islamic_framed';
export type PreReminderMinutes = 0 | 5 | 10 | 15;
export type IqamahReminderMinutes = 0 | 10 | 15 | 20;

export interface CustomCoordinates { latitude: number; longitude: number; labelAr: string; }
export interface ManualPrayerOffsets { fajr: number; dhuhr: number; asr: number; maghrib: number; isha: number; }
export interface NafilahRemindersMap {
  duha: boolean; lastThirdNight: boolean; witr: boolean; fridayLastHour: boolean;
  morningAdhkar: boolean; eveningAdhkar: boolean; sleepAdhkar: boolean;
}

export interface AppPrefsState {
  preferredSoundEnabled: boolean; voiceRemindersEnabled: boolean; adhanEnabled: boolean; adhanVolume: number;
  preReminderEnabled: boolean; muezzin: MuezzinChoice;
  locationMode: LocationMode; customCoords: CustomCoordinates | null; calculationMethod: 'auto_city' | CalculationPresetKey;
  asrJuristic: AsrJuristicMode; highLatitudeRule: HighLatitudeRulePreset; manualMinuteOffsets: ManualPrayerOffsets;
  hijriDayOffset: number;
  preReminderMinutes: PreReminderMinutes; iqamahReminderMinutes: IqamahReminderMinutes;
  nafilahReminders: NafilahRemindersMap; quietDuringPrayer: boolean;
  quranLineHeightMultiplier: number; dailyWirdTargetPages: number; dailyTasbeehGoal: number; dailyQaGoal: number;
  hapticOnEachTasbih: boolean; hapticOnMilestone: boolean; rotateAfterPrayerFormulas: boolean;
  showPhalangesGuide: boolean; biometricLockEnabled: boolean; discreetHideCounters: boolean; contributeUmmahPulse: boolean;
  appThemeId: AppThemeId; cardShapePreset: CardShapePreset; syncMushafWithAppTheme: boolean; graphicsQuality: GraphicsQuality;
  reduceMotion: boolean; startupScreen: StartupScreen; startupPermissionsDone: boolean;
  togglePreferredSound: () => void; setVoiceRemindersEnabled: (val: boolean) => void;
  setAdhanEnabled: (val: boolean) => void; setAdhanVolume: (val: number) => void;
  setPreReminderEnabled: (val: boolean) => void; setMuezzin: (val: MuezzinChoice) => void;
  updatePrefs: (partial: Partial<AppPrefsState>) => void;
  setManualPrayerOffset: (prayer: keyof ManualPrayerOffsets, minutes: number) => void;
  toggleNafilahReminder: (key: keyof NafilahRemindersMap) => void;
  setAppThemeId: (id: AppThemeId) => void; resetPrefsToDefaults: () => void;
}
