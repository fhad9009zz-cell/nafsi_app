const { withAppBuildGradle, withGradleProperties, withProjectBuildGradle } = require('expo/config-plugins');

function upsertGradleProp(props, key, value) {
  const idx = props.findIndex((p) => p.type === 'property' && p.key === key);
  if (idx >= 0) props[idx].value = value;
  else props.push({ type: 'property', key, value });
}

module.exports = function withNafsi16KbAndRelease(config) {
  config = withGradleProperties(config, (cfg) => {
    upsertGradleProp(cfg.modResults, 'android.enableMinifyInReleaseBuilds', 'true');
    upsertGradleProp(cfg.modResults, 'android.enableShrinkResourcesInReleaseBuilds', 'true');
    upsertGradleProp(cfg.modResults, 'expo.useLegacyPackaging', 'false');
    return cfg;
  });

  config = withProjectBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('28.0.13004108')) {
      contents = contents.replace(/ndkVersion\s*=\s*findProperty\(['"]android\.ndkVersion['"]\)\s*\?:\s*["'][^"']+["']/, 'ndkVersion = findProperty(\'android.ndkVersion\') ?: "28.0.13004108"');
    }
    contents = contents.replace(/compileSdkVersion\s*=\s*Integer\.parseInt\(findProperty\(['"]android\.compileSdkVersion['"]\)\s*\?:\s*['"]\d+['"]\)/, "compileSdkVersion = Integer.parseInt(findProperty('android.compileSdkVersion') ?: '35')");
    contents = contents.replace(/targetSdkVersion\s*=\s*Integer\.parseInt\(findProperty\(['"]android\.targetSdkVersion['"]\)\s*\?:\s*['"]\d+['"]\)/, "targetSdkVersion = Integer.parseInt(findProperty('android.targetSdkVersion') ?: '35')");
    cfg.modResults.contents = contents;
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('useLegacyPackaging')) {
      const block = `\n    packagingOptions {\n        jniLibs {\n            useLegacyPackaging = false\n        }\n    }`;
      contents = contents.replace(/android\s*\{/, `android {${block}`);
    } else {
      contents = contents.replace(/useLegacyPackaging\s*=\s*true/g, 'useLegacyPackaging = false');
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  return config;
};
