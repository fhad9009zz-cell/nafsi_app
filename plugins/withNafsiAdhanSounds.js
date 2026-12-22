const fs = require('fs');
const path = require('path');
const {
  IOSConfig,
  withAndroidManifest,
  withDangerousMod,
  withXcodeProject,
} = require('expo/config-plugins');

const ANDROID_SOUNDS = [
  'adhan_makkah_haram.mp3',
  'adhan_madinah_haram.mp3',
  'adhan_yasser_dosari.mp3',
  'adhan_mansour_zahrani.mp3',
  'adhan_raad_kurdi.mp3',
  'adhan_muhammad_marwan.mp3',
  'adhan_alafasy.mp3',
  'adhan_makkah_fajr.mp3',
  'adhan_madinah_fajr.mp3',
  'nafsi_adhan_chime.wav',
];

// iOS UNNotificationSound supports CAF/WAV/AIFF only; exclude .mp3 files from the IPA bundle
const IOS_SOUNDS = [
  'adhan_makkah_haram_ios.caf',
  'adhan_madinah_haram_ios.caf',
  'adhan_yasser_dosari_ios.caf',
  'adhan_mansour_zahrani_ios.caf',
  'adhan_raad_kurdi_ios.caf',
  'adhan_muhammad_marwan_ios.caf',
  'adhan_alafasy_ios.caf',
  'adhan_makkah_fajr_ios.caf',
  'adhan_madinah_fajr_ios.caf',
  'nafsi_adhan_chime.wav',
];

module.exports = function withNafsiAdhanSounds(config) {
  config = withDangerousMod(config, [
    'android',
    (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const rawDir = path.join(projectRoot, 'android', 'app', 'src', 'main', 'res', 'raw');
      fs.mkdirSync(rawDir, { recursive: true });
      for (const fileName of ANDROID_SOUNDS) {
        const src = path.join(projectRoot, 'assets', 'sounds', fileName);
        if (!fs.existsSync(src)) {
          throw new Error(`Missing Android adhan sound file: ${src}`);
        }
        fs.copyFileSync(src, path.join(rawDir, fileName));
      }
      return cfg;
    },
  ]);

  config = withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application && cfg.modResults.manifest.application[0];
    if (!app) return cfg;
    app['meta-data'] = app['meta-data'] || [];
    for (const fileName of ANDROID_SOUNDS) {
      const baseName = path.parse(fileName).name;
      const metaKey = `nafsi.sound.${baseName}`;
      if (!app['meta-data'].some((item) => item.$ && item.$['android:name'] === metaKey)) {
        app['meta-data'].push({
          $: {
            'android:name': metaKey,
            'android:resource': `@raw/${baseName}`,
          },
        });
      }
    }
    return cfg;
  });

  config = withXcodeProject(config, (cfg) => {
    const projectRoot = cfg.modRequest.projectRoot;
    const projectName = cfg.modRequest.projectName;
    if (!projectName) return cfg;

    const sourceRoot = IOSConfig.Paths.getSourceRoot(projectRoot);
    fs.mkdirSync(sourceRoot, { recursive: true });

    let xcodeProject = cfg.modResults;
    for (const fileName of IOS_SOUNDS) {
      const src = path.join(projectRoot, 'assets', 'sounds', fileName);
      if (!fs.existsSync(src)) {
        throw new Error(`Missing iOS adhan sound file: ${src}`);
      }
      fs.copyFileSync(src, path.join(sourceRoot, fileName));
      const relPath = `${projectName}/${fileName}`;
      if (!xcodeProject.hasFile(relPath)) {
        xcodeProject = IOSConfig.XcodeUtils.addResourceFileToGroup({
          filepath: relPath,
          groupName: projectName,
          isBuildFile: true,
          project: xcodeProject,
        });
      }
    }
    cfg.modResults = xcodeProject;
    return cfg;
  });

  return config;
};