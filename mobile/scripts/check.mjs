import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out = resolve('www');
for (const p of ['index.html', 'LICENSE', 'NOTICE', 'vendor/LICENSE', 'style.css', 'src/main.js', 'src/display.js',
  'src/locale.js', 'vendor/three.module.min.js', 'mobile-controls.css', 'mobile-controls.js'])
  if (!existsSync(resolve(out, p))) throw new Error('Missing Android asset: ' + p);
const html = readFileSync(resolve(out, 'index.html'), 'utf8');
const controls = readFileSync(resolve(out, 'mobile-controls.js'), 'utf8');
const code = readFileSync(resolve(out, 'src/main.js'), 'utf8');
if (!html.includes('__DEAD_SIGNAL_ANDROID__') || !html.includes('mobile-controls.js'))
  throw new Error('Mobile bootstrap not present');
for (const key of ['KeyW', 'KeyE', 'KeyQ', 'Space', 'Escape'])
  if (!controls.includes(key)) throw new Error('Missing touch binding: ' + key);
if (!code.includes("dead-signal:look") || !code.includes("dead-signal:flash"))
  throw new Error('Android event handlers missing');
for (const name of ['director', 'difficulty', 'events', 'player', 'audio', 'listener', 'chapters', 'menu']) {
  const file = 'src/' + name + '.js';
  if (!readFileSync(resolve(out, file)).equals(readFileSync(resolve('..', file))))
    throw Error('Android must use the shared gameplay module: ' + file);
}
for (const file of ['below.html', ...readdirSync('../below').filter(n => n.endsWith('.js')).map(n => 'below/' + n)]) {
  if (!readFileSync(resolve(out, file)).equals(readFileSync(resolve('..', file))))
    throw Error('Chapter II missing or modified: ' + file);
}
const manifest = JSON.parse(readFileSync('../below/manifest.json'));
for (const [file, entry] of Object.entries(manifest)) {
  const bytes = readFileSync(resolve(out, 'below/assets', file));
  if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) throw Error(file);
}
console.log('Both chapters staged with', Object.keys(manifest).length, 'verified quarry assets.');
