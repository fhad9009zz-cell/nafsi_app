import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { ADHAN_VOICE_ASSETS } from './adhanAssets';

export interface AudioHapticsPrefs {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  toneLevel: 'gentle' | 'balanced';
}

const AUDIO_PREFS_KEY = '@nafsi/audio_haptics_v1';

export const DEFAULT_AUDIO_HAPTICS_PREFS: AudioHapticsPrefs = {
  soundEnabled: true,
  hapticsEnabled: true,
  toneLevel: 'gentle',
};

let cachedPrefs: AudioHapticsPrefs = DEFAULT_AUDIO_HAPTICS_PREFS;

export async function loadAudioHapticsPrefs(): Promise<AudioHapticsPrefs> {
  try {
    const raw = await AsyncStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) {
      return DEFAULT_AUDIO_HAPTICS_PREFS;
    }
    const parsed = JSON.parse(raw) as Partial<AudioHapticsPrefs>;
    cachedPrefs = {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_AUDIO_HAPTICS_PREFS.soundEnabled,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : DEFAULT_AUDIO_HAPTICS_PREFS.hapticsEnabled,
      toneLevel: parsed.toneLevel === 'balanced' ? 'balanced' : 'gentle',
    };
    return cachedPrefs;
  } catch {
    return DEFAULT_AUDIO_HAPTICS_PREFS;
  }
}

export async function saveAudioHapticsPrefs(next: AudioHapticsPrefs): Promise<void> {
  cachedPrefs = next;
  try {
    await AsyncStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(next));
  } catch {
    // استمرار صامت
  }
}

function playWebSoftChime(kind: SoundFeedbackKind, toneLevel: 'gentle' | 'balanced'): void {
  if (Platform.OS !== 'web') {
    return;
  }
  try {
    const globalObj = globalThis as unknown as {
      AudioContext?: new () => {
        currentTime: number;
        destination: unknown;
        createOscillator: () => {
          type: string;
          frequency: { setValueAtTime: (val: number, time: number) => void };
          connect: (dest: unknown) => void;
          start: (time?: number) => void;
          stop: (time?: number) => void;
        };
        createGain: () => {
          gain: {
            setValueAtTime: (val: number, time: number) => void;
            exponentialRampToValueAtTime: (val: number, time: number) => void;
          };
          connect: (dest: unknown) => void;
        };
      };
    };

    if (!globalObj.AudioContext) {
      return;
    }
    const ctx = new globalObj.AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const volume = toneLevel === 'balanced' ? 0.08 : 0.04;
    const freq =
      kind === 'success' ? 660 : kind === 'alert' ? 528 : kind === 'wrong' ? 280 : 440;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.24);
  } catch {
    // تجاهل صامت على المتصفح
  }
}

const NAFSI_TEST_CHIME = require('../../assets/sounds/nafsi_chime_test.wav') as number;
const NAFSI_TASBIH_CHIME = require('../../assets/sounds/nafsi_tasbih.wav') as number;
const NAFSI_WAVES_CHIME = require('../../assets/sounds/nafsi_waves.wav') as number;
const NAFSI_MORNING_CHIME = require('../../assets/sounds/nafsi_morning_breeze.wav') as number;
const NAFSI_NIGHT_CHIME = require('../../assets/sounds/nafsi_night_calm.wav') as number;
const NAFSI_ADHAN_CHIME = require('../../assets/sounds/nafsi_adhan_chime.wav') as number;
const NAFSI_ARENA_CHIME = require('../../assets/sounds/nafsi_arena_soft.wav') as number;
const NAFSI_COMMUNITY_CHIME = require('../../assets/sounds/nafsi_community_warm.wav') as number;
const NAFSI_TAHSEEN_CHIME = require('../../assets/sounds/nafsi_tahseen_gentle.wav') as number;
const NAFSI_JOURNEY_CHIME = require('../../assets/sounds/nafsi_journey_calm.wav') as number;
const NAFSI_QURAN_CHIME = require('../../assets/sounds/nafsi_quran_soft.wav') as number;
const NAFSI_SUNNAH_CHIME = require('../../assets/sounds/nafsi_sunnah_warm.wav') as number;
const NAFSI_ISTIGHFAR_CHIME = require('../../assets/sounds/nafsi_istighfar.wav') as number;

