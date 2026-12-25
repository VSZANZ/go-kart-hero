// Puts the game and the phone bridge into www/, and writes the AdMob app ids into both app projects.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { build } from 'esbuild';
import { adConfig } from './ad-config.mjs';

const root = new URL('../', import.meta.url);
const file = (path) => new URL(path, root);
const app = JSON.parse(await readFile(file('app.config.json'), 'utf8'));
const { android, ios, testing } = adConfig();

const bundle = await build({
  entryPoints: [file('src/native-bridge.js').pathname],
  bundle: true, minify: true, format: 'iife', target: ['es2020'], write: false,
  define: { GKH_CONFIG: JSON.stringify({ privacyUrl: app.privacyUrl, ads: { testing, android, ios } }) },
});

const game = await readFile(file('game/index.html'), 'utf8');
const marker = /<head[^>]*>/i;
if (!marker.test(game)) throw new Error('game/index.html has no <head>, so the phone bridge cannot be added.');
const html = game.replace(marker, (head) => `${head}<script src="native-bridge.js"></script>`);

await rm(file('www/'), { recursive: true, force: true });
await mkdir(file('www/'), { recursive: true });
await writeFile(file('www/index.html'), html);
await writeFile(file('www/native-bridge.js'), bundle.outputFiles[0].text);
await writeFile(file('android/app/src/main/res/values/admob.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="admob_app_id" translatable="false">${android.app}</string>\n</resources>\n`);
await writeFile(file('ios/ads.xcconfig'), `ADMOB_APP_ID = ${ios.app}\n`);
console.log(`Built www/ with ${testing ? 'TEST' : 'LIVE'} ads.`);
