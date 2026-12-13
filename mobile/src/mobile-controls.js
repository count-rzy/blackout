// Android-only touch adapter. The web and Windows versions are never patched.
import { t, language } from './src/locale.js';

const film = document.querySelector('#film');
const game = document.querySelector('#view');
const menu = document.querySelector('#menu');
const reader = document.querySelector('#reader');
if (!game || !menu || !reader) throw new Error('DEAD SIGNAL touch adapter: game elements missing');
const ui = document.createElement('div');
ui.id = 'ds-controls';
ui.hidden = true;
ui.innerHTML = `
  <div id="ds-look" aria-label="Look around"></div>
  <div id="ds-pad" aria-label="Move"><div id="ds-thumb"></div></div>
  <div id="ds-actions">
    <button id="ds-use" aria-label="Interact">E</button>
    <button id="ds-jump" aria-label="Jump">JUMP</button>
    <button id="ds-flash" aria-label="Defensive flash">FLASH</button>
  </div>
  <button id="ds-pause" aria-label="Pause">Ⅱ</button>
  <div id="ds-puzzle" hidden>
    <button data-key="KeyA" aria-label="Left">◀</button>
    <button data-key="KeyD" aria-label="Right">▶</button>
    <button data-key="KeyW" aria-label="Up">▲</button>
    <button data-key="KeyS" aria-label="Down">▼</button>
    <button data-key="KeyQ" aria-label="Back">Q</button>
    <button data-key="KeyE" aria-label="Confirm">E</button>
  </div>
`;
const rotate = document.createElement('div');
rotate.id = 'ds-rotate';
rotate.hidden = false;
rotate.textContent = 'Поверните телефон горизонтально · Rotate your phone';
document.body.append(ui, rotate);
const $ = selector => ui.querySelector(selector);
let active = new Set();
function key(code, down) {
  document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
    code, key: code.replace(/^Key/, ''), bubbles: true, cancelable: true
  }));
}
function setKeys(next) {
  for (const code of active) if (!next.has(code)) key(code, false);
  for (const code of next) if (!active.has(code)) key(code, true);
  active = next;
}
const pad = $('#ds-pad'), thumb = $('#ds-thumb');
let padPointer = null;
function padMove(e) {
  const r = pad.getBoundingClientRect();
  const x = (e.clientX - r.left - r.width / 2) / (r.width * 0.38);
  const y = (e.clientY - r.top - r.height / 2) / (r.height * 0.38);
  const length = Math.hypot(x, y);
  const dx = x / Math.max(1, length), dy = y / Math.max(1, length);
  thumb.style.left = (50 + dx * 30) + '%';
  thumb.style.top = (50 + dy * 30) + '%';
  const next = new Set();
  if (dy < -0.24) next.add('KeyW');
  if (dy > 0.24) next.add('KeyS');
  if (dx < -0.24) next.add('KeyA');
  if (dx > 0.24) next.add('KeyD');
  if (length > 0.82 && next.size) next.add('ShiftLeft');
  setKeys(next);
}
pad.addEventListener('pointerdown', e => {
  if (padPointer !== null) return;
  e.preventDefault(); padPointer = e.pointerId;
  pad.setPointerCapture(e.pointerId); padMove(e);
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId === padPointer) { e.preventDefault(); padMove(e); }
});
function padRelease(e) {
  if (e.pointerId !== padPointer) return;
  padPointer = null; thumb.style.left = thumb.style.top = '50%';
  setKeys(new Set());
}
pad.addEventListener('pointerup', padRelease);
pad.addEventListener('pointercancel', padRelease);
pad.addEventListener('lostpointercapture', padRelease);
const look = $('#ds-look');
let lookPointer = null, lastX = 0, lastY = 0;
look.addEventListener('pointerdown', e => {
  if (lookPointer !== null) return;
  e.preventDefault();
  lookPointer = e.pointerId; lastX = e.clientX; lastY = e.clientY;
  look.setPointerCapture(e.pointerId);
});
look.addEventListener('pointermove', e => {
  if (e.pointerId !== lookPointer || reader.hidden === false) return;
  e.preventDefault();
  // Fast swipes turn about 180 degrees across 40% of the screen.
  // Keep small corrections precise enough to track a rear encounter.
  const delta = e.clientX - lastX;
  const gain = Math.min(1, Math.abs(delta) / 12);
  const dx = delta * (1.4 + gain * (Math.PI / (0.0022 * innerWidth * 0.4) - 1.4));
  const dy = (e.clientY - lastY) * 1.65;
  lastX = e.clientX; lastY = e.clientY;
  document.dispatchEvent(new CustomEvent('dead-signal:look', { detail: { dx, dy } }));
});
function lookRelease(e) { if (e.pointerId === lookPointer) lookPointer = null; }
look.addEventListener('pointerup', lookRelease);
look.addEventListener('pointercancel', lookRelease);
look.addEventListener('lostpointercapture', lookRelease);
function action(button, code, flash = false) {
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    // Discrete actions complete even when the press hides its own button.
    if (flash) document.dispatchEvent(new Event('dead-signal:flash'));
    else {
      key(code, true);
      key(code, false);
    }
  });
}
action($('#ds-use'), 'KeyE');
action($('#ds-jump'), 'Space');
action($('#ds-flash'), '', true);
action($('#ds-pause'), 'Escape');
for (const button of ui.querySelectorAll('#ds-puzzle button')) action(button, button.dataset.key);
function release() {
  for (const [element, id] of [[pad, padPointer], [look, lookPointer]]) {
    if (id !== null && element.hasPointerCapture(id)) element.releasePointerCapture(id);
  }
  padPointer = lookPointer = null;
  thumb.style.left = thumb.style.top = '50%';
  setKeys(new Set());
}
function refresh() {
  rotate.hidden = innerWidth > innerHeight;
  if (!rotate.hidden && menu.hidden) document.dispatchEvent(new Event('dead-signal:pause'));
  ui.hidden = !menu.hidden || !rotate.hidden;
  if (!reader.hidden && $('#ds-puzzle').hidden) reader.querySelector('div').scrollTop = 0;
  const blocked = !reader.hidden || !film.hidden || ui.hidden;
  $('#ds-puzzle').hidden = reader.hidden;
  $('#ds-actions').hidden = pad.hidden = look.hidden = blocked;
  if (blocked) release();
}
function localize() {
  for (const name of ['jump', 'flash', 'use']) {
    const button = $('#ds-' + name);
    button.setAttribute('aria-label', t(name));
    if (name !== 'use') button.textContent = t(name);
  }
  const ru = language === 'ru';
  $('#ds-pause').setAttribute('aria-label', ru ? 'Пауза' : 'Pause');
  const labels = ru ? ['Влево', 'Вправо', 'Вверх', 'Вниз', 'Назад', 'Ввод'] :
    ['Left', 'Right', 'Up', 'Down', 'Back', 'Confirm'];
  ui.querySelectorAll('#ds-puzzle button').forEach((button, i) => button.setAttribute('aria-label', labels[i]));
  pad.setAttribute('aria-label', t('move'));
  look.setAttribute('aria-label', t('look'));
  document.querySelector('#controls').textContent = ru
    ? 'Левый стик — ходьба и бег у края. Ведите справа для обзора. E — действие.'
    : 'Left stick to walk, push to the edge to sprint. Drag on the right to look. E to interact.';
}
for (const element of [menu, reader, film])
  new MutationObserver(refresh).observe(element, { attributes: true, attributeFilter: ['hidden'] });
new MutationObserver(localize).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
window.addEventListener('resize', refresh);
window.addEventListener('blur', release);
window.addEventListener('pagehide', () => document.dispatchEvent(new Event('dead-signal:pause')));
document.addEventListener('dead-signal:pause', release);
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
window.addEventListener('contextmenu', e => e.preventDefault());
localize();
refresh();
