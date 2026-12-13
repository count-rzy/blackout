// Android-only touch adapter. The web and Windows versions are never patched.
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
  const dx = (e.clientX - lastX) * 1.35, dy = (e.clientY - lastY) * 1.35;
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
    if (flash) document.dispatchEvent(new Event('dead-signal:flash'));
    else key(code, true);
  });
  button.addEventListener('pointerup', e => { e.preventDefault(); if (!flash) key(code, false); });
  button.addEventListener('pointercancel', () => { if (!flash) key(code, false); });
  button.addEventListener('lostpointercapture', () => { if (!flash) key(code, false); });
}
action($('#ds-use'), 'KeyE');
action($('#ds-jump'), 'Space');
action($('#ds-flash'), '', true);
action($('#ds-pause'), 'Escape');
for (const button of ui.querySelectorAll('#ds-puzzle button')) action(button, button.dataset.key);
function refresh() {
  const running = menu.hidden;
  ui.hidden = !running;
  $('#ds-puzzle').hidden = !running || reader.hidden;
  $('#ds-actions').hidden = !running || !reader.hidden;
  pad.hidden = !running || !reader.hidden;
  look.hidden = !running || !reader.hidden;
  rotate.hidden = window.innerWidth > window.innerHeight;
  if (!running || !reader.hidden) setKeys(new Set());
}
new MutationObserver(refresh).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
new MutationObserver(refresh).observe(reader, { attributes: true, attributeFilter: ['hidden'] });
window.addEventListener('resize', refresh);
window.addEventListener('blur', () => setKeys(new Set()));
document.addEventListener('visibilitychange', () => { if (document.hidden) setKeys(new Set()); });
window.addEventListener('contextmenu', e => e.preventDefault());
refresh();
