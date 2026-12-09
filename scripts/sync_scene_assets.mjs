import fs from 'node:fs';
import path from 'node:path';

const KEYS = [
  'hero_oasis',
  'sea_foam',
  'paradise_plants',
  'autumn_tree',
  'heaven_treasure',
  'broken_chain',
  'heavy_scale',
  'r1',
  'r2',
  'r3',
  'r4',
  'r5',
  'r6',
];

const EXTS = ['.png', '.jpg', '.jpeg', '.webp'];
const scenesDir = path.join(process.cwd(), 'assets', 'images', 'scenes');
const outPath = path.join(process.cwd(), 'constants', 'sceneAssets.ts');

fs.mkdirSync(scenesDir, { recursive: true });
const files = fs.readdirSync(scenesDir);
const entries = [];
const found = [];

for (const key of KEYS) {
  const match = files.find((f) => {
    const lower = f.toLowerCase();
    return EXTS.some((ext) => lower === `${key}${ext}`);
  });
  if (match) {
    found.push(`${key} -> ${match}`);
    entries.push(`  ${key}: require('../assets/images/scenes/${match}'),`);
  } else {
    entries.push(`  ${key}: null,`);
  }
}

const content = `import type { ImageSourcePropType } from 'react-native';

export type SceneAssetKey =
${KEYS.map((k) => `  | '${k}'`).join('\n')};

export const SCENE_ASSETS: Record<SceneAssetKey, ImageSourcePropType | null> = {
${entries.join('\n')}
};
`;

fs.writeFileSync(outPath, content, 'utf8');
console.log('Linked 3D scene images:', found.length, found);
