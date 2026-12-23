import { figure } from './figure.js';
import { guidance } from './navigation.js';
import { mount } from './mount.js';
import { soundscape } from './acoustics.js';
import { createEnemy, think, noise, volume } from './entity.js';
import { act, checkpoint, fresh, goal, saves, safe } from './mission.js';
import { feedback } from './feedback.js';
import { body, jump, integrate, stick } from './movement.js';
import { load } from './assets.js';
import { Vector3, MathUtils } from '../vendor/three.module.min.js';
import { language, preference, save } from '../src/locale.js';
import { startAudio, quiet, soundOn, ambience, step, cue, voice, locate } from '../src/audio.js';
import { stage, profiles } from './render.js';
import { build } from './world.js';
import { ground, visible, stations } from './route.js';
import { archive } from './archive.js';

const $ = (id) => document.getElementById(id),
  panel = document.querySelector('main'),
  canvas = $('world');
let ru = preference('belowLanguage', language) === 'ru',
  sound = preference('belowSound') !== 'off';
const t = (en, local) => (ru ? local : en);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = window.Capacitor?.getPlatform?.() === 'android' ||
  (navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches);
const display = { mobile, high: preference('belowResolution', mobile ? 'low' : 'high') === 'high' };
let quality = profiles[preference('belowQuality')] ? Number(preference('belowQuality')) : mobile ? 0 : 1;
let view = stage(canvas, profiles[quality], await load(quality === 0), display);
let { camera, torch } = view;
let world = build(view.scene, profiles[quality], ru, view.assets);
const walker = body();
const harness = mount();
const mix = soundscape();
const state = fresh(),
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
          'WASD walk · Shift run · C crouch · E use · F light · Space jump / skip · Tab log · Esc pause',
          'WASD ходьба · Shift бег · C присесть · E действие · F фонарь · Пробел прыжок / пропуск · Tab журнал · Esc пауза',
        );
  $('help').style.whiteSpace = 'pre-line';
  $('quality').replaceChildren(
    ...(ru
      ? [mobile ? 'Низкое' : 'Низкое · мобильное', 'Баланс', 'Высокое · кино']
      : [mobile ? 'Low' : 'Low · Mobile', 'Balanced', 'High · Cinematic']
    ).map((label, i) => new Option(label, i, false, i === quality)),
  );
  $('level').textContent = t('Graphics', 'Графика') + ' ';
  $('sensitivity').textContent = t('Look speed', 'Обзор');
  $('difficulty').options[0].textContent = t('Easy', 'Легко');
  $('difficulty').options[1].textContent = t('Hardcore', 'Хардкор');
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
        'Drag left to walk, right to look. ↓ crouch, ↑ jump, E use, F light, ☷ log.',
        'Слева движение, справа обзор. ↓ присесть, ↑ прыжок, E действие, F фонарь, ☷ журнал.',
      );
  const hush = t('The Black Listener is blind. The first sound draws it in. The next starts a hunt. Crouch and move away quietly.',
    'Чёрный Слушатель слеп. На первый звук он идёт, на повторный бежит. Присядьте и тихо уйдите с места шума.');
  if (mode === 'menu') $('help').textContent += '\n\n' + hush;
  $('crouch').setAttribute('aria-label', t('Crouch', 'Присесть'));
  $('jump').setAttribute('aria-label', t('Jump', 'Прыжок'));
  $('action').setAttribute('aria-label', t('Use', 'Действие'));
  $('light').setAttribute('aria-label', t('Light', 'Фонарь'));
  $('mapTouch').setAttribute('aria-label', t('Log', 'Журнал'));
  $('closePanel').textContent = mobile ? t('Close', 'Закрыть') : t('Q · Close', 'Q · Закрыть');
  $('stationControls').textContent = mobile ? t('Tap a control below', 'Нажмите на нужную кнопку') :
    t('A / D · select    E · confirm', 'A / D · выбор    E · подтвердить');
  $('skip').textContent = t('Skip', 'Пропустить');
  $('difficulty').value = level;
  $('difficulty').hidden = mode !== 'menu';
  $('rules').textContent =
    mode === 'menu'
      ? level === 'easy'
        ? t('Easy · More checkpoints, route hints', 'Легко · Частые точки и подсказки')
        : t('Hardcore · One checkpoint at security', 'Хардкор · Одна точка на посту охраны')
      : $('difficulty').selectedOptions[0].textContent + '  /  ' + (slot?.point || 'A');
  $('continue').hidden = !(mode === 'menu' ? db.read(level) : mode === 'pause');
  $('continue').textContent =
    mode === 'menu' ? t('Continue', 'Продолжить') : t('Restore checkpoint', 'С контрольной точки');
  $('again').hidden = mode !== 'pause' && mode !== 'death';
  $('again').textContent = t('Restart with intro', 'С начала со вступлением');
  $('start').textContent =
    mode === 'end'
      ? t('Replay', 'Повторить')
      : mode === 'pause'
        ? t('Resume', 'Продолжить')
        : t('New run', 'Новый забег');
  if (mode === 'death') {
    $('title').textContent = t('SIGNAL LOST', 'СИГНАЛ ПОТЕРЯН');
    $('help').textContent = hush;
    $('start').textContent = t('Retry · ', 'Возродиться · ') + slot.point;
  }
  if (mode === 'pause')
    $('help').textContent = [feedback(state, t).objective, feedback(state, t).journal, hush].filter(Boolean).join('\n\n');
  if (mode === 'end') {
    $('title').textContent = t('TRANSMITTED · 05:24', 'ПЕРЕДАНО · 05:24');
    $('help').textContent =
      t(
        'The next shift answers in your voice. “Don’t open the gate.”',
        'Следующая смена отвечает вашим голосом. «Не открывай шлюз».',
      ) +
      '  /  ' +
      Math.floor(elapsed - runStart) +
      t(' s · this attempt', ' с · эта попытка');
  }
}
function message(id) {
  return (
    {
      custom: written,
      lock: t('Drag with left mouse or use arrows', 'Обзор — ЛКМ или стрелки'),
      wheel: t('[Unpowered mill turns]', '[Мельница вращается без питания]'),
      signal: t('M. VALE / Relay Seven, are you there?', 'М. ВЕЙЛ / Седьмой, вы меня слышите?'),
      echo: t('05:24 / Your footsteps', '05:24 / Ваши шаги'),
    }[id] || ''
  );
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
    const d = delta.length();
    return (
      z > b &&
      d <= 2.15 &&
      delta.normalize().dot(direction) >= (d < 1 ? 0.69 : 0.87) &&
      visible({ x, z }, { x: a, z: b }, flags(), 0.12)
    );
  });
}
let level = preference('belowMode') === 'hardcore' ? 'hardcore' : 'easy';
let enemy = createEnemy(level, { x, z }, {});
let drawEnemy = figure(view.scene),
  slot = null,
  device = -1,
  selection = 0,
  goalUntil = 0,
  savedUntil = 0,
  deathTime = 0,
  decoyAt = 0,
  clock = 0;
