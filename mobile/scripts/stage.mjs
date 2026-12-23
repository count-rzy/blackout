import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const mobile = resolve(fileURLToPath(new URL('..', import.meta.url)));
const root = resolve(mobile, '..');
const out = join(mobile, 'www');
const read = path => readFileSync(join(root, path), 'utf8');
for (const name of ['index.html', 'style.css', 'src/main.js', 'src/display.js', 'vendor/three.module.min.js']) {
  if (!existsSync(join(root, name))) throw new Error('Missing desktop source: ' + name);
}
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const name of ['LICENSE', 'NOTICE']) cpSync(join(root, name), join(out, name));
for (const name of ['src', 'vendor', 'below']) cpSync(join(root, name), join(out, name), {
  recursive: true, filter: path => !path.endsWith('.gitattributes'),
});
cpSync(join(root, 'below.html'), join(out, 'below.html'));
cpSync(join(root, 'style.css'), join(out, 'style.css'));
let html = read('index.html');
const head = `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no" />
    <script>window.__DEAD_SIGNAL_ANDROID__ = true;</script>`;
html = html.replace(/<meta name="viewport"[^>]*>/, head);
if (!html.includes('window.__DEAD_SIGNAL_ANDROID__')) throw new Error('Could not patch viewport');
html = html.replace('</head>', '<link rel="stylesheet" href="mobile-controls.css" />\n  </head>');
html = html.replace('</body>', '    <script type="module" src="mobile-controls.js"></script>\n  </body>');
writeFileSync(join(out, 'index.html'), html);
for (const name of ['mobile-controls.js', 'mobile-controls.css'])
  cpSync(join(mobile, 'src', name), join(out, name));
const displayPath = join(out, 'src', 'display.js');
const currentDisplay = readFileSync(displayPath, 'utf8');
const updatedDisplay = currentDisplay.replace('function lock() {',
  'function lock() {\n    if (window.__DEAD_SIGNAL_ANDROID__) return;');
if (updatedDisplay === currentDisplay) throw new Error('Desktop display lock hook changed: inspect before updating mobile');
writeFileSync(displayPath, updatedDisplay);
const mainPath = join(out, 'src', 'main.js');
const currentMain = readFileSync(mainPath, 'utf8');
const marker = "  document.addEventListener('mousemove', (e) => {";
const hooks = `  document.addEventListener('dead-signal:pause', pause);
  // Android-only copy: native touch input never controls the browser's pointer lock.
  document.addEventListener('dead-signal:look', (event) => {
    if (mode === 'play' && !panel.active) walker.look(event.detail.dx, event.detail.dy);
  });
  document.addEventListener('dead-signal:flash', () => {
    if (mode !== 'play' || panel.active) return;
    walker.move(0);
    if (attacks.press(sight())) cells();
    attacks.release();
  });
`;
if (currentMain.split(marker).length !== 2) throw new Error('Desktop mouse hook changed: inspect before updating mobile');
writeFileSync(mainPath, currentMain.replace(marker, hooks + marker)
  .replace("t('rmb') + ' — ' + t('flash')", "t('flash') + ' ×5'"));
const locale = join(out, 'src', 'locale.js');
writeFileSync(locale, readFileSync(locale, 'utf8').replaceAll('A D  ', '◀ ▶  ').replaceAll('W S  ', '▲ ▼  ')
  .replace(/\bE\b/g, '✓').replace(/\bQ\b/g, '↩'));
console.log('Staged offline Android web assets in mobile/www; desktop sources remain unchanged.');
