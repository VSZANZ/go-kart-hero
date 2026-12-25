import test from 'node:test';
import assert from 'node:assert/strict';
import { createAds } from '../src/ads.js';
import { adConfig, TEST_IDS } from '../scripts/ad-config.mjs';

function setup({ platform = 'android', consent, afterForm, tracking = 'notDetermined', fail = 0 }) {
  const calls = [];
  const sent = {};
  const AdMob = {
    async requestConsentInfo() { calls.push('consent'); if (fail-- > 0) throw new Error('offline'); return consent; },
    async showConsentForm() { calls.push('form'); return afterForm; },
    async trackingAuthorizationStatus() { return { status: tracking }; },
    async requestTrackingAuthorization() { calls.push('tracking'); },
    async initialize(o) { sent.init = o; calls.push('initialize'); },
    async showPrivacyOptionsForm() { calls.push('options'); },
  };
  return { calls, sent, ads: createAds({ AdMob, platform, config: { testing: true, ...TEST_IDS } }) };
}
const free = { status: 'NOT_REQUIRED', isConsentFormAvailable: false, canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' };
const needed = { status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false, privacyOptionsRequirementStatus: 'REQUIRED' };

test('no form where consent is not required, and AdMob starts only once', async () => {
  const { ads, calls, sent } = setup({ consent: free });
  assert.deepEqual(await Promise.all([ads.ready(), ads.ready()]), [true, true]);
  assert.deepEqual(calls, ['consent', 'initialize']);
  assert.equal(ads.privacyOptionsNeeded(), false);
  assert.equal(sent.init.tagForChildDirectedTreatment, false);
  assert.equal(sent.init.maxAdContentRating, 'ParentalGuidance');
});
test('Europe on iPhone: form, then tracking prompt, then AdMob', async () => {
  const { ads, calls } = setup({ platform: 'ios', consent: needed, afterForm: { ...needed, status: 'OBTAINED', canRequestAds: true } });
  assert.equal(await ads.ready(), true);
  assert.deepEqual(calls, ['consent', 'form', 'tracking', 'initialize']);
  assert.equal(ads.privacyOptionsNeeded(), true);
  assert.equal(ads.settings.rewardedId, TEST_IDS.ios.rewarded);
});
test('iPhone player who already answered is not asked again', async () => {
  const { ads, calls } = setup({ platform: 'ios', consent: free, tracking: 'denied' });
  assert.equal(await ads.ready(), true);
  assert.ok(!calls.includes('tracking'));
});
test('no consent means AdMob never starts', async () => {
  const { ads, calls } = setup({ consent: needed, afterForm: { ...needed } });
  assert.equal(await ads.ready(), false);
  assert.ok(!calls.includes('initialize'));
});
test('offline returns false, and the next call tries again', async () => {
  const { ads } = setup({ consent: free, fail: 1 });
  assert.equal(await ads.ready(), false);
  assert.equal(await ads.ready(), true);
});
test('changing privacy choices checks consent again', async () => {
  const { ads, calls } = setup({ consent: free });
  await ads.ready(); await ads.showPrivacyOptions(); await ads.ready();
  assert.deepEqual(calls, ['consent', 'initialize', 'options', 'consent', 'initialize']);
});
test('the check at start shows nothing, and copes with being offline', async () => {
  const { ads, calls } = setup({ consent: needed, fail: 1 });
  await ads.checkAtStart();
  assert.equal(ads.privacyOptionsNeeded(), false);
  await ads.checkAtStart();
  assert.equal(ads.privacyOptionsNeeded(), true);
  assert.deepEqual(calls, ['consent', 'consent']);
});
test('ads stay on test ids unless switched to live with valid ids', () => {
  assert.equal(adConfig({}).testing, true);
  assert.throws(() => adConfig({ ADS_LIVE: 'true', ADS_PLATFORM: 'android' }), /ADMOB_ANDROID_APP/);
  const env = { ADS_LIVE: 'true', ADS_PLATFORM: 'android', ADMOB_ANDROID_APP: 'ca-app-pub-1111111111111111~2222222222',
    ADMOB_ANDROID_REWARDED: 'ca-app-pub-1111111111111111/3333333333', ADMOB_ANDROID_INTERSTITIAL: 'ca-app-pub-1111111111111111/4444444444' };
  const live = adConfig(env);
  assert.equal(live.testing, false);
  assert.equal(live.android.rewarded, env.ADMOB_ANDROID_REWARDED);
  assert.throws(() => adConfig({ ...env, ADMOB_ANDROID_REWARDED: TEST_IDS.android.rewarded }), /test id/);
});
