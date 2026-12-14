const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withNafsiAudioKeepAlive(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app?.service) {
      for (const svc of app.service) {
        if (svc.$?.['android:name'] === 'expo.modules.audio.service.AudioControlsService') {
          svc.$['android:stopWithTask'] = 'false';
          svc.$['android:exported'] = 'false';
        }
      }
    }
    return cfg;
  });
};
