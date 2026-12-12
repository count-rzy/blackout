import * as T from '../vendor/three.module.min.js';
import { sky, title, watcher, motes, haze, torch } from './art.js';
import { events, transmission } from './events.js';
import { scenery } from './geometry.js';
import { forest } from './forest.js';
import { station, mast, utilityLines } from './site.js';
import { depots } from './depots.js';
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
  utilityLines(world);
  shadeGround();
  world.finish();
  const walker = player(camera, world.walls);
  const figure = watcher(scene);
  const updateEvents = events(camera, figure, fuses, scene, flashlight, tower, building);
  const film = $('#film'),
    subtitle = $('#film span'),
    prompt = $('#prompt'),
    promptText = $('#prompt span');
  let resumeMode = 'play',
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
    if (powered) return 'Transmit at the base of the tower behind Relay 07.';
    if (count === 3) return 'Restore power in the right wing of Relay 07.';
    const areas = ['Archive', 'Pump house', 'Service yard'];
    return 'Find the missing fuses\n' + areas.filter((_, i) => !fuses[i].taken).join('  /  ');
  }

  function focus() {
    target = fuses.find((f) => !f.taken && walker.facing(f.point, 1.95));
    let label = 'Take fuse';
    if (!target && walker.facing(building.point)) {
      target = building;
      label = powered ? 'Power online' : count === 3 ? 'Restore power' : 'Check panel';
    }
    if (!target && walker.facing(tower.point)) {
      target = tower;
      label = powered ? 'Send final signal' : 'Check transmitter';
    }
    if (prompt.hidden !== !target) prompt.hidden = !target;
    if (target && promptText.textContent !== label) promptText.textContent = label;
  }

  function interact() {
    focus();
    if (!target) return;
    if (target === tower) {
      if (!powered) {
        message('Transmitter offline. Check the power panel inside Relay 07.');
        return;
      }
      mode = 'sending';
      walker.keys.clear();
      film.hidden = false;
      hud.hidden = true;
      sendTime = time;
      cue('send');
      prompt.hidden = true;
    } else if (target === building) {
      if (powered || count < 3) {
        message(objective(), 6);
        return;
      }
      powered = true;
      powerTime = time;
      cue('power');
      message('Power restored.\n' + objective(), 7);
    } else {
      target.taken = true;
      target.parts.forEach((m) => (m.visible = false));
      target.halo.visible = false;
      count++;
      eventTime = time;
      cue(count);
      $('#count strong').textContent = count + '/3';
      message(
        [
          '',
          'Fuse recovered   /   1 of 3',
          'Fuse recovered   /   2 of 3',
          'All fuses recovered.\n' + objective(),
        ][count],
        count === 3 ? 7 : 3,
      );
    }
    if (mode === 'play') focus();
  }

  function pause() {
    if (mode !== 'play' && mode !== 'sending') return;
    resumeMode = mode;
    mode = 'paused';
    walker.keys.clear();
    quiet();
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
    mode = resumeMode;
    menu.hidden = true;
    hud.hidden = mode === 'sending';
    lock();
    try {
      startAudio();
    } catch {
      /* Audio is optional. */
    }
    if (mode === 'play') {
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
    walker.keys.add(e.code);
    if (e.code === 'KeyE' && !e.repeat) interact();
  });
  document.addEventListener('keyup', (e) => walker.keys.delete(e.code));
  document.addEventListener('mousemove', (e) => {
    if (mode === 'play' && (document.pointerLockElement === canvas || e.buttons === 1))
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
      walker.move(Math.min(dt, 0.075));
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
      if (elapsed >= 8.72) finish();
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
    updateEvents({ time, dt, mode, count, eventTime, powerTime, sendTime });
    world.update(camera);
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