let runStart = 0;
let persisted = false,
  stamp = '',
  written = '',
  lastStage = '';
const db = saves({ getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) });
function flags() {
  return { ...state, gate: state.gate && lift >= 0.72 };
}
let pulse = 0, pulseUntil = 0, lure = null, jumping = false;
let guide = null, guideKey = '', guideTime = 0;
function emit(percent, source = { x, z }) {
  if (elapsed >= pulseUntil || percent >= pulse) {
    pulse = percent;
    pulseUntil = elapsed + (percent >= volume.use ? 0.72 : 0.34);
  }
  noise(enemy, source, percent, flags());
}
function crouch() {
  if (mode !== 'play' || device >= 0 || !walker.grounded) return;
  walker.crouched = !walker.crouched;
  if (pulse <= volume.run) pulseUntil = 0;
  $('crouch').setAttribute('aria-pressed', String(walker.crouched));
  nextStep = walk;
}
function leap() {
  if (!jump(walker)) return;
  jumping = true;
  emit(volume.jump);
}
function redraw() {
  world.update(
    state.access ? 3 : state.gate ? 3 : state.mill ? 2 : 0,
    lift,
    motor < 0 ? 0 : 5 * MathUtils.smoothstep(elapsed - motor, 0, 3),
    false,
    false,
  );
  world.sectorUpdate(state, x, z);
  drawEnemy(enemy, elapsed);
}
function restart(record) {
  closeDevice(false);
  Object.assign(state, record ? record.data : fresh(level));
  const point = record?.point || 'A';
  [x, z] = safe[point];
  yaw = 0;
  pitch = -0.075;
  Object.assign(walker, body(z));
  harness.reset();
  pulse = pulseUntil = guideTime = 0;
  guideKey = '';
  lure = guide = null;
  jumping = false;
  $('crouch').setAttribute('aria-pressed', 'false');
  walk = nextStep = signal = elapsed = until = deathTime = decoyAt = savedUntil = 0;
  motor = -1;
  lift = state.gate ? 1 : 0;
  intro = record ? 8 : 0;
  runStart = 0;
  resume = record ? 'play' : 'intro';
  slot = record || { point, data: { ...state } };
  if (!record) db.write(state, 'A');
  enemy = createEnemy(level, { x, z }, flags());
  lastStage = enemy.stage;
  torch.visible = true;
  keys.clear();
  goalUntil = record ? 6 : 14;
  mode = 'menu';
  $('fade').style.opacity = 0;
  camera.position.set(x, ground(z) + 1.62, z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  redraw();
  start();
}
function showObjective(duration = 5) {
  goalUntil = elapsed + duration;
  stamp = '';
}
function updateHud() {
  const active = mode === 'play' && device < 0;
  const compass = $('compass');
  const current = goal(state);
  const board = current === 'both' && !state.read;
  compass.hidden = !active || level !== 'easy';
  if (!compass.hidden) {
    const id = board ? 0 : {
      both: x > 0 ? 5 : 4, mill: 4, pump: 5, feed: 1, lift: 2, archive: 3,
      record: 7, security: 6, exit: 8,
    }[current];
    const key = [id, state.gate && lift >= 0.72, state.drain, state.access, state.escape].join('/');
    if (elapsed >= guideTime || key !== guideKey) {
      guide = guidance({ x, z }, id, flags());
      guideKey = key;
      guideTime = elapsed + 0.24;
    }
    if (!guide) compass.hidden = true;
    else {
      const bearing = Math.atan2(guide.x - x, z - guide.z) + yaw;
      $('needle').style.transform = 'rotate(' + bearing + 'rad)';
      const tag = [t('Board', 'Табличка'), '01', '02', 'H', 'C', 'D', 'G', 'F', 'I'][id];
      const label = tag + ' · ' + (guide.near ? t('Aim here', 'Наведите точку') : guide.distance + t(' m', ' м'));
      if ($('waypoint').textContent !== label) $('waypoint').textContent = label;
    }
  }
  $('objective').hidden = !active || (elapsed > goalUntil && elapsed > savedUntil);
  if (!$('objective').hidden) {
    const id = [ru, goal(state), savedUntil > elapsed, level, state.read, state.record].join('/');
    if (stamp !== id) {
      const ui = feedback(state, t);
      $('objective').textContent =
        ui.objective +
        (level === 'easy' && ui.hint ? '\n' + ui.hint : '') +
        (savedUntil > elapsed
          ? '\n' +
            (persisted
              ? t('Checkpoint ', 'Контрольная точка ')
              : t('Session only ', 'Только в этой сессии ')) +
            slot.point
          : '');
      stamp = id;
    }
  }
  const threat = $('threat'), meter = $('noiseLevel');
  $('telemetry').classList.toggle('panel', device >= 0);
  $('touch').classList.toggle('panel', device >= 0);
  meter.hidden = mode !== 'play';
  if (!meter.hidden) {
    const level = elapsed < pulseUntil ? pulse : 0;
    const stance = (walker.crouched ? t('Crouched', 'Сидя') : t('Noise', 'Шум'));
    if ($('stance').textContent !== stance) $('stance').textContent = stance;
    if ($('volume').textContent !== level + '%') {
      $('volume').textContent = level + '%';
      meter.style.setProperty('--level', level + '%');
      meter.style.setProperty('--ink', level >= 70 ? '#ff8060' : '#a5dad3');
    }
  }
  threat.hidden = mode !== 'play' || enemy.stage === 'patrol' || enemy.stage === 'dead';
  if (!threat.hidden) {
    const label = enemy.hold ? t('Contact!', 'Он рядом!') :
      enemy.stage === 'hunt' ? t('Hunt · leave quietly', 'Охота · тихо отойдите') :
      enemy.stage === 'search' ? t('Searching · stay quiet', 'Ищет · не шумите') :
        t('Noise heard · crouch ', 'Шум услышан · присядьте ') + (mobile ? '↓' : 'C');
    if (threat.textContent !== label) threat.textContent = label;
  }
  $('actions').hidden = !active;
  $('dot').hidden = !active;
}
function journal() {
  if (mode !== 'play' || device >= 0) return;
  const ui = feedback(state, t);
  showObjective(7);
  written = ui.journal || t('C west   /   D east   /   H centre', 'C запад   /   D восток   /   H центр');
  tell('custom', 6);
}
function closeDevice(lock = true) {
  if (device < 0) return;
  device = -1;
  $('station').hidden = true;
  keys.clear();
  pointers.clear();
  if (lock && !mobile && mode === 'play') canvas.requestPointerLock()?.catch(() => {});
}
function showPanel() {
  const ui = feedback(state, t),
    [text, opts] = ui.panel(device);
  $('machine').textContent = ui.names[device];
  $('dial').textContent = text;
  $('choices').replaceChildren(
    ...opts.map(([key, label], i) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.className = selection === i ? 'selected' : '';
      button.onclick = () => operate(device, key);
      return button;
    }),
  );
}
function report(event, seconds = 4) {
  written = feedback(state, t).messages[event] || '';
  tell('custom', seconds);
}
function operate(id, key) {
  if (mode !== 'play' || id < 0) return;
  if ([9, 10, 12].includes(id) && elapsed < decoyAt) {
    report('cooldown');
    return;
  }
  const event = act(state, id, key);
  const loud = ['decoy', 'fault', 'door', 'drain', 'signal', 'mill', 'pump', 'security'].includes(event);
  emit(loud ? volume.alarm : event === 'click' ? volume.switch : volume.use);
  const error = event === 'fault' || event === 'blocked' || event === 'feed';
  if (event === 'click' || event === 'reset' || (error && device >= 0)) {
    cue(event === 'fault' ? 'fault' : 'click');
    $('error').textContent = error ? feedback(state, t).messages[event] : '';
    showPanel();
    return;
  }
  closeDevice();
  if (event === 'decoy') {
    decoyAt = elapsed + 12;
    cue('grind');
    // A delayed second pulse lets the player leave the machine in silence.
    lure = { x, z, at: elapsed + 1.8 };
  } else
    cue(
      {
        note: 'paper',
        mill: 'power',
        door: 'door',
        signal: 'tune',
        record: 'paper',
        trace: 'paper',
        pump: 'valve',
        drain: 'release',
        security: 'relay',
        end: 'send',
      }[event] || 'click',
      5,
    );
  const point = checkpoint(state, event);
  if (point) {
    slot = { point, data: { ...state } };
    persisted = db.write(state, point);
    savedUntil = elapsed + 2;
  }
  if (event === 'signal') {
    mode = 'archive';
    signal = 0;
    voice(108, false);
    keys.clear();
    pointers.clear();
    $('stick').hidden = true;
  }
  if (event === 'end') {
    stop('end');
    return;
  }
  report(event, ['note', 'record', 'trace'].includes(event) ? 8 : 4);
  showObjective();
}
function interact() {
  if (device >= 0) {
    operate(device, feedback(state, t).panel(device)[1][selection][0]);
    return;
  }
  const id = target();
  if (id < 0) return;
  if (
    (id === 4 && !state.mill) ||
    (id === 5 && !state.pump) ||
    id === 1 ||
    (id === 6 && state.record && !state.access) ||
    (id === 3 && state.access && !state.escape)
  ) {
    emit(volume.use);
    device = id;
    selection = 0;
    keys.clear();
    pointers.clear();
    $('stick').hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
    $('station').hidden = false;
    $('error').textContent = '';
    showPanel();
    return;
  }
  operate(id);
}
function danger(dt) {
  if (lure && elapsed >= lure.at) {
    noise(enemy, lure, volume.alarm, flags());
    cue('grind');
    lure = null;
  }
  think(enemy, { x, z }, dt, flags());
  if (enemy.stage !== lastStage) {
    lastStage = enemy.stage;
    if (lastStage === 'investigate') cue('click');
    if (lastStage === 'hunt') cue('grind');
    if (lastStage === 'dead') {
      closeDevice(false);
      cue('caught');
      deathTime = 0;
      mode = 'dying';
      keys.clear();
    }
  }
  if (enemy.route.length && Math.hypot(x - enemy.x, z - enemy.z) < 14 && elapsed >= clock) {
    clock = elapsed + (enemy.stage === 'hunt' ? 0.36 : 0.81);
    locate(
      Math.max(-1, Math.min(1, ((enemy.x - x) * Math.cos(yaw) - (enemy.z - z) * Math.sin(yaw)) / 8)),
      0.46,
    );
  }
}
function stop(next) {
  if (!panel.hidden || ['pause', 'end', 'death'].includes(mode)) return;
  closeDevice(false);
  $('compass').hidden = $('noiseLevel').hidden = true;
  $('objective').hidden = $('threat').hidden = true;
  resume = mode;
  mode = next;
  keys.clear();
  pointers.clear();
  $('stick').hidden = true;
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
    restart(null);
    return;
  }
  if (!panel.hidden) {
    panel.hidden = true;
    clock = elapsed;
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
    run = !walker.crouched && (key('ShiftLeft') || key('ShiftRight'));
  const result = integrate(walker, x, z, yaw, f, r, run, dt, flags());
  const dx = result.x - x, dz = result.z - z;
  if (walker.grounded) walk += Math.hypot(dx, dz);
  ({ x, z } = result);
  if (result.landed || (walker.grounded && walk > nextStep)) {
    if (result.landed || !walker.crouched) {
      step(z > 8 ? 'gravel' : z < 0 ? 'metal' : 'concrete', run, result.landed);
      if (!result.landed || !jumping) emit(result.landed ? volume.jump : run ? volume.run : volume.walk);
    }
    if (result.landed) jumping = false;
    nextStep = walk + (result.landed ? 0.62 : run ? 1.32 : 0.87);
  }
  harness.follow(camera, x, z, walker, yaw, pitch, dx, dz, result.landed, elapsed, dt, reduced);
  if (z < 24 && motor < 0 && !state.mill) {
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
  if (state.gate) lift = Math.min(1, lift + dt * 0.56);
  let caption = '',
    flicker = false;
  $('touch').hidden = !mobile;
  $('skip').hidden = mode !== 'intro' && mode !== 'archive';
  $('actions').hidden = mode !== 'play';
  $('dot').hidden = mode !== 'play';
  $('tape').hidden = mode !== 'archive';
  if (mode === 'intro') {
    const before = intro;
    intro += dt;
    const ease = reduced ? 1 : MathUtils.smoothstep(intro, 0, 8);
    camera.position.set(-3 * (1 - ease), ground(43) + 1.62 + 6 * (1 - ease), 43);
    camera.rotation.set(0.13 - 0.205 * ease, 0.32 * (1 - ease), 0, 'YXZ');
    $('fade').style.opacity = 1 - MathUtils.smoothstep(intro, 0.7, 3.8);
    if (before < 1.6 && intro >= 1.6) cue('tune', 5);
    if (before < 4.8 && intro >= 4.8) voice(108, false);
    flicker = intro > 3.8 && intro < 4.6 && Math.sin(intro * 28) > 0;
    caption =
      intro > 4.8
        ? t('RELAY 07   /   87.6 MHz', 'РЕТРАНСЛЯТОР 07   /   87.6 МГц')
        : mobile ? '' : t('Space   /   Skip', 'Пробел   /   Пропустить');
    if (intro >= 8) {
      mode = 'play';
      runStart = elapsed;
      $('fade').style.opacity = 0;
    }
  } else if (mode === 'play') {
    if (device < 0) move(dt);
    danger(dt);
    const id = device < 0 ? target() : -1;
    for (const key of ['dot', 'action']) $(key).classList.toggle('ready', id >= 0);
    if (elapsed < until && device < 0) caption = message(notice);
    if (id >= 0) caption += (caption ? '\n' : '') + 'E  /  ' + feedback(state, t).names[id];
  } else if (mode === 'dying') {
    deathTime += dt;
    $('fade').style.opacity = Math.min(1, deathTime / 0.85);
    if (deathTime >= 1.2) {
      stop('death');
      return;
    }
  } else {
    const before = signal;
    signal += dt;
    archive($('tape'), signal);
    if (before < 3 && signal >= 3) voice(108, true);
    for (const beat of [4, 4.64, 5.28]) if (before < beat && signal >= beat) step('metal', false);
    caption = message(signal < 3 ? 'signal' : 'echo');
    if (signal > 6.1) $('tape').hidden = true;
    if (signal > 8) {
      mode = 'play';
      keys.clear();
      $('tape').hidden = true;
      report('escape', 6);
      showObjective(8);
      emit(volume.alarm);
      cue('door');
    }
  }
  ambience(elapsed, z < 0, state.mill, 0, mode === 'archive');
  mix(x, z, yaw, state, elapsed);
  updateHud();
  hud(caption);
  world.update(
    state.mill ? 2 : 0,
    lift,
    motor < 0 ? 0 : 5 * MathUtils.smoothstep(elapsed - motor, 0, 3),
    flicker,
    signal > 3 && signal < 7,
  );
  world.sectorUpdate(state, x, z);
  drawEnemy(enemy, elapsed);
  view.render();
  frame = requestAnimationFrame(tick);
}
const pointers = new Map();
const events = new AbortController();
function listen(node, name, fn) {
  node.addEventListener(name, fn, { signal: events.signal });
}
listen(window, 'keydown', (e) => {
  if (e.altKey && e.code === 'Enter') {
    e.preventDefault();
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    )?.catch(() => {});
    return;
  }
  if (!panel.hidden || e.repeat) return;
  if (e.code === 'Tab') {
    e.preventDefault();
    journal();
    return;
  }
  if (e.code === 'Space' && mode === 'archive') {
    signal = 8;
    return;
  }
  if (device >= 0) {
    e.preventDefault();
    if (['Escape', 'KeyQ'].includes(e.code)) {
      closeDevice();
      return;
    }
    const opts = feedback(state, t).panel(device)[1];
    if (['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'].includes(e.code)) {
      selection = (selection + (['KeyA', 'ArrowLeft'].includes(e.code) ? -1 : 1) + opts.length) % opts.length;
      showPanel();
    } else if (['KeyE', 'Enter'].includes(e.code)) interact();
    else if (opts.some(([k]) => k === e.key)) operate(device, e.key);
    return;
  }
  keys.add(e.code);
  if (e.code === 'Escape' && mode !== 'dying') stop('pause');
  if (mode === 'intro' && e.code === 'Space') intro = 8;
  if (mode === 'play' && e.code === 'Space') {
    e.preventDefault();
    leap();
  }
  if (e.code === 'KeyC') crouch();
  if (mode === 'play' && e.code === 'KeyE') interact();
  if (mode === 'play' && e.code === 'KeyF') {
    torch.visible = !torch.visible;
    cue('click');
  }
});
listen(window, 'keyup', (e) => keys.delete(e.code));
listen(document, 'mousemove', (e) => {
  if (device >= 0 || (document.pointerLockElement !== canvas && !(e.buttons & 1)) || mode !== 'play') return;
  yaw -= e.movementX * 0.0022;
  pitch = MathUtils.clamp(pitch - e.movementY * 0.0022, -1.42, 1.42);
});
listen(canvas, 'mousedown', (e) => {
  if (!mobile && e.button === 0 && mode === 'play' && device < 0 && !document.pointerLockElement)
    canvas.requestPointerLock()?.catch(() => tell('lock'));
});
listen(document, 'dead-signal:pause', () => stop('pause'));
listen(window, 'blur', () => stop('pause'));
listen(document, 'pointerlockchange', () => {
  if (!document.pointerLockElement && device < 0 && !['dying', 'death'].includes(mode)) stop('pause');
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
$('gain').value = preference('belowGain', preference('touchSensitivity', '2') || '2');
$('gain').oninput = () => save('belowGain', $('gain').value);
$('gainLabel').hidden = !mobile;
if (mobile) {
  $('crouch').onpointerdown = crouch;
  $('jump').onpointerdown = () => {
    if (mode === 'play') leap();
  };
  $('pauseTouch').onclick = () => stop('pause');
  $('skip').onclick = () => {
    if (mode === 'intro') intro = 8;
    else if (mode === 'archive') signal = 8;
  };
  $('action').onpointerdown = () => {
    if (mode === 'play') interact();
  };
  $('light').onpointerdown = () => {
    torch.visible = !torch.visible;
    cue('click');
  };
  listen(canvas, 'pointerdown', (e) => {
    if (mode !== 'play' || device >= 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * 0.46) {
      if ([...pointers.values()].some(p => p.walk)) return;
      $('stick').hidden = false;
      $('stick').style.left = e.clientX + 'px';
      $('stick').style.top = e.clientY + 'px';
      $('thumb').style.transform = '';
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, walk: e.clientX < innerWidth * 0.46 });
  });
  listen(canvas, 'pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (p.walk) {
      const radius = $('stick').offsetWidth * 0.39;
      for (const [key, on] of Object.entries(stick(dx, dy, radius))) on ? keys.add(key) : keys.delete(key);
      const ratio = Math.min(1, radius / (Math.hypot(dx, dy) || 1));
      $('thumb').style.transform = 'translate(' + dx * ratio + 'px,' + dy * ratio + 'px)';
    } else {
      yaw -= (dx * Number($('gain').value) * Math.PI) / (0.6 * innerWidth);
      pitch = MathUtils.clamp(pitch - (dy * Number($('gain').value) * 0.75) / innerHeight, -1.42, 1.42);
      p.x = e.clientX;
      p.y = e.clientY;
    }
  });
  for (const event of ['lostpointercapture', 'pointercancel', 'pointerup'])
    listen(canvas, event, (e) => {
      if (pointers.get(e.pointerId)?.walk) {
        keys.clear();
        $('stick').hidden = true;
      }
      pointers.delete(e.pointerId);
    });
}
$('mapTouch').onclick = () => journal();
$('sound').onclick = () => {
  sound = !sound;
  soundOn(sound);
  save('belowSound', sound ? 'on' : 'off');
  copy();
};
$('lang').onclick = () => {
  ru = !ru;
  save('belowLanguage', ru ? 'ru' : 'en');
  world.translate(ru);
  copy();
  view.render();
};
$('closePanel').onclick = () => closeDevice();
$('difficulty').onchange = (e) => {
  level = e.target.value;
  save('belowMode', level);
  copy();
};
$('continue').onclick = () => restart(mode === 'menu' ? db.read(level) : slot);
$('start').onclick = () => {
  if (mode === 'menu' || mode === 'end') {
    if (
      mode === 'menu' &&
      db.read(level)?.point !== 'A' &&
      db.read(level) &&
      !confirm(t('Replace saved run?', 'Заменить сохранённый забег?'))
    )
      return;
    restart(null);
  } else if (mode === 'death') restart(slot);
  else start();
};
$('again').onclick = () => {
  if (confirm(t('Restart this run?', 'Начать забег заново?'))) restart(null);
};
$('resolution').onchange = () => {
  display.high = $('resolution').value === '1';
  save('belowResolution', display.high ? 'high' : 'low');
  view.resize();
  view.render();
};
$('quality').onchange = async () => {
  const next = Number($('quality').value);
  if (next === quality) return;
  const controls = ['continue', 'difficulty', 'quality', 'resolution', 'lang', 'again', 'start'];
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
      state.mill ? 2 : 0,
      lift,
      motor < 0 ? 0 : 5 * MathUtils.smoothstep(elapsed - motor, 0, 3),
      false,
      signal > 3 && signal < 7,
    );
    const nextDraw = figure(candidate.scene);
    nextDraw(enemy, elapsed);
    replacement.sectorUpdate(state, x, z);
    candidate.render();
    view.dispose(false);
    view = candidate;
    world = replacement;
    drawEnemy = nextDraw;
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
camera.position.set(0, ground(43) + 1.62, 43);
camera.rotation.x = pitch;
Object.assign(state, fresh(level));
redraw();
view.render();
copy();
$('start').disabled = false;
