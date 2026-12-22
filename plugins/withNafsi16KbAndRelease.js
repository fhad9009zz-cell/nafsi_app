const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
} = require('expo/config-plugins');

const PROGUARD_MARKER_START = '# >>> nafsi-adhan-proguard-start >>>';
const PROGUARD_MARKER_END = '# <<< nafsi-adhan-proguard-end <<<';

const NAFSI_PROGUARD_RULES = [
  PROGUARD_MARKER_START,
  '# Protect Nafsi Adhan Alarm native module, BroadcastReceivers, Services, and PendingIntent targets from R8/ProGuard',
  '-keep class app.nafsi.adhan.** { *; }',
  '-keepclassmembers class app.nafsi.adhan.** { *; }',
  '-keepnames class app.nafsi.adhan.**',
  '-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod',
  '-dontwarn app.nafsi.adhan.**',
  PROGUARD_MARKER_END,
].join('\n');

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function upsertGradleProp(props, key, value) {
  const idx = props.findIndex((p) => p.type === 'property' && p.key === key);
  if (idx >= 0) props[idx].value = value;
  else props.push({ type: 'property', key, value });
}

module.exports = function withNafsi16KbAndRelease(config) {
  config = withGradleProperties(config, (cfg) => {
    upsertGradleProp(cfg.modResults, 'android.compileSdkVersion', '37');
    upsertGradleProp(cfg.modResults, 'android.targetSdkVersion', '36');
    upsertGradleProp(cfg.modResults, 'android.enableMinifyInReleaseBuilds', 'true');
    upsertGradleProp(cfg.modResults, 'android.enableShrinkResourcesInReleaseBuilds', 'true');
    upsertGradleProp(cfg.modResults, 'expo.useLegacyPackaging', 'false');
    upsertGradleProp(cfg.modResults, 'reactNativeArchitectures', 'arm64-v8a');
    upsertGradleProp(cfg.modResults, 'org.gradle.daemon', 'false');
    upsertGradleProp(cfg.modResults, 'org.gradle.jvmargs', '-Xmx2048m -XX:MaxMetaspaceSize=512m');
    upsertGradleProp(cfg.modResults, 'org.gradle.parallel', 'false');
    upsertGradleProp(cfg.modResults, 'org.gradle.workers.max', '1');
    upsertGradleProp(cfg.modResults, 'kotlin.daemon.jvm.options', '-Xmx512m');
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

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const proguardPath = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      let current = '';
      if (fs.existsSync(proguardPath)) {
        current = fs.readFileSync(proguardPath, 'utf8');
      } else {
        fs.mkdirSync(path.dirname(proguardPath), { recursive: true });
      }

      const markerRegex = new RegExp(
        `${escapeRegExp(PROGUARD_MARKER_START)}[\\s\\S]*?${escapeRegExp(PROGUARD_MARKER_END)}\\r?\\n?`,
        'g',
      );
      const cleaned = current.replace(markerRegex, '').trimEnd();
      const next =
        cleaned.length > 0 ? `${cleaned}\n\n${NAFSI_PROGUARD_RULES}\n` : `${NAFSI_PROGUARD_RULES}\n`;
      fs.writeFileSync(proguardPath, next, 'utf8');
      return cfg;
    },
  ]);

  config = withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app?.$) {
      app.$['android:allowBackup'] = 'false';
      app.$['android:fullBackupContent'] = 'false';
    }
    return cfg;
  });

  return config;
};