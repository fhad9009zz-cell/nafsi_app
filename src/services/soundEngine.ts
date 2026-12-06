import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useAppStore } from '../store/useAppStore';

export type SoundCue =
  | 'tasbih'
  | 'cycleComplete'
  | 'navigate'
  | 'modalOpen'
  | 'send'
  | 'alert'
  | 'wrong';

interface ToneStep {
  freq: number;
  wave: 'sine' | 'triangle';
  durationSec: number;
  delaySec: number;
  gainPeak: number;
}

const CUE_RECIPES: Record<SoundCue, ToneStep[]> = {
  tasbih: [
    { freq: 432, wave: 'sine', durationSec: 0.14, delaySec: 0, gainPeak: 0.045 },
    { freq: 648, wave: 'triangle', durationSec: 0.11, delaySec: 0.01, gainPeak: 0.02 },
  ],
  cycleComplete: [
    { freq: 396, wave: 'sine', durationSec: 0.16, delaySec: 0, gainPeak: 0.05 },
    { freq: 528, wave: 'sine', durationSec: 0.18, delaySec: 0.09, gainPeak: 0.055 },
    { freq: 660, wave: 'triangle', durationSec: 0.28, delaySec: 0.18, gainPeak: 0.04 },
  ],
  navigate: [
    { freq: 340, wave: 'sine', durationSec: 0.075, delaySec: 0, gainPeak: 0.03 },
  ],
  modalOpen: [
    { freq: 420, wave: 'sine', durationSec: 0.12, delaySec: 0, gainPeak: 0.035 },
    { freq: 540, wave: 'triangle', durationSec: 0.14, delaySec: 0.04, gainPeak: 0.025 },
  ],
  send: [
    { freq: 460, wave: 'sine', durationSec: 0.1, delaySec: 0, gainPeak: 0.04 },
    { freq: 580, wave: 'sine', durationSec: 0.12, delaySec: 0.06, gainPeak: 0.035 },
  ],
  alert: [
    { freq: 528, wave: 'sine', durationSec: 0.22, delaySec: 0, gainPeak: 0.05 },
  ],
  wrong: [
    { freq: 230, wave: 'triangle', durationSec: 0.16, delaySec: 0, gainPeak: 0.04 },
  ],
};

const NATIVE_ASSET_TASBIH = require('../../assets/sounds/nafsi_tasbih.wav') as number;
const NATIVE_ASSET_CYCLE = require('../../assets/sounds/nafsi_journey_calm.wav') as number;
const NATIVE_ASSET_ALERT = require('../../assets/sounds/nafsi_chime_test.wav') as number;
const NATIVE_ASSET_SEND = require('../../assets/sounds/nafsi_community_warm.wav') as number;
const NATIVE_ASSET_WRONG = require('../../assets/sounds/nafsi_istighfar.wav') as number;

let sharedAudioCtx: AudioContext | null = null;
let nativeModeConfigured = false;

function getWebAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  try {
    if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
      if (sharedAudioCtx.state === 'suspended') {
        void sharedAudioCtx.resume().catch(() => undefined);
      }
      return sharedAudioCtx;
    }
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const Ctor = win.AudioContext || win.webkitAudioContext;
    if (!Ctor) return null;
    sharedAudioCtx = new Ctor();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playWarmWebAudioCue(cue: SoundCue): void {
  const ctx = getWebAudioContext();
  if (!ctx) return;

  try {
    const steps = CUE_RECIPES[cue];
    const now = ctx.currentTime;

    for (const step of steps) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = step.wave;
      osc.frequency.setValueAtTime(step.freq, now + step.delaySec);

      // فلتر منخفض التردد لإعطاء الصوت دفئاً وهدوءاً مريحاً للأذن
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(780, now + step.delaySec);
      filter.Q.setValueAtTime(0.8, now + step.delaySec);

      const startAt = now + step.delaySec;
      const endAt = startAt + step.durationSec;

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(step.gainPeak, startAt + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startAt);
      osc.stop(endAt + 0.02);
    }
  } catch {
    // استمرار صامت آمن
  }
}

async function playNativeForegroundCue(cue: SoundCue): Promise<void> {
  if (Platform.OS === 'web') return;

  let player: ReturnType<typeof createAudioPlayer> | null = null;
  try {
    if (!nativeModeConfigured) {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      });
      nativeModeConfigured = true;
    }

    const asset =
      cue === 'cycleComplete'
        ? NATIVE_ASSET_CYCLE
        : cue === 'alert' || cue === 'modalOpen'
          ? NATIVE_ASSET_ALERT
          : cue === 'send'
            ? NATIVE_ASSET_SEND
            : cue === 'wrong'
              ? NATIVE_ASSET_WRONG
              : NATIVE_ASSET_TASBIH;

    player = createAudioPlayer(asset);
    player.volume = cue === 'navigate' ? 0.22 : 0.36;
    player.play();
    setTimeout(() => {
      try {
        player?.remove();
      } catch {
        // تجاهل آمن
      }
    }, 2200);
  } catch {
    try {
      player?.remove();
    } catch {
      // تجاهل آمن
    }
  }
}

export async function playNafsiInteraction(cue: SoundCue): Promise<void> {
  const isMuted = useAppStore.getState().isMuted;
  if (isMuted) {
    return;
  }

  if (Platform.OS === 'web') {
    playWarmWebAudioCue(cue);
    return;
  }

  void playNativeForegroundCue(cue);

  try {
    if (cue === 'cycleComplete') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (cue === 'wrong') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (cue === 'alert') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // تجاهل آمن إن لم يدعم الجهاز الاهتزاز
  }
}
