import { mkdirSync, readFileSync, writeFileSync, cpSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const mobile = resolve(fileURLToPath(new URL('..', import.meta.url)));
const android = join(mobile, 'android');
const manifestPath = join(android, 'app', 'src', 'main', 'AndroidManifest.xml');
if (!existsSync(manifestPath)) throw new Error('Generate Android first: npx cap add android');
const manifest = readFileSync(manifestPath, 'utf8');
const updated = manifest.replace(/\s+android:screenOrientation="landscape"/g, '').replace(/(<activity\b[^>]*android:name="\.MainActivity")/,
  '$1 android:screenOrientation="landscape"');
if (!updated.includes('android:screenOrientation="landscape"'))
  throw new Error('MainActivity manifest entry changed; apply landscape orientation manually');
writeFileSync(manifestPath, updated);
const dst = join(android, 'app', 'src', 'main', 'java', 'com', 'count', 'rzy', 'deadsignal');
mkdirSync(dst, { recursive: true });
cpSync(join(mobile, 'native', 'MainActivity.java'), join(dst, 'MainActivity.java'));
console.log('Android landscape orientation and immersive activity configured.');
