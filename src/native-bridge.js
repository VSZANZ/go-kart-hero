// Runs before the game. Connects the game to the phone and handles ad consent.
// GKH_CONFIG is filled in by scripts/build-web.mjs.
import { Capacitor } from '@capacitor/core';
import { AdMob } from '@capacitor-community/admob';
import { App } from '@capacitor/app';
import { Haptics } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { createAds } from './ads.js';

const config = GKH_CONFIG;
const platform = Capacitor.getPlatform();

window.Capacitor = Capacitor;
Object.assign((Capacitor.Plugins ??= {}), {
  AdMob, App, Haptics, LocalNotifications, Preferences, SplashScreen, StatusBar,
});

const ads = createAds({ AdMob, platform, config: config.ads });

window.GKH = {
  store: true,
  platform,
  privacyUrl: config.privacyUrl,
  ads: ads.settings,
  adsReady: ads.ready,
  privacyOptionsNeeded: ads.privacyOptionsNeeded,
  showPrivacyOptions: ads.showPrivacyOptions,
};

if (Capacitor.isNativePlatform()) {
  ads.checkAtStart();
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {}); // light text on the dark game
}
