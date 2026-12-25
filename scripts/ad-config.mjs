// Ad ids come from repository variables. Anything missing falls back to Google's public test ids,
// and in that case the whole build stays on test ads.
export const TEST_IDS = {
  android: {
    app: 'ca-app-pub-3940256099942544~3347511713',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
  },
  ios: {
    app: 'ca-app-pub-3940256099942544~1458002511',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
  },
};
const FORMAT = { app: /^ca-app-pub-\d{16}~\d{10}$/, rewarded: /^ca-app-pub-\d{16}\/\d{10}$/, interstitial: /^ca-app-pub-\d{16}\/\d{10}$/ };

export function adConfig(env = process.env) {
  const live = env.ADS_LIVE === 'true';
  if (!live) return { testing: true, ...structuredClone(TEST_IDS) };
  // Each store has its own ids. A platform being built live must have all three.
  const wanted = env.ADS_PLATFORM ? [env.ADS_PLATFORM] : ['android', 'ios'];
  const out = { testing: false, ...structuredClone(TEST_IDS) };
  for (const platform of wanted) {
    for (const kind of ['app', 'rewarded', 'interstitial']) {
      const name = `ADMOB_${platform}_${kind}`.toUpperCase();
      const value = (env[name] ?? '').trim();
      if (!FORMAT[kind].test(value)) throw new Error(`ADS_LIVE is on, but ${name} is missing or is not a valid AdMob id.`);
      if (value === TEST_IDS[platform][kind]) throw new Error(`${name} is Google's test id, so it cannot be used for live ads.`);
      out[platform][kind] = value;
    }
  }
  return out;
}
