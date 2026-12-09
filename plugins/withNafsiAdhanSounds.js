const { withAndroidManifest } = require('expo/config-plugins');
const NAFSI_RAW_SOUNDS = [
  'adhan_makkah_haram', 'adhan_madinah_haram', 'adhan_yasser_dosari',
  'adhan_mansour_zahrani', 'adhan_raad_kurdi', 'adhan_muhammad_marwan', 'nafsi_adhan_chime',
];
module.exports = function withNafsiAdhanSounds(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application && cfg.modResults.manifest.application[0];
    if (!app) return cfg;
    if (!app['meta-data']) app['meta-data'] = [];
    for (const soundName of NAFSI_RAW_SOUNDS) {
      const metaKey = 'nafsi.sound.' + soundName;
      if (!app['meta-data'].some((item) => item.$ && item.$['android:name'] === metaKey)) {
        app['meta-data'].push({ $: { 'android:name': metaKey, 'android:resource': '@raw/' + soundName } });
      }
    }
    return cfg;
  });
};