export async function playSoftFeedback(
  kind: SoundFeedbackKind,
  overridePrefs?: AudioHapticsPrefs
): Promise<void> {
  const prefs = overridePrefs ?? (await loadAudioHapticsPrefs());

  if (prefs.soundEnabled) {
    if (Platform.OS === 'web') {
      playWebSoftChime(kind, prefs.toneLevel);
    } else {
      const asset =
        kind === 'success'
          ? NAFSI_JOURNEY_CHIME
          : kind === 'alert'
            ? NAFSI_TEST_CHIME
            : kind === 'wrong'
              ? NAFSI_ISTIGHFAR_CHIME
              : NAFSI_TASBIH_CHIME;
      void playLocalAssetSafe(asset, prefs.toneLevel);
    }
  }

  if (!prefs.hapticsEnabled || Platform.OS === 'web') {
    return;
  }

  try {
    if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'wrong') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (kind === 'alert') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // تجاهل صامت إذا لم يدعم الجهاز الاهتزاز
  }
}

export type NafsiDomainTone =
  | 'tasbih'
  | 'istighfar'
  | 'sea'
  | 'morning'
  | 'night'
  | 'quran'
  | 'sunnah'
  | 'journey'
  | 'tahseen'
  | 'community'
  | 'arena'
  | 'adhan';

type AudioModeProfile = 'ambient' | 'adhan';
let activeAudioModeProfile: AudioModeProfile | null = null;
let repeatBurstCount = 0;
let lastRepeatTapAt = 0;
const REPEAT_RESET_WINDOW_MS = 1800;
const MAX_SOFT_REPEAT_STEPS = 4;

function shouldPlayGentleRepeat(): boolean {
  const now = Date.now();
  if (now - lastRepeatTapAt > REPEAT_RESET_WINDOW_MS) {
    repeatBurstCount = 0;
  }
  lastRepeatTapAt = now;
  if (repeatBurstCount >= MAX_SOFT_REPEAT_STEPS) {
    return false;
  }
  repeatBurstCount += 1;
  return true;
}

async function ensureAudioModeReady(mode: AudioModeProfile = 'ambient'): Promise<void> {
  if (Platform.OS === 'web' || activeAudioModeProfile === mode) {
    return;
  }
  try {
    if (mode === 'adhan') {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'duckOthers',
      });
    } else {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      });
    }
    activeAudioModeProfile = mode;
  } catch {
    // استمرار آمن دون مقاطعة التطبيق
  }
}

async function playLocalAssetSafe(
  assetModule: number,
  toneLevelOverride?: 'gentle' | 'balanced'
): Promise<void> {
  if (Platform.OS === 'web') {
    playWebSoftChime('tap', toneLevelOverride ?? cachedPrefs.toneLevel);
    return;
  }
  let player: ReturnType<typeof createAudioPlayer> | null = null;
  try {
    await ensureAudioModeReady('ambient');
    player = createAudioPlayer(assetModule);
    const level = toneLevelOverride ?? cachedPrefs.toneLevel;
    try {
      player.volume = level === 'balanced' ? 0.56 : 0.38;
    } catch {
      // تجاهل آمن
    }
    player.play();
    setTimeout(() => {
      try {
        player?.remove();
      } catch {
        // تجاهل آمن
      }
    }, 2800);
  } catch {
    try {
      player?.remove();
    } catch {
      // تجاهل آمن
    }
  }
}

export type NafsiSoundKind = 'tap' | 'tasbih' | 'notification' | 'adhan';

