import React, { Suspense, memo, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  OrbitControls,
  useAnimations,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';

export type CharacterAction = 'Idle' | 'Jump' | 'Wave';
export type PrayerPeriod = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

interface CharacterProps {
  currentAction: CharacterAction;
  modelUrl: string;
  onTapScene: () => void;
  onActionFinished: () => void;
}

const CharacterModel = memo(function CharacterModel({
  currentAction,
  modelUrl,
  onTapScene,
  onActionFinished,
}: CharacterProps) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(modelUrl);
  const { actions, mixer } = useAnimations(animations, group);
  const { invalidate } = useThree();
  const previousAction = useRef<CharacterAction | null>(null);
  const lastFrameTime = useRef(0);

  useEffect(() => {
    const next = actions[currentAction];
    if (!next) return;

    const prevName = previousAction.current;
    if (prevName && actions[prevName] && prevName !== currentAction) {
      actions[prevName].fadeOut(0.35);
    }

    next.reset().fadeIn(0.35);
    if (currentAction === 'Idle') {
      next.setLoop(THREE.LoopRepeat, Infinity);
    } else {
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
    }
    next.play();
    previousAction.current = currentAction;
    invalidate();
  }, [currentAction, actions, invalidate]);

  useEffect(() => {
    const handleFinished = () => {
      if (currentAction !== 'Idle') {
        onActionFinished();
      }
    };
    mixer.addEventListener('finished', handleFinished);
    return () => {
      mixer.removeEventListener('finished', handleFinished);
    };
  }, [mixer, currentAction, onActionFinished]);

  // تقليص التحديث في وضع demand إلى 30 إطاراً/ثانية بدلاً من 120 لمنع سخونة الجهاز
  useFrame((state) => {
    const now = state.clock.elapsedTime;
    if (now - lastFrameTime.current >= 1 / 30) {
      lastFrameTime.current = now;
      invalidate();
    }
  });

  return (
    <primitive
      ref={group}
      object={scene}
      scale={1.2}
      position={[0, -1, 0]}
      onClick={(e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        onTapTasbeehSafe(onTapScene);
      }}
    />
  );
});

function onTapTasbeehSafe(cb: () => void) {
  cb();
}

function DemandOrbitControls() {
  const { invalidate } = useThree();
  return (
    <OrbitControls
      enableZoom={false}
      enablePan={false}
      maxPolarAngle={Math.PI / 2}
      minPolarAngle={Math.PI / 3}
      onChange={() => invalidate()}
    />
  );
}

interface NafsiHeroSceneWebProps {
  action: CharacterAction;
  prayerPeriod: PrayerPeriod;
  modelUrl?: string;
  onTap: () => void;
  onActionFinished: () => void;
}

export const NafsiHeroScene = memo(function NafsiHeroScene({
  action,
  prayerPeriod,
  modelUrl = '/models/nafsi-character.glb',
  onTap,
  onActionFinished,
}: NafsiHeroSceneWebProps) {
  const [isVisible, setIsVisible] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisChange = () => setIsVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  const lightColor =
    prayerPeriod === 'asr' || prayerPeriod === 'maghrib'
      ? '#FFD9A0'
      : prayerPeriod === 'isha'
      ? '#7B9ACC'
      : '#FFF6E8';

  const lightIntensity = prayerPeriod === 'isha' ? 0.8 : 1.35;

  return (
    <Canvas
      shadows
      frameloop={isVisible ? 'demand' : 'never'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.6, 4.5], fov: 45 }}
      style={{ width: '100%', height: '100%', borderRadius: 24 }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 8, 5]} intensity={lightIntensity} color={lightColor} castShadow />
      <Environment preset={prayerPeriod === 'isha' ? 'night' : 'sunset'} />
      <Suspense fallback={null}>
        <CharacterModel
          currentAction={action}
          modelUrl={modelUrl}
          onTapScene={onTap}
          onActionFinished={onActionFinished}
        />
      </Suspense>
      <ContactShadows position={[0, -1, 0]} opacity={0.4} scale={8} blur={2} />
      <DemandOrbitControls />
    </Canvas>
  );
});
