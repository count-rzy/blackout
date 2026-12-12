import { preference, save, t } from './locale.js';

// Fullscreen may cause lock loss and a resize in either order. Accept a
// fallback drag gesture on denial. Never automatically retry after Esc.
export function display(canvas, pause, resize, notify) {
  const button = document.querySelector('#fullscreen');
  const notice = document.querySelector('#notice');
  const auto = document.querySelector('#auto');
  const assist = document.querySelector('#assist');
  for (const box of [auto, assist]) {
    box.checked = preference(box.id) === 'true';
    box.onchange = () => save(box.id, String(box.checked));
  }
  let changing = false, locking = false, grace = 0, active = false;
  function settle() { grace = performance.now() + 450; }
  function refresh() {
    button.textContent = t(document.fullscreenElement ? 'window' : 'full') + '  ·  Alt+Enter';
    notice.textContent = '';
  }
  async function toggle(inGame) {
    if (changing) return;
    changing = true;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      if (inGame) notify(t('denied'));
      else notice.textContent = t('denied');
    } finally {
      changing = false;
      settle();
    }
  }
  button.onclick = () => toggle(false);
  document.addEventListener('fullscreenchange', () => {
    settle();
    refresh();
    resize();
  });
  function denied() {
    locking = false;
    settle();
    notify(t('drag'));
  }
  function lock() {
    if (locking || document.pointerLockElement) return;
    locking = true;
    settle();
    try { canvas.requestPointerLock()?.catch(denied); }
    catch { denied(); }
  }
  document.addEventListener('pointerlockerror', denied);
  document.addEventListener('pointerlockchange', () => {
    locking = false;
    settle();
    if (!document.pointerLockElement) pause();
    else if (!active) document.exitPointerLock();
  });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  return {
    refresh, lock, toggle,
    get ready() {
      return !locking && !changing && document.hasFocus() && !document.hidden && performance.now() > grace;
    },
    get warnings() { return assist.checked; },
    async enter(first, playing) {
      active = true;
      if (first && auto.checked && !document.fullscreenElement) await toggle(true);
      if (playing()) lock();
    },
    release(final = false) {
      active = false;
      locking = false;
      if (document.pointerLockElement) document.exitPointerLock();
      if (final && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    },
  };
}
