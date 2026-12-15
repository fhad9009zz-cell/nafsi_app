import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import * as Speech from 'expo-speech';
import { VoiceQuality } from 'expo-speech';
import { Asset } from 'expo-asset';
import { Platform } from 'react-native';
import { registerExternalAudioStopper, useQuranAudioStore } from '@/store/useQuranAudioStore';

export const HUMAN_VOICE_CLIPS = {
  last_third: 'voice_last_third.mp3',
  morning_adhkar: 'voice_morning_adhkar.mp3',
  duha_prayer: 'voice_duha_prayer.mp3',
  evening_adhkar: 'voice_evening_adhkar.mp3',
  sleep_wird: 'voice_sleep_wird.mp3',
  kahf_friday: 'voice_kahf_friday.mp3',
  wird_reminder: 'voice_wird_reminder.mp3',
  general_task: 'voice_general_task.mp3',
} as const;

export type HumanVoiceClipKey = keyof typeof HUMAN_VOICE_CLIPS;

const VOICE_PACK_DIR = `${FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? ''}nafsi_human_voice/`;
let cachedArabicVoiceId: string | undefined;
let voiceLookupAttempted = false;
let activeVoicePlayer: AudioPlayer | null = null;
let activeSub: { remove: () => void } | null = null;

export interface VoiceReminderOptions {
  enabled: boolean;
  rate?: number;
  pitch?: number;
  volume?: number;
  allowOverQuran?: boolean;
  onDone?: () => void;
  onError?: (error: Error) => void;
}

const OFFLINE_CHIME_MOD = require('../assets/sounds/nafsi_adhan_chime.wav');
const IS_EXPO_GO_VOICE = Constants.executionEnvironment === 'storeClient';

function cleanupAudioPlayer() {
  try { activeSub?.remove(); } catch {}
  activeSub = null;
  if (activeVoicePlayer) {
    try { activeVoicePlayer.pause(); } catch {}
    try { activeVoicePlayer.remove(); } catch {}
    activeVoicePlayer = null;
    if (Platform.OS !== 'web') {
      void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: !IS_EXPO_GO_VOICE, interruptionMode: 'doNotMix' }).catch(() => {});
    }
  }
}

export async function initArabicTtsVoiceAsync(): Promise<string | undefined> {
  if (voiceLookupAttempted && cachedArabicVoiceId) return cachedArabicVoiceId;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const arabicVoices = voices.filter((v) => v.language?.toLowerCase().startsWith('ar'));
    if (arabicVoices.length === 0) return undefined;
    const preferred =
      arabicVoices.find((v) => v.language.toLowerCase() === 'ar-sa' && v.quality === VoiceQuality.Enhanced) ??
      arabicVoices.find((v) => v.quality === VoiceQuality.Enhanced) ??
      arabicVoices.find((v) => v.language.toLowerCase() === 'ar-sa') ??
      arabicVoices[0];
    cachedArabicVoiceId = preferred?.identifier;
    if (cachedArabicVoiceId) voiceLookupAttempted = true;
    return cachedArabicVoiceId;
  } catch {
    return undefined;
  }
}

export function isArabicVoiceReady(): boolean {
  return Boolean(cachedArabicVoiceId);
}

export async function getHumanVoiceClipUriAsync(key: HumanVoiceClipKey): Promise<string | null> {
  if (Platform.OS === 'web' || !VOICE_PACK_DIR) return null;
  try {
    const uri = `${VOICE_PACK_DIR}${HUMAN_VOICE_CLIPS[key]}`;
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists ? uri : null;
  } catch {
    return null;
  }
}

export async function stopVoiceReminderAsync(): Promise<void> {
  cleanupAudioPlayer();
  try {
    const speaking = await Speech.isSpeakingAsync();
    if (speaking) await Speech.stop();
  } catch {}
}

export async function playHumanVoiceReminderAsync(
  clipKey: HumanVoiceClipKey,
  fallbackTextAr: string,
  options: VoiceReminderOptions
): Promise<boolean> {
  if (!options.enabled) return false;
  if (!options.allowOverQuran && useQuranAudioStore.getState().isPlaying) return false;
  const vol = typeof options.volume === 'number' ? Math.max(0, Math.min(1, options.volume)) : 1.0;

  await stopVoiceReminderAsync();
  registerExternalAudioStopper(() => { void stopVoiceReminderAsync(); });

  const humanUri = await getHumanVoiceClipUriAsync(clipKey);
  if (humanUri && Platform.OS !== 'web') {
    try {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: !IS_EXPO_GO_VOICE, interruptionMode: 'duckOthers' }).catch(() => {});
      const player = createAudioPlayer({ uri: humanUri });
      player.volume = vol;
      activeVoicePlayer = player;
      activeSub = player.addListener('playbackStatusUpdate', (st) => {
        if ((st as { didJustFinish?: boolean }).didJustFinish) {
          cleanupAudioPlayer();
          options.onDone?.();
        }
      });
      player.play();
      return true;
    } catch { cleanupAudioPlayer(); }
  }

  return speakTaskReminderAsync(fallbackTextAr, options);
}

export async function speakTaskReminderAsync(textAr: string, options: VoiceReminderOptions): Promise<boolean> {
  if (!options.enabled) return false;
  if (!options.allowOverQuran && useQuranAudioStore.getState().isPlaying) return false;
  const cleanText = textAr.trim();
  if (!cleanText) return false;

  const maxLen = typeof Speech.maxSpeechInputLength === 'number' && Speech.maxSpeechInputLength > 0
    ? Speech.maxSpeechInputLength
    : 3500;
  const safeText = cleanText.slice(0, maxLen);

  try {
    await stopVoiceReminderAsync();
    registerExternalAudioStopper(() => { void stopVoiceReminderAsync(); });
    if (Platform.OS !== 'web') await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: !IS_EXPO_GO_VOICE, interruptionMode: 'duckOthers' }).catch(() => {});
    const voiceId = await initArabicTtsVoiceAsync();
    if (!voiceId && Platform.OS !== 'web') {
      const a = Asset.fromModule(OFFLINE_CHIME_MOD); if (!a.localUri) await a.downloadAsync().catch(() => {});
      const p = createAudioPlayer({ uri: a.localUri ?? a.uri }); p.volume = typeof options.volume === 'number' ? Math.max(0, Math.min(1, options.volume)) : 1;
      activeVoicePlayer = p; activeSub = p.addListener('playbackStatusUpdate', (st) => { if ((st as { didJustFinish?: boolean }).didJustFinish) { cleanupAudioPlayer(); options.onDone?.(); } });
      p.play(); return true;
    }
    Speech.speak(safeText, {
      language: 'ar-SA',
      voice: voiceId,
      rate: options.rate ?? 0.94,
      pitch: options.pitch ?? 0.96,
      volume: typeof options.volume === 'number' ? Math.max(0, Math.min(1, options.volume)) : 1.0,
      onDone: options.onDone,
      onStopped: options.onDone,
      onError: (err) => options.onError?.(err),
    });
    return true;
  } catch (error) {
    if (error instanceof Error) options.onError?.(error);
    return false;
  }
}