export async function playNafsiSound(
  kind: NafsiSoundKind,
  domainTone?: NafsiDomainTone
): Promise<void> {
  try {
    const prefs = await loadAudioHapticsPrefs();
    if (!prefs.soundEnabled) {
      return;
    }
    if (kind === 'adhan') {
      if (!nafsiAlertState.adhanEnabled) {
        return;
      }
      await playGentleAdhanTone(0.7, 'raad_kurdi');
      return;
    }
    if (kind === 'tap' || kind === 'tasbih') {
      if (!shouldPlayGentleRepeat()) {
        return;
      }
    }

    let asset: number = NAFSI_TASBIH_CHIME;
    if (domainTone === 'adhan') {
      asset = NAFSI_ADHAN_CHIME;
    } else if (domainTone === 'istighfar') {
      asset = NAFSI_ISTIGHFAR_CHIME;
    } else if (domainTone === 'sea') {
      asset = NAFSI_WAVES_CHIME;
    } else if (domainTone === 'morning') {
      asset = NAFSI_MORNING_CHIME;
    } else if (domainTone === 'sunnah') {
      asset = NAFSI_SUNNAH_CHIME;
    } else if (domainTone === 'quran') {
      asset = NAFSI_QURAN_CHIME;
    } else if (domainTone === 'night') {
      asset = NAFSI_NIGHT_CHIME;
    } else if (domainTone === 'journey') {
      asset = NAFSI_JOURNEY_CHIME;
    } else if (domainTone === 'tahseen') {
      asset = NAFSI_TAHSEEN_CHIME;
    } else if (domainTone === 'community') {
      asset = NAFSI_COMMUNITY_CHIME;
    } else if (domainTone === 'arena') {
      asset = NAFSI_ARENA_CHIME;
    } else if (kind === 'notification') {
      asset = NAFSI_TEST_CHIME;
    } else {
      asset = NAFSI_TASBIH_CHIME;
    }

    await playLocalAssetSafe(asset, prefs.toneLevel);
  } catch {
    // تجاهل آمن لمنع توقف التطبيق
  }
}

export async function playAdhanSound(): Promise<void> {
  return playNafsiSound('adhan', 'adhan');
}

export type NafsiAudioCue = 'click' | 'tasbih' | 'notification' | 'adhan';

export async function triggerNafsiAudio(
  cue: NafsiAudioCue,
  domainTone?: NafsiDomainTone
): Promise<void> {
  try {
    const mapCueToKind: Record<NafsiAudioCue, NafsiSoundKind> = {
      click: 'tap',
      tasbih: 'tasbih',
      notification: 'notification',
      adhan: 'adhan',
    };
    await playNafsiSound(mapCueToKind[cue], domainTone);
  } catch {
    // معالجة آمنة تمنع أي توقف للتطبيق
  }
}

export async function playNafsiAdhan(): Promise<void> {
  return triggerNafsiAudio('adhan', 'adhan');
}

