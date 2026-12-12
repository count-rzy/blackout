import { director } from './director.js';
import { display } from './display.js';
import { t, language, switchLanguage } from './locale.js';
import * as T from '../vendor/three.module.min.js';
import { sky, title, watcher, motes, haze, torch } from './art.js';
import { events, transmission } from './events.js';
import { scenery } from './geometry.js';
import { forest } from './forest.js';
import { station, mast, utilityLines } from './site.js';
import { depots } from './depots.js';
import { equipment } from './equipment.js';
import { puzzles } from './puzzles.js';
import { reader } from './reader.js';
import { encounter } from './listener.js';
import { player } from './player.js';
import { cue, startAudio, resetAudio, quiet, soundOn } from './audio.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#view'),
  start = $('#start'),
  menu = $('#menu'),
  hud = $('#hud');
title($('#logo'));

function boot() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(67, 1, 0.045, 210);
  scene.fog = new T.Fog(0x344957, 6, 86);
  const clouds = sky(scene),
    drift = haze(scene);
  const dust = motes(scene);
  const moon = new T.DirectionalLight(0xb0d7ff, 1.15);
  moon.position.set(-20, 31, -25);
  scene.add(new T.HemisphereLight(0xa8cfff, 0x958789, 1.19), moon, camera);
  const flashlight = torch(camera, renderer);

  const world = scenery(scene);
  const shadeGround = forest(world);
  const tower = mast(world),
    building = station(world),
    fuses = depots(world);
  const kit = equipment(world, fuses);
  let state = puzzles(), hunt = encounter(), attacks = director(cue);
  let panel = reader(state, unlock, transmit);
  const reflectors = utilityLines(world);
  const aura = world.glow(0, 0, 0, 4.7, 0x90d2ff);
  const backlight = world.lamp(0, 0, 0, 0x94cbff, 0, 7);
  world.lamp(-5, 3, -3, 0x9dcdee, 5, 6);
  world.lamp(-44, 3.2, -26, 0xacc9d8, 7, 7);
  world.lamp(59, 3.1, 22, 0xafcbdc, 6, 6);
  shadeGround();
  world.finish();
  let walker = player(camera, world.walls, world.roads);
  const view = { eye: camera.position, dir: new T.Vector3() };
  function sight() {
    camera.getWorldDirection(view.dir);
    view.clear = walker.clear;
    view.aspect = camera.aspect;
    return view;
  }
  const figure = watcher(scene);
  const updateEvents = events(camera, figure, fuses, scene, flashlight, tower, building, walker, backlight, aura);
  const film = $('#film'),
    subtitle = $('#film span'),
    prompt = $('#prompt'),
    promptText = $('#prompt span');
  let resumeMode = 'play',
    faultTime = -Infinity,
    powerTime = Infinity;
  let mode = 'intro',
    time = 0,
    count = 0,
    powered = false,
    eventTime = -Infinity,
    sendTime = Infinity;
  let messageUntil = 0,
    target = null,
    muted = false;

  function resize() {
    const scale = Math.min(1, 720 / innerHeight, 1360 / innerWidth);
    renderer.setSize(Math.round(innerWidth * scale), Math.round(innerHeight * scale), false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (mode === 'paused') renderer.render(scene, camera);
  }
  resize();
  window.addEventListener('resize', resize);

  function message(text, duration = 4) {
    $('#message').textContent = text;
    messageUntil = time + duration;
  }
  function caption(text) {
    $('#caption').hidden = false;
    $('#caption').textContent = text;
  }
  function objective() {
    if (attacks.active && screen.warnings) return t(attacks.active.kind === 'rear' ? 'warnRear' : 'warnFront');
    if (hunt.active) return t('still');
    if (powered) return t('tower');
    if (count === 3) return t('power');
    const areas = [t('archive'), t('pump'), t('yard')];
    return t('find') + areas.filter((_, i) => !fuses[i].taken).join('  /  ');
  }

  function focus() {
    target = null;
    let best = 0;
    function consider(item, label, reach) {
      const score = walker.aim(item.point, reach);
      if (score <= best) return;
      best = score;
      target = item;
      if (promptText.textContent !== label) promptText.textContent = label;
    }
    if (!hunt.active && !panel.active && !attacks.active) {
      fuses.forEach((f, i) => {
        if (state.solved[i] && !f.taken) consider(f, t('take'), 1.95);
      });
      for (const item of kit.controls) {
        const { id, label } = item;
        if (id.startsWith('case') && state.solved[id.at(-1)]) continue;
        if ((id === 'bleed' || id === 'feed') && state.solved[1]) continue;
        if (id.startsWith('switch')) {
          if (!state.solved[2]) consider(item, t(label) + (state.switches[id.at(-1)] ? t('lower') : t('lift')));
        } else if (id !== 'test' || !state.solved[2]) consider(item, t(label));
      }
      consider(building, powered ? t('online') : count === 3 ? t('restore') : t('check'));
      consider(tower, powered ? t('tune') : t('checkTx'));
    }
    if (prompt.hidden !== !target) prompt.hidden = !target;
  }

  function transmit() {
    if (!attacks.complete || hunt.phase !== 'clear' || count !== 3) return;
    mode = 'sending';
    walker.keys.clear();
    film.hidden = false;
    hud.hidden = true;
    sendTime = time;
    cue('send');
    prompt.hidden = true;
  }

  function unlock(i) {
    cue('release');
    message([
      t('unlock0'),
      t('unlock1'),
      t('unlock2'),
    ][i], 7);
  }

  function useControl(id) {
    if (id === 'case0') {
      if (!state.read) return message(t('hint0'));
      panel.open('code');
    } else if (id === 'case1') message(t('hint1'));
    else if (id === 'case2') message(t('hint2'));
    else if (id === 'bleed' || id === 'feed') {
      const wheel = kit.wheels[Number(id === 'feed')];
      wheel.userData.turn = (wheel.userData.turn || 0) + 1.45;
      if (!state.valve(id)) {
        cue('grind');
        message(t('reset'));
      } else {
        cue('valve');
        if (state.solved[1]) unlock(1);
        else message(t('cycle') + state.pressure + t('of'), 2);
      }
    } else if (id.startsWith('switch')) {
      state.toggle(Number(id.at(-1)));
      cue('click');
      message(t('blue'), 2);
    } else if (id === 'test') {
      if (state.test()) {
        faultTime = -Infinity;
        unlock(2);
      } else if (time - faultTime > 2) {
        cue(faultTime === -Infinity ? 'fault' : 'click');
        faultTime = time;
        message(t('overload'));
      }
    } else panel.open(id);
    if (panel.active) walker.keys.clear();
  }

  function interact() {
    if (hunt.active || attacks.active) return;
    focus();
    if (!target) return;
    if (target === tower) {
      if (!powered) return message(t('offline'));
      walker.keys.clear();
      if (!attacks.complete) return message(t('wait'));
      panel.open('radio');
    } else if (target === building) {
      if (powered || count < 3) return message(objective(), 6);
      if (!attacks.canPower) return message(t('wait'));
      powered = true;
      powerTime = time;
      cue('power');
      hunt.start();
    } else if (target.id) {
      useControl(target.id);
    } else {
      const trace = [
        t('trace0'),
        t('trace1'),
        t('trace2'),
      ][fuses.indexOf(target)];
      target.taken = true;
      target.parts.forEach((m) => (m.visible = false));
      target.halo.visible = false;
      count++;
      eventTime = time;
      cue(count);
      $('#count strong').textContent = count + '/3';
      message(trace + '\n' + objective(), 7);
    }
    focus();
  }

  function sweep(dt) {
    const before = hunt.phase;
    const warning = hunt.tick(dt, camera.position, walker.still && !attacks.burst);
    hud.classList.toggle('seeking', hunt.phase === 'seek');
    if (before !== hunt.phase) {
      if (hunt.phase === 'caught') return finish('caught');
      cue(hunt.phase);
      if (hunt.phase === 'clear') {
        message(t('safe') + objective(), 8);
        return;
      }
    }
    if ($('#message').textContent !== warning) message(warning, Infinity);
  }

  const screen = display(canvas, pause, resize, message);
  const warning = $('#warning'), battery = $('#battery output');
  const languageMenu = $('#language');
  let cause = '', lastAttack = null;
  function cells() {
    battery.textContent = '▮'.repeat(attacks.charges) + '▯'.repeat(5 - attacks.charges);
    battery.setAttribute('aria-label', t('flash') + ' ' + attacks.charges + '/5');
  }
  function translate() {
    document.documentElement.lang = languageMenu.value = language;
    canvas.setAttribute('aria-label', t('scene'));
    document.querySelectorAll('[data-text]').forEach(el => el.textContent = t(el.dataset.text));
    $('#sound span').textContent = muted ? t('soundOff') : t('soundOn');
    start.textContent = t(({ paused: 'resume', dead: 'restart', end: 'again' })[mode] || 'start');
    caption(mode === 'paused' ? (resumeMode === 'sending' ? t('paused') : objective()) :
      mode === 'end' ? t('end') : cause ? t('death') + '\n' + t(cause) : t('rules'));
    screen.refresh();
    cells();
  }
  languageMenu.onchange = () => {
    switchLanguage(languageMenu.value);
    translate();
    world.repaint();
    panel.refresh();
    message('', 0);
    if (mode === 'paused') renderer.render(scene, camera);
  };

  function pause() {
    if (mode !== 'play' && mode !== 'sending') return;
    resumeMode = mode;
    mode = 'paused';
    walker.keys.clear();
    attacks.release();
    quiet();
    $('#reader').hidden = true;
    menu.hidden = false;
    film.hidden = hud.hidden = true;
    translate();
    screen.release();
  }
  function finish(reason = '') {
    cause = reason;
    mode = reason ? 'dead' : 'end';
    if (reason) cue('caught');
    menu.classList.toggle('dead', !!reason);
    film.hidden = hud.hidden = true;
    menu.hidden = false;
    translate();
    screen.release(true);
  }
  function restart() {
    // Reuse the static world and GPU assets. All mutable run state is new.
    state = puzzles();
    hunt = encounter();
    attacks = director(cue);
    panel = reader(state, unlock, transmit);
    walker = player(camera, world.walls, world.roads);
    updateEvents.reset(walker);
    resetAudio();
    for (const fuse of fuses) fuse.taken = false;
    for (const wheel of kit.wheels) wheel.rotation.z = wheel.userData.turn = 0;
    count = time = messageUntil = 0;
    powered = false;
    powerTime = sendTime = Infinity;
    eventTime = faultTime = -Infinity;
    cause = '';
    target = lastAttack = null;
    resumeMode = 'play';
    menu.classList.remove('dead');
    hud.classList.remove('seeking');
    $('#count strong').textContent = '0/3';
    warning.hidden = prompt.hidden = true;
    cells();
  }
  start.addEventListener('click', () => {
    if (mode === 'end' || mode === 'dead') restart();
    const first = mode !== 'paused';
    mode = resumeMode;
    $('#reader').hidden = !panel.active;
    menu.hidden = true;
    film.hidden = mode !== 'sending';
    hud.hidden = panel.active || !film.hidden;
    if (first) {
      walker.move(0);
      message(objective(), 7);
    }
    screen.enter(first, () => mode === 'play' || mode === 'sending');
    try { startAudio(); } catch { /* Audio is optional. */ }
  });
  $('#sound').onclick = () => {
    muted = !muted;
    soundOn(!muted);
    $('#sound').setAttribute('aria-pressed', String(!muted));
    translate();
  };
  canvas.onclick = () => {
    if (mode === 'play' && !document.pointerLockElement) screen.lock();
  };
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('mousedown', e => {
    if (e.button !== 2 || mode !== 'play' || panel.active || !document.hasFocus()) return;
    walker.move(0);
    if (attacks.press(sight())) cells();
  });
  document.addEventListener('mouseup', e => { if (e.button === 2) attacks.release(); });
  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'Enter') {
      e.preventDefault();
      if (!e.repeat) screen.toggle(menu.hidden);
      return;
    }
    if (e.code === 'Escape') pause();
    if (mode !== 'play') return;
    if (panel.active) {
      panel.key(e.code, e.repeat);
      return;
    }
    walker.keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) walker.jump();
    if (e.code === 'KeyE' && !e.repeat) interact();
  });
  document.addEventListener('keyup', (e) => walker.keys.delete(e.code));
  document.addEventListener('mousemove', (e) => {
    const looking = document.pointerLockElement === canvas || (e.buttons & 1);
    if (mode === 'play' && !panel.active && looking) walker.look(e.movementX, e.movementY);
  });

  function threats(dt, suspended) {
    const { x, z } = camera.position;
    const outdoors = !(Math.abs(x) < 8.6 && z < 6.7 && z > -6.6) &&
      !(Math.abs(x + 44) < 6.5 && z < -20 && z > -30) &&
      !(x > 53 && x < 65 && z > 18 && z < 32);
    attacks.tick(dt, sight(), {
      suspended, count, read: state.read, solved: state.solved.filter(Boolean).length,
      outdoors: outdoors && !updateEvents.watching() && walker.grounded && !hunt.active && time - eventTime > 3.6,
      clear: hunt.phase === 'clear',
    });
    const a = attacks.active;
    if (a !== lastAttack) {
      lastAttack = a;
      if (a) message('', 0);
    }
    warning.hidden = !screen.warnings || !a || a.phase === 'recoil';
    if (!warning.hidden) {
      const label = t(a.kind === 'rear' ? 'warnRear' : 'warnFront');
      if (warning.textContent !== label) warning.textContent = label;
    }
    if (attacks.death) finish(attacks.death);
  }

  let previous = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - previous) / 1000, 0.12);
    previous = now;
    if (mode === 'paused') return;
    time += dt;
    if (mode === 'play') {
      const suspended = panel.active || !screen.ready;
      if (!panel.active) walker.move(Math.min(dt, 0.075), attacks.active);
      threats(dt, suspended);
      if (hunt.active && !suspended) sweep(dt);
      if (mode !== 'play') return;
      if (hud.hidden !== panel.active) hud.hidden = panel.active;
      focus();
      if (messageUntil && time > messageUntil) {
        $('#message').textContent = '';
        messageUntil = 0;
      }
      camera.fov = 70;
    } else if (mode === 'sending') {
      const elapsed = time - sendTime;
      const { fade, caption } = transmission(camera, elapsed);
      film.style.setProperty('--fade', fade);
      if (subtitle.textContent !== caption) subtitle.textContent = caption;
      if (elapsed >= 13.3) finish();
    }
    if (mode === 'intro' || mode === 'end' || mode === 'dead') {
      camera.position.set(-6, 1.55, 29);
      camera.fov = 57;
      const narrow = Math.max(0, 1.6 - camera.aspect);
      const tilt = camera.aspect < 1 ? 0.11 : 0.21 + narrow * 0.09;
      camera.rotation.set(tilt, 0.075 - narrow * 0.265 + 0.002 * Math.sin(time * 0.2), 0, 'YXZ');
    }
    clouds.value = time;
    drift(time, count, camera);
    dust.position.set(Math.sin(time * 0.18) * 1.6, Math.sin(time * 0.23) * 0.6, Math.cos(time * 0.16));
    camera.updateProjectionMatrix();
    const trip = time - faultTime < 1.55;
    kit.update(state, hunt.active, trip, dt);
    updateEvents({ time, dt, mode, count, eventTime, powerTime, sendTime, hunt, trip, solved: state.solved,
      attack: attacks.active, burstLight: attacks.burst, reading: panel.active });
    world.update(camera);
    // The posts themselves stay batched. Only draw small halos at close range.
    for (const halo of reflectors) halo.visible = camera.position.distanceToSquared(halo.position) < 32 ** 2;
    renderer.shadowMap.autoUpdate = flashlight.intensity > 0;
    renderer.render(scene, camera);
  }
  frame(previous);
  translate();
  start.disabled = false;
}

try {
  boot();
} catch (e) {
  $('#caption').hidden = false;
  $('#caption').textContent = t('error');
  start.textContent = t('na');
  console.error(e);
}
