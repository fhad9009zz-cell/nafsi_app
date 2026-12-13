import type {
  CharacterGender,
  CharacterPosture,
  DayAtmospherePhase,
} from '@/types/phase2';

export type SceneInteractionTarget =
  | 'hero'
  | 'water'
  | 'flora'
  | 'lantern'
  | 'sky';

export type CameraPresetMode = 'hero' | 'panorama';

export type StageActionType =
  | 'Tasbeeh'
  | 'Jump'
  | 'WaterRipple'
  | 'FloraBloom'
  | 'LanternGlow'
  | 'SkyGaze';

export interface ThreeScenePropsPayload {
  gender: CharacterGender;
  phase: DayAtmospherePhase;
  posture: CharacterPosture;
  evolutionLevel: 0 | 1 | 2 | 3 | 4;
  auraBoost: number;
  transitiveStarsCount: number;
  glbUrl?: string;
  latitude?: number;
  isQuranPlaying?: boolean;
  isDuaWindow?: boolean;
  sunnahDone?: boolean;
  dayProgressRatio?: number;
  isRaining?: boolean;
}

export interface Nafsi3DStageHandle {
  playAction: (action: StageActionType) => void;
  setCameraPreset: (preset: CameraPresetMode) => void;
  setAutoRotate: (enabled: boolean) => void;
}

export interface Nafsi3DStageProps extends ThreeScenePropsPayload {
  onSceneTap: (target?: SceneInteractionTarget, whisper?: string) => void;
}

export type NafsiSerenityStageHandle = Nafsi3DStageHandle;
export type NafsiSerenityStageProps = Omit<Nafsi3DStageProps, 'gender' | 'posture' | 'glbUrl'>;
