const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

function upsertGradleProp(props, key, value) {
  const idx = props.findIndex((p) => p.type === 'property' && p.key === key);
  if (idx >= 0) props[idx].value = value;
  else props.push({ type: 'property', key, value });
}

module.exports = function withNafsi16KbAndRelease(config) {
  const profile = process.env.EAS_BUILD_PROFILE || '';
  const archs =
    profile === 'apk' || profile === 'preview'
      ? 'arm64-v8a'
      : 'armeabi-v7a,arm64-v8a';

  config = withGradleProperties(config, (cfg) => {
    upsertGradleProp(cfg.modResults, 'android.compileSdkVersion', '37');
    upsertGradleProp(cfg.modResults, 'android.targetSdkVersion', '36');
    upsertGradleProp(cfg.modResults, 'android.enableMinifyInReleaseBuilds', 'true');
    upsertGradleProp(cfg.modResults, 'android.enableShrinkResourcesInReleaseBuilds', 'true');
    upsertGradleProp(cfg.modResults, 'expo.useLegacyPackaging', 'false');
    upsertGradleProp(cfg.modResults, 'reactNativeArchitectures', archs);
    upsertGradleProp(cfg.modResults, 'org.gradle.jvmargs', '-Xmx2048m -XX:MaxMetaspaceSize=512m');
    upsertGradleProp(cfg.modResults, 'org.gradle.parallel', 'false');
    upsertGradleProp(cfg.modResults, 'org.gradle.workers.max', '1');
    upsertGradleProp(cfg.modResults, 'kotlin.daemon.jvm.options', '-Xmx1024m');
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
