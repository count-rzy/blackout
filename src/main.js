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
import { cue, startAudio, quiet, soundOn } from './audio.js';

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
  scene.add(new T.HemisphereLight(0xa8cfff, 0x78645b, 0.77), moon, camera);
  const flashlight = torch(camera, renderer);

  const world = scenery(scene);
  const shadeGround = forest(world);
  const tower = mast(world),
    building = station(world),
    fuses = depots(world);
  const kit = equipment(world, fuses);
  const state = puzzles(), hunt = encounter();
  const panel = reader(state, unlock, transmit);
  const reflectors = utilityLines(world);
  shadeGround();
  world.finish();
  const walker = player(camera, world.walls);
  const figure = watcher(scene);
  const updateEvents = events(camera, figure, fuses, scene, flashlight, tower, building, walker);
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
    if (hunt.phase === 'caught') return 'Press E after resuming to retry.';
    if (hunt.active) return 'Stand still behind the desk in the blue zone.';
    if (powered) return 'Tune the transmitter at the base of the tower behind Relay 07.';
    if (count === 3) return 'Restore power in the right wing of Relay 07.';
    const areas = ['Archive', 'Pump house', 'Service yard'];
    return 'Find the missing fuses\n' + areas.filter((_, i) => !fuses[i].taken).join('  /  ');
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
    if (!hunt.active && !panel.active) {
      fuses.forEach((f, i) => {
        if (state.solved[i] && !f.taken) consider(f, 'Take fuse', 1.95);
      });
      for (const item of kit.controls) {
        const { id, label } = item;
        if (id.startsWith('case') && state.solved[id.at(-1)]) continue;
        if ((id === 'bleed' || id === 'feed') && state.solved[1]) continue;
        if (id.startsWith('switch')) {
          if (!state.solved[2]) consider(item, label + (state.switches[id.at(-1)] ? ' ON · lower' : ' OFF · lift'));
        } else if (id !== 'test' || !state.solved[2]) consider(item, label);
      }
      consider(building, powered ? 'Power online' : count === 3 ? 'Restore power' : 'Check panel');
      consider(tower, powered ? 'Tune transmitter' : 'Check transmitter');
    }
    if (prompt.hidden !== !target) prompt.hidden = !target;
  }

  function transmit() {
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
      'The archive clicks open.\nLast entry — “I pulled the line. It kept my voice.”',
      'Pressure stable. Fuse released by the back wall.\nPIPE MIC   /   Vale’s pulse. Seven minutes ahead.',
      'Circuit isolated. Fuse released beside the board.\nFAULT LOG   /   Operator signal still inside the loop.',
    ][i], 7);
  }

  function useControl(id) {
    if (id === 'case0') {
      if (!state.read) return message('Time lock. Look for the shift log by the archive entrance.');
      panel.open('code');
    } else if (id === 'case1') message('Pressure lock. Check the chart on the front compressor.');
    else if (id === 'case2') message('Circuit open. Read the wiring order at the yard entrance.');
    else if (id === 'bleed' || id === 'feed') {
      const wheel = kit.wheels[Number(id === 'feed')];
      wheel.userData.turn = (wheel.userData.turn || 0) + 1.45;
      if (!state.valve(id)) {
        cue('grind');
        message('Pressure lost. Start again.\nChart on the front of the left compressor.');
      } else {
        cue('valve');
        if (state.solved[1]) unlock(1);
        else message('Pressure cycle   /   ' + state.pressure + ' of 4', 2);
      }
    } else if (id.startsWith('switch')) {
      state.toggle(Number(id.at(-1)));
      cue('click');
      message('Blue is connected. Press TEST to apply.', 2);
    } else if (id === 'test') {
      if (state.test()) {
        faultTime = -Infinity;
        unlock(2);
      } else if (time - faultTime > 2) {
        cue(faultTime === -Infinity ? 'fault' : 'click');
        faultTime = time;
        message('Overload. Check the wiring order on the transformer.');
      }
    } else panel.open(id);
    if (panel.active) walker.keys.clear();
  }

  function interact() {
    if (hunt.active) {
      if (hunt.phase === 'caught') {
        walker.checkpoint();
        hunt.start();
        cue('relay');
      }
      return;
    }
    focus();
    if (!target) return;
    if (target === tower) {
      if (!powered) return message('Transmitter offline. Check the power panel inside Relay 07.');
      walker.keys.clear();
      panel.open('radio');
    } else if (target === building) {
      if (powered || count < 3) return message(objective(), 6);
      powered = true;
      powerTime = time;
      cue('power');
      hunt.start();
    } else if (target.id) {
      useControl(target.id);
    } else {
      const trace = [
        'VALE   /   “I heard myself leave. I’m still here.”',
        'PIPE MIC   /   The knocks fall into step with you.',
        'MONITOR OFF   /   Vale’s voice is still on the line.',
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
    const warning = hunt.tick(dt, camera.position, walker.still);
    hud.classList.toggle('seeking', hunt.phase === 'seek');
    if (before !== hunt.phase) {
      cue(hunt.phase);
      if (hunt.phase === 'clear') {
        message('Power online. The footsteps have stopped.\n' + objective(), 8);
        return;
      }
    }
    if ($('#message').textContent !== warning) message(warning, Infinity);
  }

  function pause() {
    if (mode !== 'play' && mode !== 'sending') return;
    resumeMode = mode;
    mode = 'paused';
    walker.keys.clear();
    quiet();
    $('#reader').hidden = true;
    menu.hidden = false;
    hud.hidden = true;
    start.textContent = 'Resume';
    caption(resumeMode === 'sending' ? 'Transmission paused' : objective());
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function finish() {
    mode = 'end';
    film.hidden = true;
    menu.hidden = false;
    hud.hidden = true;
    start.textContent = 'Play again';
    caption('SIGNAL SENT  /  87.6 MHz\nA reply comes back in your own voice.');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  function lock() {
    try {
      canvas.requestPointerLock?.()?.catch(() => {});
    } catch {
      /* Drag to look is also available. */
    }
  }
  start.addEventListener('click', () => {
    if (mode === 'end') {
      location.reload();
      return;
    }
    const first = mode === 'intro';
    mode = resumeMode;
    $('#reader').hidden = !panel.active;
    menu.hidden = true;
    hud.hidden = mode === 'sending';
    lock();
    try {
      startAudio();
    } catch {
      /* Audio is optional. */
    }
    if (first) {
      walker.move(0);
      message(objective(), 7);
    }
  });
  $('#sound').onclick = () => {
    muted = !muted;
    soundOn(!muted);
    $('#sound').setAttribute('aria-pressed', String(!muted));
    $('#sound span').textContent = muted ? 'Sound off' : 'Sound on';
  };
  canvas.onclick = () => {
    if (mode === 'play' && !document.pointerLockElement) lock();
  };
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) pause();
  });
  window.addEventListener('blur', pause);
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') pause();
    if (mode !== 'play') return;
    if (panel.active) {
      panel.key(e.code, e.repeat);
      return;
    }
    if (hunt.phase !== 'caught') {
      walker.keys.add(e.code);
      if (e.code === 'Space' && !e.repeat) walker.jump();
    }
    if (e.code === 'KeyE' && !e.repeat) interact();
  });
  document.addEventListener('keyup', (e) => walker.keys.delete(e.code));
  document.addEventListener('mousemove', (e) => {
    const looking = document.pointerLockElement === canvas || e.buttons === 1;
    if (mode === 'play' && !panel.active && hunt.phase !== 'caught' && looking)
      walker.look(e.movementX, e.movementY);
  });

  let previous = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - previous) / 1000, 0.12);
    previous = now;
    if (mode === 'paused') return;
    time += dt;
    if (mode === 'play') {
      if (hunt.phase !== 'caught') walker.move(Math.min(dt, 0.075));
      if (hunt.active) sweep(dt);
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
    if (mode === 'intro' || mode === 'end') {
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
    updateEvents({ time, dt, mode, count, eventTime, powerTime, sendTime, hunt, trip, solved: state.solved });
    world.update(camera);
    // The posts themselves stay batched. Only draw small halos at close range.
    for (const halo of reflectors) halo.visible = camera.position.distanceToSquared(halo.position) < 32 ** 2;
    renderer.shadowMap.autoUpdate = mode === 'play';
    renderer.render(scene, camera);
  }
  frame(previous);
  start.textContent = 'Start Game';
  start.disabled = false;
}

try {
  boot();
} catch (e) {
  $('#caption').hidden = false;
  $('#caption').textContent = 'Unable to start. Check that WebGL is enabled in your browser.';
  start.textContent = 'Unavailable';
  console.error(e);
}
