const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

const extraAssets = ['db', 'riv', 'glb', 'gltf', 'wasm', 'ttf'];
config.resolver.assetExts = Array.from(
  new Set([...config.resolver.assetExts, ...extraAssets])
);

module.exports = withNativeWind(config, { input: './global.css' });
