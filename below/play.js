import { load } from './assets.js';
import { Vector3, MathUtils } from '../vendor/three.module.min.js';
import { language, preference, save } from '../src/locale.js';
import { startAudio, quiet, soundOn, ambience, step, cue, voice, locate } from '../src/audio.js';
import { stage, profiles } from './render.js';
import { build } from './world.js';
import { ground, clear, stations, use } from './route.js';
import { archive } from './archive.js';

const $ = (id) => document.getElementById(id),
  panel = document.querySelector('main'),
  canvas = $('world');
let ru = preference('belowLanguage', language) === 'ru',
  sound = preference('belowSound') !== 'off';
const t = (en, local) => (ru ? local : en);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches;
const display = { mobile, high: preference('belowResolution', mobile ? 'low' : 'high') === 'high' };
let quality = profiles[preference('belowQuality')] ? Number(preference('belowQuality')) : mobile ? 0 : 1;
let view = stage(canvas, profiles[quality], await load(quality === 0), display);
let { camera, torch } = view;
let world = build(view.scene, profiles[quality], ru, view.assets);
const state = { phase: 0 },
  keys = new Set(),
  direction = new Vector3();
let mode = 'menu',
  resume = 'intro',
  elapsed = 0,
  intro = 0,
  signal = 0,
  lift = 0,
  motor = -1;
let x = 0,
  z = 43,
  yaw = 0,
  pitch = -0.075,
  walk = 0,
  nextStep = 0,
  last = 0,
  frame,
  notice = '',
  until = 0;