export interface NafsiAlertPermissionsState {
  notificationsEnabled: boolean;
  adhanEnabled: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

let nafsiAlertState: NafsiAlertPermissionsState = {
  notificationsEnabled: true,
  adhanEnabled: false,
  soundEnabled: true,
  hapticsEnabled: true,
};

export function setNafsiAlertPermissionsState(next: Partial<NafsiAlertPermissionsState>): void {
  nafsiAlertState = { ...nafsiAlertState, ...next };
}

export function getNafsiAlertPermissionsState(): NafsiAlertPermissionsState {
  return nafsiAlertState;
}

export type SoundFeedbackKind = 'tap' | 'success' | 'alert' | 'wrong' | 'adhan';

export async function triggerNafsiSoundAndHaptic(
  kind: SoundFeedbackKind,
  domainTone?: NafsiDomainTone
): Promise<void> {
  try {
    if (kind === 'adhan') {
      await playNafsiSound('adhan', 'adhan');
      return;
    }
    const prefs = await loadAudioHapticsPrefs();
    if (prefs.soundEnabled) {
      await playNafsiSound(kind === 'alert' ? 'notification' : 'tap', domainTone);
    }
    if (prefs.hapticsEnabled && Platform.OS !== 'web') {
      try {
        if (kind === 'success') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (kind === 'wrong') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } else if (kind === 'alert') {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      } catch {
        // تجاهل صامت إذا لم يدعم الجهاز الاهتزاز
      }
    }
  } catch {
    // معالجة آمنة تمنع أي توقف للتطبيق
  }
}

export type MuezzinOptionId = 'raad_kurdi' | 'muhammad_marwan' | 'tasbih_gentle';

export interface MuezzinProfile {
  id: MuezzinOptionId;
  labelAr: string;
  subtitleAr: string;
  baseFreq: number;
  harmonicFreq: number;
  playbackRate: number;
  assetModule: number;
}

export const MUEZZIN_PROFILES: MuezzinProfile[] = [
  {
    id: 'raad_kurdi',
    labelAr: 'أذان الشيخ رعد محمد الكردي',
    subtitleAr: 'صوت خاشع ومؤثر بصوت الشيخ رعد الكردي',
    baseFreq: 220,
    harmonicFreq: 330,
    playbackRate: 1.0,
    assetModule: ADHAN_VOICE_ASSETS.raadKurdi,
  },
  {
    id: 'muhammad_marwan',
    labelAr: 'أذان الشيخ محمد مروان',
    subtitleAr: 'نداء أذان عذب بصوت الشيخ محمد مروان',
    baseFreq: 246.94,
    harmonicFreq: 369.99,
    playbackRate: 1.0,
    assetModule: ADHAN_VOICE_ASSETS.muhammadMarwan,
  },
  {
    id: 'tasbih_gentle',
    labelAr: 'نغمة خشوع صامتة',
    subtitleAr: 'تنبيه لطيف منخفض دون صوت أذان طويل',
    baseFreq: 174.61,
    harmonicFreq: 261.63,
    playbackRate: 1.0,
    assetModule: NAFSI_ADHAN_CHIME,
  },
];

let adhanPlayingFlag = false;
let activeAdhanPlayer: ReturnType<typeof createAudioPlayer> | null = null;
let activeAdhanStatusSub: { remove: () => void } | null = null;
let adhanStopTimer: ReturnType<typeof setTimeout> | null = null;
let activeWebAdhanCleanup: (() => void) | null = null;
let activeAdhanToken = 0;

const adhanPlaybackListeners = new Set<(playing: boolean) => void>();

function notifyAdhanPlaybackListeners(playing: boolean): void {
  for (const listener of adhanPlaybackListeners) {
    try {
      listener(playing);
    } catch {
      // تجاهل آمن
    }
  }
}

export function subscribeAdhanPlaybackState(
  listener: (playing: boolean) => void
): () => void {
  adhanPlaybackListeners.add(listener);
  return () => {
    adhanPlaybackListeners.delete(listener);
  };
}

export function isAdhanPlayingNow(): boolean {
  return adhanPlayingFlag;
}

export function updateActiveAdhanVolume(volumeLevel: number): void {
  const clampedVol = Math.max(0.05, Math.min(1, volumeLevel));
  if (activeAdhanPlayer) {
    try {
      activeAdhanPlayer.volume = clampedVol;
    } catch {
      // تجاهل آمن
    }
  }
}

export function stopActiveAdhanPlayback(): void {
  activeAdhanToken += 1;

  if (adhanStopTimer) {
    clearTimeout(adhanStopTimer);
    adhanStopTimer = null;
  }

  if (activeWebAdhanCleanup) {
    try {
      activeWebAdhanCleanup();
    } catch {
      // تجاهل آمن
    }
    activeWebAdhanCleanup = null;
  }

  if (activeAdhanStatusSub) {
    try {
      activeAdhanStatusSub.remove();
    } catch {
      // تجاهل آمن
    }
    activeAdhanStatusSub = null;
  }

  if (activeAdhanPlayer) {
    const player = activeAdhanPlayer;
    activeAdhanPlayer = null;
    try {
      player.pause();
    } catch {
      // تجاهل آمن
    }
    try {
      player.remove();
    } catch {
      // تجاهل آمن
    }
  }

  const wasPlaying = adhanPlayingFlag;
  adhanPlayingFlag = false;
  if (wasPlaying) {
    notifyAdhanPlaybackListeners(false);
  }
}

export async function playGentleAdhanTone(
  volumeLevel: number = 0.7,
  muezzinId: MuezzinOptionId = 'raad_kurdi',
  options?: { forcePreview?: boolean }
): Promise<void> {
  stopActiveAdhanPlayback();
  const myToken = activeAdhanToken;
  const clampedVol = Math.max(0.05, Math.min(1, volumeLevel));
  const prefs = await loadAudioHapticsPrefs();

  if (myToken !== activeAdhanToken) {
    return;
  }
  if (!options?.forcePreview && !prefs.soundEnabled) {
    return;
  }

  const profile =
    MUEZZIN_PROFILES.find((m) => m.id === muezzinId) || MUEZZIN_PROFILES[0];

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const AudioCtx =
        (
          window as unknown as {
            AudioContext?: typeof AudioContext;
            webkitAudioContext?: typeof AudioContext;
          }
        ).AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        filter.type = 'lowpass';
        filter.frequency.value = 680;
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.value = profile.baseFreq;
        osc2.frequency.value = profile.harmonicFreq;
        const targetGain = Math.min(0.16, clampedVol * 0.14);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(targetGain, ctx.currentTime + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 4.2);
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc1.start();
        osc2.start();

        activeWebAdhanCleanup = () => {
          try {
            osc1.stop();
          } catch {
            // تجاهل آمن
          }
          try {
            osc2.stop();
          } catch {
            // تجاهل آمن
          }
          try {
            void ctx.close();
          } catch {
            // تجاهل آمن
          }
        };

        adhanPlayingFlag = true;
        notifyAdhanPlaybackListeners(true);
        adhanStopTimer = setTimeout(() => {
          if (myToken === activeAdhanToken) {
            stopActiveAdhanPlayback();
          }
        }, 4300);
      }
    } catch {
      stopActiveAdhanPlayback();
    }
    return;
  }

  try {
    await ensureAudioModeReady('adhan');
    if (myToken !== activeAdhanToken) {
      return;
    }

    const player = createAudioPlayer(profile.assetModule);
    if (myToken !== activeAdhanToken) {
      try {
        player.remove();
      } catch {
        // تجاهل آمن
      }
      return;
    }

    activeAdhanPlayer = player;

    try {
      player.volume = clampedVol;
    } catch {
      // تجاهل آمن
    }

    try {
      if (typeof player.addListener === 'function') {
        activeAdhanStatusSub = player.addListener(
          'playbackStatusUpdate',
          (status: { didJustFinish?: boolean }) => {
            if (myToken !== activeAdhanToken) {
              return;
            }
            if (status?.didJustFinish) {
              stopActiveAdhanPlayback();
            }
          }
        );
      }
    } catch {
      // الاعتماد على المؤقت الاحتياطي
    }

    adhanPlayingFlag = true;
    notifyAdhanPlaybackListeners(true);
    player.play();

    const maxDurationMs =
      muezzinId === 'tasbih_gentle' ? 12000 : ((muezzinId === 'raad_kurdi' && ADHAN_VOICE_ASSETS.hasRaadKurdi) || (muezzinId === 'muhammad_marwan' && ADHAN_VOICE_ASSETS.hasMuhammadMarwan) ? 360000 : 12000);
    adhanStopTimer = setTimeout(() => {
      if (myToken === activeAdhanToken) {
        stopActiveAdhanPlayback();
      }
    }, maxDurationMs);
  } catch {
    stopActiveAdhanPlayback();
  }
}
