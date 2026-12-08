import type { ImageSourcePropType } from 'react-native';

export type SceneAssetKey =
  | 'hero_oasis'
  | 'sea_foam'
  | 'paradise_plants'
  | 'autumn_tree'
  | 'throne_treasure'
  | 'broken_ring'
  | 'heavy_scale'
  | 'r1'
  | 'r2'
  | 'r3'
  | 'r4'
  | 'r5'
  | 'r6';

export const SCENE_ASSETS: Record<SceneAssetKey, ImageSourcePropType | null> = {
  hero_oasis: require('../assets/images/scenes/hero_oasis.png'),
  sea_foam: null,
  paradise_plants: null,
  autumn_tree: null,
  throne_treasure: null,
  broken_ring: null,
  heavy_scale: null,
  r1: null,
  r2: null,
  r3: null,
  r4: null,
  r5: null,
  r6: null,
};
