# Go Kart Hero

The Android and iPhone app project for Go Kart Hero. The game is one file, `game/index.html`. [Capacitor](https://capacitorjs.com) wraps it as an app.

Copyright VSZANZ. All rights reserved. The code is public so that it can be built here. That is not permission to copy or republish the game.

| Path | What it is |
| --- | --- |
| `game/index.html` | The game. Replace this file to update it. |
| `src/` | Connects the game to the phone, and handles ad consent. |
| `android/`, `ios/` | The two app projects. |
| `app.config.json` | Privacy policy address. |
| `docs/privacy.html` | Privacy policy page. |

## Building

- **Every push** builds a test app for Android and the iPhone simulator. Download the Android one from the run's page under Artifacts.
- **Release** (Actions > Release > Run workflow) builds the signed Google Play file, or signs the iPhone app and sends it to App Store Connect.
- On a computer: `npm ci`, `npm test`, `npm run sync`, then open `android/` in Android Studio, or `ios/App/App.xcodeproj` in Xcode.

Change `version` in `package.json` for each store release. The build number goes up by itself.

## Secrets and settings

These are set in GitHub under Settings > Secrets and variables > Actions. **Never put a key or password in a file here.**

| Secrets | Used for |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` | Google Play upload key: a PFX, P12 or JKS file, and its password |
| `APPLE_API_KEY_BASE64`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID`, `APPLE_TEAM_ID` | Signing and sending the iPhone app |

| Variables | Used for |
| --- | --- |
| `ADMOB_ANDROID_APP`, `ADMOB_ANDROID_REWARDED`, `ADMOB_ANDROID_INTERSTITIAL` | Android ads |
| `ADMOB_IOS_APP`, `ADMOB_IOS_REWARDED`, `ADMOB_IOS_INTERSTITIAL` | iPhone ads |

Builds use Google's test ads unless **live_ads** is ticked in the Release workflow. A live build stops if an id is missing or is a test id.
