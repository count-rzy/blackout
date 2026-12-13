// Android-only touch adapter. The web and Windows versions are never patched.
import { t, language, preference, save } from './src/locale.js';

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
  <div id="ds-pad" aria-label="Move"><div id="ds-ring" hidden><div id="ds-thumb"></div></div></div>
  <div id="ds-actions">
    <button id="ds-use" aria-label="Interact">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M7 10a6 6 0 1 1 12 0M11 19V9a2 2 0 0 1 4 0v7-2a2 2 0 0 1 4 0v3-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v5l-3 7H13L5 19q-1-4 3-3l3 3Z"/>
      </svg>
    </button>
    <button id="ds-jump" aria-label="Jump">JUMP</button>
    <button id="ds-flash" aria-label="Defensive flash">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <g transform="rotate(36 16 16)">
          <path d="M9 9h14v4l-3.5 4v11h-7V17L9 13ZM10 13h12M16 19v2M16 5V2M10 6 8 3M22 6l2-3"/>
        </g>
      </svg>
    </button>
  </div>
  <button id="ds-pause" aria-label="Pause">Ⅱ</button>
  <div id="ds-puzzle" hidden>
    <button data-key="KeyA" aria-label="Left">◀</button>
    <button data-key="KeyD" aria-label="Right">▶</button>
    <button data-key="KeyW" aria-label="Up">▲</button>
    <button data-key="KeyS" aria-label="Down">▼</button>
    <button data-key="KeyQ" aria-label="Back">↩</button>
    <button data-key="KeyE" aria-label="Confirm">✓</button>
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
const pad = $('#ds-pad'), ring = $('#ds-ring'), thumb = $('#ds-thumb');
const look = $('#ds-look');
const owners = new Map();

// Each control owns one pointer until up, interruption or capture loss.
// Capture belongs to the zone, so crossing an action never fires it.
function bind(element, start, move, end) {
  element.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (owners.has(element) || e.button !== 0) return;
    element.setPointerCapture(e.pointerId);
    owners.set(element, e.pointerId);
    element.classList.add('pressed');
    start(e);
  });
  if (move) element.addEventListener('pointermove', e => {
    if (owners.get(element) === e.pointerId) move(e);
  });
  function finish(e) {
    if (owners.get(element) !== e.pointerId) return;
    owners.delete(element);
    element.classList.remove('pressed');
    end?.();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    element.addEventListener(event, finish);
}
let originX, originY, radius;
bind(pad, e => {
  const zone = pad.getBoundingClientRect();
  originX = e.clientX;
  originY = e.clientY;
  ring.style.left = (originX - zone.left) + 'px';
  ring.style.top = (originY - zone.top) + 'px';
  thumb.style.transform = '';
  ring.hidden = false;
  radius = ring.offsetWidth * 0.39;
}, e => {
  const x = (e.clientX - originX) / radius;
  const y = (e.clientY - originY) / radius;
  const length = Math.hypot(x, y);
  const scale = radius / Math.max(1, length);
  thumb.style.transform = 'translate(-50%, -50%) translate(' + x * scale + 'px,' + y * scale + 'px)';
  const next = new Set();
  if (length >= 0.18) {
    const threshold = length * Math.sin(Math.PI / 8);
    if (y < -threshold) next.add('KeyW');
    if (y > threshold) next.add('KeyS');
    if (x < -threshold) next.add('KeyA');
    if (x > threshold) next.add('KeyD');
    if (length >= 0.82) next.add('ShiftLeft');
  }
  setKeys(next);
}, () => {
  ring.hidden = true;
  setKeys(new Set());
});

document.querySelector('#sound').insertAdjacentHTML('beforebegin',
  '<label id="ds-speed"><span></span><output for="ds-sensitivity"></output>' +
  '<input id="ds-sensitivity" type="range" min="0.5" max="4" step="0.1"></label>');
const slider = document.querySelector('#ds-sensitivity');
const saved = Number(preference('touchSensitivity'));
slider.value = saved >= 0.5 && saved <= 4 ? saved : 2;
function showSpeed() {
  document.querySelector('#ds-speed output').value = slider.valueAsNumber.toFixed(1) + '×';
}
slider.addEventListener('input', () => {
  showSpeed();
  save('touchSensitivity', slider.value);
});
showSpeed();

let lastX, lastY;
bind(look, e => {
  lastX = e.clientX;
  lastY = e.clientY;
}, e => {
  if (!reader.hidden) return;
  // At 2×, 30% of the CSS viewport is a half-turn regardless of event rate or DPR.
  const gain = slider.valueAsNumber / 0.0022;
  const dx = (e.clientX - lastX) * gain * Math.PI / (0.6 * innerWidth);
  const dy = (e.clientY - lastY) * gain * 0.75 / innerHeight;
  lastX = e.clientX;
  lastY = e.clientY;
  document.dispatchEvent(new CustomEvent('dead-signal:look', { detail: { dx, dy } }));
});
function action(button, code, flash = false) {
  bind(button, () => {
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
  for (const [element, id] of owners) {
    if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
    element.classList.remove('pressed');
  }
  owners.clear();
  ring.hidden = true;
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
    if (name === 'jump') button.textContent = t(name);
  }
  const ru = language === 'ru';
  document.querySelector('#ds-speed span').textContent = ru ? 'Чувствительность' : 'Sensitivity';
  $('#ds-pause').setAttribute('aria-label', ru ? 'Пауза' : 'Pause');
  const labels = ru ? ['Влево', 'Вправо', 'Вверх', 'Вниз', 'Назад', 'Ввод'] :
    ['Left', 'Right', 'Up', 'Down', 'Back', 'Confirm'];
  ui.querySelectorAll('#ds-puzzle button').forEach((button, i) => button.setAttribute('aria-label', labels[i]));
  pad.setAttribute('aria-label', t('move'));
  look.setAttribute('aria-label', t('look'));
  document.querySelector('#controls').textContent = ru
    ? 'Коснитесь слева и ведите, чтобы идти. У края круга — бег. Обзор справа. Рука — действие, фонарь — вспышка.'
    : 'Drag on the left to walk, push to the rim to sprint. Drag on the right to look. Tap the hand to interact or the flashlight to flash.';
}
for (const element of [menu, reader, film])
  new MutationObserver(refresh).observe(element, { attributes: true, attributeFilter: ['hidden'] });
new MutationObserver(localize).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
window.addEventListener('resize', () => { release(); refresh(); });
window.addEventListener('orientationchange', release);
window.addEventListener('blur', release);
window.addEventListener('pagehide', () => document.dispatchEvent(new Event('dead-signal:pause')));
document.addEventListener('dead-signal:pause', release);
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
window.addEventListener('contextmenu', e => e.preventDefault());
localize();
refresh();
