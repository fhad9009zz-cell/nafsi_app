import { THREE_ENV_CHUNK_JS } from '@/components/stage/threeEnvChunk';
import { THREE_HERO_CHUNK_JS } from '@/components/stage/threeHeroChunk';
import { CUSTOM_CHARACTER_GLB_URL, GLB_ANIMATION_CLIPS } from '@/constants/model3d';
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
}

export interface Nafsi3DStageHandle {
  playAction: (action: StageActionType) => void;
  setCameraPreset: (preset: CameraPresetMode) => void;
  setAutoRotate: (enabled: boolean) => void;
}

export interface Nafsi3DStageProps extends ThreeScenePropsPayload {
  onSceneTap: (target?: SceneInteractionTarget, whisper?: string) => void;
}

export function buildNafsiThreeHtml(initial: ThreeScenePropsPayload): string {
  const safeInitial = JSON.stringify({
    ...initial,
    glbUrl: initial.glbUrl || CUSTOM_CHARACTER_GLB_URL,
    clipNames: GLB_ANIMATION_CLIPS,
  });

  return `<!DOCTYPE html>
<html lang="ar">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<style>
  html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:#0B0F14; touch-action:manipulation; user-select:none; -webkit-user-select:none; }
  canvas { display:block; width:100%; height:100%; }
</style>
<script>setTimeout(function(){ if(typeof THREE==="undefined"){ var msg=JSON.stringify({type:"ENGINE_FALLBACK",reason:"THREE_TIMEOUT"}); if(window.ReactNativeWebView&&window.ReactNativeWebView.postMessage) window.ReactNativeWebView.postMessage(msg); } }, 1200);</script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js"></script>
</head>
<body>
<script>
(function () {
  var INITIAL = ${safeInitial};
  function postToRN(payload) {
    var msg = JSON.stringify(payload);
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) window.ReactNativeWebView.postMessage(msg);
    else if (window.parent && window.parent !== window) window.parent.postMessage(msg, '*');
  }
  if (typeof THREE === 'undefined') {
    postToRN({ type: 'ENGINE_FALLBACK', reason: 'THREE_NOT_LOADED' });
    return;
  }
  try {
    var state = {
      gender: INITIAL.gender || 'male',
      phase: INITIAL.phase,
      posture: INITIAL.posture,
      evolutionLevel: INITIAL.evolutionLevel,
      auraBoost: INITIAL.auraBoost,
      transitiveStarsCount: INITIAL.transitiveStarsCount,
      glbUrl: INITIAL.glbUrl || '',
      paused: false,
      actionType: 'Idle',
      actionTimer: 0,
      actionDuration: 1.5,
      waterPulse: 0,
      floraPulse: 0,
      lanternPulse: 0,
      camTransitioning: false
    };
    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x7ca2b3, 0.019);

    var camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 190);
    camera.position.set(0.15, 2.35, 6.8);
    var camLookAt = new THREE.Vector3(0, 1.05, 0);
    camera.lookAt(camLookAt);

    var targetCamPos = new THREE.Vector3(0.15, 2.35, 6.8);
    var targetLookAt = new THREE.Vector3(0, 1.05, 0);

    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    document.body.appendChild(renderer.domElement);

    ${THREE_ENV_CHUNK_JS}
    ${THREE_HERO_CHUNK_JS}

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  } catch (err) {
    postToRN({ type: 'ENGINE_FALLBACK', reason: String(err) });
  }
})();
</script>
</body>
</html>`;
}
