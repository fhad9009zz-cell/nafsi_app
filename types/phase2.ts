import type { HadithGrade, NafsState } from '@/types/nafsi';

export type CharacterGender = 'male' | 'female';

export type CalculationPresetKey =
  | 'UmmAlQura' | 'MuslimWorldLeague' | 'Egyptian' | 'Dubai'
  | 'Kuwait' | 'Qatar' | 'Turkey' | 'Singapore'
  | 'NorthAmerica' | 'Karachi' | 'Tehran' | 'MoonsightingCommittee';

export type HighLatitudeRulePreset = 'auto' | 'MiddleOfTheNight' | 'SeventhOfTheNight' | 'TwilightAngle';

export interface CityPreset {
  id: string;
  nameAr: string;
  countryAr: string;
  latitude: number;
  longitude: number;
  method: CalculationPresetKey;
}

export type DayAtmospherePhase =
  | 'last_third_night' | 'fajr_dawn' | 'morning_duha'
  | 'midday_asr' | 'maghrib_sunset' | 'night';

export type CharacterPosture = 'standing' | 'walking' | 'sitting' | 'sleeping';

export type PropheticWindowId =
  | 'last_third' | 'wakeup_sunnah' | 'morning_adhkar' | 'duha_prayer'
  | 'adhan_response' | 'between_adhan_iqamah' | 'post_prayer_adhkar'
  | 'daily_wird' | 'tajweed_journey' | 'asma_contemplation'
  | 'evening_adhkar' | 'kahf_friday' | 'friday_last_hour'
  | 'seasonal_fiqh_fast' | 'sleep_wird' | 'travel_fiqh' | 'excuse_adhkar';

export interface SmartActionWindow {
  id: PropheticWindowId;
  titleAr: string;
  subtitleAr: string;
  timeRangeLabel: string;
  hadithText: string;
  sourceCitation: string;
  grade: HadithGrade;
  disputeNote?: string;
  expiresAtMs?: number;
  accentTone: 'sage' | 'gold' | 'sky' | 'violet';
  actionRoute?: '/quran' | '/duas' | '/tasbih' | '/explore' | '/verify' | '/gaze' | '/modesty' | '/ruqyah' | '/fasting';
  actionTab?: 'asma' | 'builder' | 'duas' | 'adhkar' | 'radar';
  actionParams?: Record<string, string>;
  actionLabelAr?: string;
}

export interface ProhibitedPrayerWindowInfo {
  id: 'after_fajr' | 'before_dhuhr' | 'after_asr';
  titleAr: string;
  guidanceAr: string;
  timeRangeLabel: string;
}

export interface AnswerWindowInfo {
  id: 'between_adhan_iqamah' | 'friday_last_hour' | 'last_third';
  titleAr: string;
  subtitleAr: string;
  countdownAr: string;
  targetTab: 'duas' | 'adhkar';
}

export interface PropheticSunnahItem {
  id: string;
  titleAr: string;
  shortActionAr: string;
  authenticText: string;
  whyEvidenceAr: string;
  sourceCitation: string;
  grade: HadithGrade;
  disputeNote?: string;
  categoryLabel: string;
}

export interface PrayerScheduleTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  middleOfNight: Date;
  lastThirdOfNight: Date;
}

export interface PropheticDaySnapshot {
  gregorianDateKey: string;
  hijriFormattedAr: string;
  hijriDay: number;
  hijriMonthIndex: number;
  hijriYear: number;
  isFridayWindow: boolean;
  isFridayLastHour: boolean;
  isMondayOrThursday: boolean;
  isWhiteDay: boolean;
  isNightSleepTime: boolean;
  specialDayBadges: string[];
  atmospherePhase: DayAtmospherePhase;
  characterPosture: CharacterPosture;
  prayerTimes: PrayerScheduleTimes;
  nextPrayerNameAr: string;
  nextPrayerTime: Date;
  nextPrayerCountdownAr: string;
  prohibitedPrayerWindow: ProhibitedPrayerWindowInfo | null;
  answerWindow: AnswerWindowInfo | null;
  activeWindows: SmartActionWindow[];
}

export interface NafsiStoreState {
  selectedCityId: string;
  characterGender: CharacterGender;
  completedWindowsByDate: Record<string, PropheticWindowId[]>;
  completedSunanByDate: Record<string, string[]>;
  shareGoodCount: number;
  muhasabahCount: number;
  customGlbUrl: string;
  lastActivityFeedback: string | null;
  lastActiveDateKey: string;
  setSelectedCityId: (cityId: string) => void;
  setCharacterGender: (gender: CharacterGender) => void;
  setCustomGlbUrl: (url: string) => void;
  toggleWindowCompletion: (dateKey: string, windowId: PropheticWindowId, labelAr: string) => boolean;
  toggleSunnahCompletion: (dateKey: string, sunnahId: string, titleAr: string) => boolean;
  recordShareGood: () => void;
  recordMuhasabahReset: () => void;
  clearFeedback: () => void;
}

export interface NafsStateMeta {
  state: NafsState;
  titleAr: string;
  verseRefAr: string;
  summaryAr: string;
  guidanceAr: string;
}