function copy() {
  document.documentElement.lang = ru ? 'ru' : 'en';
  $('lang').textContent = ru ? 'EN' : 'RU';
  $('sound').textContent = sound ? t('Sound on', 'Звук вкл.') : t('Muted', 'Без звука');
  $('title').textContent =
    mode === 'end'
      ? t('END OF EXCERPT   /   05:24', 'КОНЕЦ ФРАГМЕНТА   /   05:24')
      : t('LIMESTONE QUARRY   /   NIGHT SHIFT', 'ИЗВЕСТНЯКОВЫЙ КАРЬЕР   /   НОЧНАЯ СМЕНА');
  $('help').textContent =
    mode === 'end'
      ? t(
          'The return channel recorded your footsteps seven minutes before you arrived.',
          'Обратный канал записал ваши шаги за семь минут до вашего прихода.',
        )
      : t(
          'Read the outage board on the left. Find the source of the transmission.',
          'Прочтите аварийную табличку слева на спуске. Найдите источник передачи.',
        ) +
        '\n\n' +
        t(
          'WASD · Shift run · Mouse / arrows look · E use · F light · Space skip intro · Esc pause',
          'WASD · Shift бег · Мышь / стрелки обзор · E действие · F фонарь · Пробел пропустить вступление · Esc пауза',
        );
  $('help').style.whiteSpace = 'pre-line';
  $('quality').replaceChildren(
    ...(ru
      ? ['Низкое · мобильное', 'Баланс', 'Высокое · кино']
      : ['Low · Mobile', 'Balanced', 'High · Cinematic']
    ).map((label, i) => new Option(label, i, false, i === quality)),
  );
  $('level').textContent = t('Graphics', 'Графика') + ' ';
  $('pixels').textContent = t('Resolution', 'Разрешение') + ' ';
  $('resolution').replaceChildren(
    ...[t('Low', 'Низкое'), t('High', 'Высокое')].map(
      (label, i) => new Option(label, i, false, !!i === display.high),
    ),
  );
  if (mobile && mode !== 'end')
    $('help').textContent =
      $('help').textContent.split('\n')[0] +
      ' ' +
      t(
        'Drag left to walk, right to look. E to interact, F for the light.',
        'Слева движение, справа обзор. E — действие, F — фонарь.',
      );
  $('skip').textContent = t('Skip', 'Пропустить');
  $('again').hidden = mode !== 'pause';
  $('again').textContent = t('Restart with intro', 'С начала со вступлением');
  $('start').textContent =
    mode === 'end'
      ? t('Replay', 'Повторить')
      : mode === 'pause'
        ? t('Resume', 'Продолжить')
        : t('Enter quarry', 'Спуститься в карьер');
}
function message(id) {
  return {
    note: t(
      'SHIFT LOG   /   Mill jammed. Isolate it at 01, then lift the gate at 02.',
      'ЖУРНАЛ   /   Дробилку заклинило. Отключите её на щите 01, затем откройте шлюз на 02.',
    ),
    power: t('Mill isolated. Lift circuit live.', 'Дробилка отключена. Привод шлюза под напряжением.'),
    door: t(
      'Interlock released. Follow the red line to the receiver.',
      'Блокировка снята. Идите вдоль красной трубы к приёмнику.',
    ),
    blocked: [
      t('Check the outage board uphill.', 'Проверьте аварийную табличку выше по дороге.'),
      t('Overload. Isolate the mill at 01.', 'Перегрузка. Отключите дробилку на щите 01.'),
      t('Use panel 02.', 'Используйте щит 02.'),
      t('Find the receiver.', 'Найдите приёмник.'),
    ][state.phase],
    lock: t('Mouse unavailable. Use arrows.', 'Мышь недоступна. Используйте стрелки.'),
    wheel: t('[The idle mill turns]', '[Остановленная дробилка проворачивается]'),
    signal: t('M. VALE   /   Relay Seven, are you there?', 'М. ВЕЙЛ   /   Седьмой, вы меня слышите?'),
    echo: t('RETURN   /   05:24   ·   [Your footsteps]', 'ОБРАТНЫЙ КАНАЛ   /   05:24   ·   [Ваши шаги]'),
  }[id];
}
function tell(id, seconds = 4) {
  notice = id;
  until = elapsed + seconds;
}
function hud(text) {
  if ($('hud').textContent === text) return;
  const span = document.createElement('span');
  span.textContent = text;
  $('hud').replaceChildren(...(text ? [span] : []));
}
function target() {
  camera.getWorldDirection(direction);
  return stations.findIndex(([a, h, b]) => {
    const delta = new Vector3(a, h + ground(b), b).sub(camera.position);
    return z > b && delta.length() < 2.65 && delta.normalize().dot(direction) > 0.72;
  });
}
function interact() {
  const id = target();
  if (id < 0) return;
  const event = use(state, id);
  tell(event);
  cue({ note: 'paper', power: 'power', door: 'door', signal: 'tune', blocked: 'fault' }[event], 5);
  if (event === 'signal') {
    mode = 'archive';
    signal = 0;
    voice(108, false);
  }
}
function stop(next) {
  if (!panel.hidden || mode === 'pause' || mode === 'end') return;
  resume = mode;
  mode = next;
  keys.clear();
  pointers.clear();
  $('touch').hidden = true;
  cancelAnimationFrame(frame);
  if (document.pointerLockElement) document.exitPointerLock();
  quiet();
  panel.hidden = false;
  $('dot').hidden = $('tape').hidden = true;
  $('fade').style.opacity = 0;
  hud('');
  copy();
}
function start() {
  if (mode === 'end') {
    location.reload();
    return;
  }
  if (!panel.hidden) {
    panel.hidden = true;
    mode = resume;
    soundOn(sound);
    startAudio()?.catch(() => {
      sound = false;
      soundOn(false);
    });
    if (!mobile)
      try {
        canvas.requestPointerLock().catch(() => tell('lock'));
      } catch {
        tell('lock');
      }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
function move(dt) {
  const key = (k) => Number(keys.has(k));
  yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 1.7;
  pitch = MathUtils.clamp(pitch + (key('ArrowUp') - key('ArrowDown')) * dt, -1.42, 1.42);
  const f = key('KeyW') - key('KeyS'),
    r = key('KeyD') - key('KeyA'),
    run = key('ShiftLeft') || key('ShiftRight');
  const distance = (dt * (run ? 5.1 : 2.85)) / (Math.hypot(f, r) || 1);
  const ox = x,
    oz = z,
    n = Math.ceil(distance / 0.055) || 1;
  for (let i = 0; i < n; i++) {
    const nx = x + ((r * Math.cos(yaw) - f * Math.sin(yaw)) * distance) / n;
    const nz = z - ((f * Math.cos(yaw) + r * Math.sin(yaw)) * distance) / n;
    if (clear(nx, z, lift >= 0.72)) x = nx;
    if (clear(x, nz, lift >= 0.72)) z = nz;
  }
  walk += Math.hypot(x - ox, z - oz);
  if (walk > nextStep) {
    step(z > 8 ? 'gravel' : z < 0 ? 'metal' : 'concrete', run);
    nextStep = walk + (run ? 1.52 : 1.06);
  }
  camera.position.set(x, ground(z) + 1.63 + (reduced ? 0 : 0.018 * Math.sin(walk * 6)), z);
  camera.rotation.set(pitch, yaw, reduced ? 0 : Math.sin(walk * 3) * 0.0028, 'YXZ');
  if (z < 24 && motor < 0 && state.phase < 2) {
    motor = elapsed;
    cue('grind');
    locate(-0.7, 0.7);
    tell('wheel', 2);
  }
}
function tick(now) {
  const dt = MathUtils.clamp((now - last) / 1000, 0, 0.09);
  last = now;
  elapsed += dt;
  if (state.phase >= 3) lift = Math.min(1, lift + dt * 0.56);
  let caption = '',
    flicker = false;
  $('touch').hidden = !mobile;
  $('skip').hidden = mode !== 'intro';
  $('actions').hidden = mode !== 'play';
  $('dot').hidden = mode !== 'play';
  $('tape').hidden = mode !== 'archive';
  if (mode === 'intro') {
    const before = intro;
    intro += dt;
    const ease = reduced ? 1 : MathUtils.smoothstep(intro, 0, 8);
    camera.position.set(-3 * (1 - ease), ground(43) + 1.63 + 6 * (1 - ease), 43);
    camera.rotation.set(0.13 - 0.205 * ease, 0.32 * (1 - ease), 0, 'YXZ');
    $('fade').style.opacity = 1 - MathUtils.smoothstep(intro, 0.7, 3.8);
    if (before < 1.6 && intro >= 1.6) cue('tune', 5);
    if (before < 4.8 && intro >= 4.8) voice(108, false);
    flicker = intro > 3.8 && intro < 4.6 && Math.sin(intro * 28) > 0;
    caption =
      intro > 4.8
        ? t('RELAY 07   /   87.6 MHz', 'РЕТРАНСЛЯТОР 07   /   87.6 МГц')
        : t('Space   /   Skip', 'Пробел   /   Пропустить');
    if (intro >= 8) {
      mode = 'play';
      $('fade').style.opacity = 0;
    }
  } else if (mode === 'play') {
    move(dt);
    const id = target();
    if (elapsed < until) caption = message(notice);
    if (id >= 0)
      caption +=
        (caption ? '\n' : '') +
        'E   /   ' +
        (ru
          ? ['Журнал смены', 'Отключить дробилку', 'Поднять шлюз', 'Воспроизвести архив']
          : ['Shift log', 'Isolate mill', 'Lift gate', 'Play archive'])[id];
  } else {
    const before = signal;
    signal += dt;
    archive($('tape'), signal);
    if (before < 3 && signal >= 3) voice(108, true);
    for (const beat of [4, 4.64, 5.28]) if (before < beat && signal >= beat) step('metal', false);
    caption = message(signal < 3 ? 'signal' : 'echo');
    if (signal > 6.1) $('tape').hidden = true;
    if (signal > 8) {
      stop('end');
      return;
    }
  }
  ambience(elapsed, z < 0, state.phase >= 2, 0, mode === 'archive');
  hud(caption);
  world.update(
    state.phase,
    lift,
    motor < 0 ? 0 : 5 * MathUtils.smoothstep(elapsed - motor, 0, 3),
    flicker,
    signal > 3 && signal < 7,
  );
  view.render();
  frame = requestAnimationFrame(tick);
}
const pointers = new Map();
const events = new AbortController();
function listen(node, name, fn) {
  node.addEventListener(name, fn, { signal: events.signal });
}
listen(window, 'keydown', (e) => {
  if (!panel.hidden || e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Escape') stop('pause');
  if (mode === 'intro' && e.code === 'Space') intro = 8;
  if (mode === 'play' && e.code === 'KeyE') interact();
  if (mode === 'play' && e.code === 'KeyF') {
    torch.visible = !torch.visible;
    cue('click');
  }
});
listen(window, 'keyup', (e) => keys.delete(e.code));
listen(document, 'mousemove', (e) => {
  if (document.pointerLockElement !== canvas || mode !== 'play') return;
  yaw -= e.movementX * 0.0022;
  pitch = MathUtils.clamp(pitch - e.movementY * 0.0022, -1.42, 1.42);
});
listen(window, 'blur', () => stop('pause'));
listen(document, 'pointerlockchange', () => {
  if (!document.pointerLockElement) stop('pause');
});
listen(document, 'visibilitychange', () => {
  if (document.hidden) stop('pause');
});
listen(window, 'resize', () => {
  view.resize();
  view.render();
});
listen(window, 'pagehide', (e) => {
  stop('pause');
  if (!e.persisted) {
    events.abort();
    view.dispose();
  }
});
listen(canvas, 'webglcontextlost', () => {
  stop('pause');
  $('start').textContent = t('Reload', 'Перезагрузить');
  $('start').onclick = () => location.reload();
});
if (mobile) {
  $('pauseTouch').onclick = () => stop('pause');
  $('skip').onclick = () => {
    if (mode === 'intro') intro = 8;
  };
  $('action').onpointerdown = () => {
    if (mode === 'play') interact();
  };
  $('light').onpointerdown = () => {
    torch.visible = !torch.visible;
    cue('click');
  };
  listen(canvas, 'pointerdown', (e) => {
    if (mode !== 'play') return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, walk: e.clientX < innerWidth * 0.46 });
  });
  listen(canvas, 'pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (p.walk) {
      for (const [key, on] of Object.entries({
        KeyW: dy < -12,
        KeyS: dy > 12,
        KeyA: dx < -12,
        KeyD: dx > 12,
        ShiftLeft: dy < -60,
      }))
        on ? keys.add(key) : keys.delete(key);
    } else {
      yaw -= dx * 0.006;
      pitch = MathUtils.clamp(pitch - dy * 0.006, -1.42, 1.42);
      p.x = e.clientX;
      p.y = e.clientY;
    }
  });
  for (const event of ['lostpointercapture', 'pointercancel', 'pointerup'])
    listen(canvas, event, (e) => {
      if (pointers.get(e.pointerId)?.walk) keys.clear();
      pointers.delete(e.pointerId);
    });
}
$('start').onclick = start;
$('again').onclick = () => location.reload();
$('resolution').onchange = () => {
  display.high = $('resolution').value === '1';
  save('belowResolution', display.high ? 'high' : 'low');
  view.resize();
  view.render();
};
$('quality').onchange = async () => {
  const next = Number($('quality').value);
  if (next === quality) return;
  const controls = ['quality', 'resolution', 'lang', 'again', 'start'];
  for (const id of controls) $(id).disabled = true;
  $('status').textContent = t('Loading materials…', 'Загрузка материалов…');
  let candidate;
  const shadows = view.renderer.shadowMap.enabled;
  try {
    const assets = await load(next === 0);
    if (events.signal.aborted) return;
    candidate = stage(canvas, profiles[next], assets, display, view.renderer);
    const replacement = build(candidate.scene, profiles[next], ru, assets);
    candidate.camera.position.copy(camera.position);
    candidate.camera.rotation.copy(camera.rotation);
    candidate.torch.visible = torch.visible;
    replacement.update(
      state.phase,
      lift,
      motor < 0 ? 0 : 5 * MathUtils.smoothstep(elapsed - motor, 0, 3),
      false,
      signal > 3 && signal < 7,
    );
    candidate.render();
    view.dispose(false);
    view = candidate;
    world = replacement;
    ({ camera, torch } = view);
    quality = next;
    save('belowQuality', String(quality));
    $('status').textContent = '';
  } catch (error) {
    candidate?.dispose(false);
    view.renderer.shadowMap.enabled = shadows;
    view.render();
    $('quality').value = String(quality);
    $('status').textContent = t(
      'Could not load. Previous quality kept.',
      'Загрузка не удалась. Сохранено прежнее качество.',
    );
    console.warn(error);
  } finally {
    for (const id of controls) $(id).disabled = false;
  }
};
camera.position.set(0, ground(43) + 1.63, 43);
camera.rotation.x = pitch;
world.update(0, 0, 0, false, false);
view.render();
copy();
$('start').disabled = false;
