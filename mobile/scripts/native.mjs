import { mkdirSync, readFileSync, writeFileSync, cpSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const mobile = resolve(fileURLToPath(new URL('..', import.meta.url)));
const android = join(mobile, 'android');
const gradle = join(android, 'app', 'build.gradle');
const app = readFileSync(gradle, 'utf8');
if (!app.includes('applicationId "com.count.rzy.deadsignal"') ||
    !/versionCode [12]\b/.test(app) || !/versionName "1\.[01]"/.test(app))
  throw Error('Unexpected Android template or version');
writeFileSync(gradle, app.replace(/versionCode [12]\b/, 'versionCode 2')
  .replace(/versionName "1\.[01]"/, 'versionName "1.1"'));
const manifestPath = join(android, 'app', 'src', 'main', 'AndroidManifest.xml');
if (!existsSync(manifestPath)) throw new Error('Generate Android first: npx cap add android');
const manifest = readFileSync(manifestPath, 'utf8');
const entry = /<activity\b[^>]*android:name="\.MainActivity"[^>]*>/g;
if (manifest.match(entry)?.length !== 1) throw new Error('Expected one MainActivity');
const updated = manifest.replace(entry, tag => {
  const clean = tag.replace(/\s+android:screenOrientation="[^"]*"/g, '');
  return clean.replace('android:name=".MainActivity"', '$& android:screenOrientation="landscape"');
});
writeFileSync(manifestPath, updated);
const dst = join(android, 'app', 'src', 'main', 'java', 'com', 'count', 'rzy', 'deadsignal');
mkdirSync(dst, { recursive: true });
cpSync(join(mobile, 'native', 'MainActivity.java'), join(dst, 'MainActivity.java'));
console.log('Android landscape orientation and immersive activity configured.');
