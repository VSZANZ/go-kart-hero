// The game is for players aged 13 and over, so ads are not tagged as child-directed.
// Order matters: consent form (Europe and UK), then the iPhone tracking prompt, then AdMob starts.
// No ad may be requested unless ready() has resolved to true.
export function createAds({ AdMob, platform, config }) {
  const ids = config[platform] ?? config.android;
  const settings = { rewardedId: ids.rewarded, interstitialId: ids.interstitial, testing: config.testing };
  let started = null;
  let needsPrivacyOptions = false;

  const note = (info) => {
    needsPrivacyOptions = info?.privacyOptionsRequirementStatus === 'REQUIRED';
    return info;
  };

  async function start() {
    let info = note(await AdMob.requestConsentInfo());
    if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = note(await AdMob.showConsentForm());
    if (!info.canRequestAds) return false;
    if (platform === 'ios') {
      // If AdMob's own iPhone message already asked, the status is no longer notDetermined.
      const { status } = await AdMob.trackingAuthorizationStatus();
      if (status === 'notDetermined') await AdMob.requestTrackingAuthorization();
    }
    await AdMob.initialize({
      initializeForTesting: config.testing,
      maxAdContentRating: 'ParentalGuidance',
      tagForChildDirectedTreatment: false,
    });
    return true;
  }

  // Google asks for this at every start. It shows nothing, but tells the game whether to offer ad choices.
  async function checkAtStart() {
    try { note(await AdMob.requestConsentInfo()); } catch (error) { console.warn('Consent check failed', error); }
  }

  // Resolves true when ads may be shown. A failure (for example offline) is retried on the next call.
  function ready() {
    started ??= start().then(
      (ok) => { if (!ok) started = null; return ok; },
      (error) => { console.warn('Ads are not available', error); started = null; return false; },
    );
    return started;
  }

  async function showPrivacyOptions() {
    try {
      await AdMob.showPrivacyOptionsForm();
      started = null; // the choice may have changed, so check consent again before the next ad
      return true;
    } catch (error) {
      console.warn('Privacy choices could not open', error);
      return false;
    }
  }

  return { settings, checkAtStart, ready, showPrivacyOptions, privacyOptionsNeeded: () => needsPrivacyOptions };
}
