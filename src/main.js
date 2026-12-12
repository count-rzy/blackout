import * as T from '../vendor/three.module.min.js';
import { sky, title, watcher, motes } from './art.js';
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
  sky(scene);
  const dust = motes(scene);
  const moon = new T.DirectionalLight(0xb0d7ff, 1.15);
  moon.position.set(-20, 31, -25);
  scene.add(new T.HemisphereLight(0xa8cfff, 0x78645b, 0.77), moon, camera);
  const flashlight = new T.SpotLight(0xfff5dc, 0, 20, 0.53, 0.66, 1.35);
  flashlight.position.set(0.17, -0.14, 0);
  flashlight.target.position.set(0.06, -0.18, -6);
  camera.add(flashlight, flashlight.target);

  const world = scenery(scene);
  forest(world);
  const tower = mast(world),
    building = station(world),
    fuses = depots(world);
  utilityLines(world);
  world.finish();
  const walker = player(camera, world.walls);
  const figure = watcher(scene);
  let seenAt = null;
  let mode = 'intro',
    time = 0,
    count = 0,
    powered = false,
    eventTime = -30,
    sendTime = 0;
  let messageUntil = 0,
    target = null,
    muted = false;

  function resize() {
    const scale = Math.min(1, 720 / innerHeight, 1360 / innerWidth);
    renderer.setSize(Math.round(innerWidth * scale), Math.round(innerHeight * scale), false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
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
    target = fuses.find((f) => !f.taken && walker.facing(f.point));
    let label = 'Take fuse';
    if (!target && walker.facing(building.point)) {
      target = building;
      label = powered ? 'Power online' : count === 3 ? 'Restore power' : 'Check panel';
    }
    if (!target && walker.facing(tower.point)) {
      target = tower;
      label = powered ? 'Send final signal' : 'Check transmitter';
    }
    $('#prompt').hidden = !target;
    if (target) $('#prompt span').textContent = label;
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
      sendTime = time;
      cue('send');
      $('#prompt').hidden = true;
      message('TRANSMITTING   /   87.6 MHz');
    } else if (target === building) {
      if (powered || count < 3) {
        message(objective(), 6);
        return;
      }
      powered = true;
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
          'A voice cuts through the static.',
          'Those footsteps aren’t yours.',
          'All fuses recovered.\n' + objective(),
        ][count],
        count === 3 ? 7 : 3,
      );
    }
    if (mode === 'play') focus();
  }

  function pause() {
    if (mode !== 'play') return;
    mode = 'paused';
    walker.keys.clear();
    quiet();
    menu.hidden = false;
    hud.hidden = true;
    start.textContent = 'Resume';
    caption(objective());
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function finish() {
    mode = 'end';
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
    mode = 'play';
    menu.hidden = true;
    hud.hidden = false;
    lock();
    try {
      startAudio();
    } catch {
      /* Audio is optional. */
    }
    walker.move(0);
    message(objective(), 7);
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
    if (mode !== 'play') return;
    walker.keys.add(e.code);
    if (e.code === 'KeyE' && !e.repeat) interact();
    if (e.code === 'Escape') pause();
  });
  document.addEventListener('keyup', (e) => walker.keys.delete(e.code));
  document.addEventListener('mousemove', (e) => {
    if (mode === 'play' && (document.pointerLockElement === canvas || e.buttons === 1))
      walker.look(e.movementX, e.movementY);
  });

  function lights() {
    dust.position.set(Math.sin(time * 0.18) * 1.6, Math.sin(time * 0.23) * 0.6, Math.cos(time * 0.16));
    const distance = camera.position.distanceTo(figure.position);
    if (
      mode === 'play' &&
      seenAt === null &&
      distance < 19 &&
      camera.position.z > 12 &&
      Math.abs(camera.position.x) < 7
    ) {
      seenAt = time;
      cue('door');
    }
    const age = seenAt === null ? Infinity : time - seenAt;
    figure.visible = age < 2 && distance > 7;
    const elapsed = time - eventTime;
    const flicker =
      (age >= 2 && age < 2.35) || (elapsed < 1.65 && Math.sin(elapsed * 21) + Math.sin(elapsed * 33) < 0.22);
    flashlight.intensity = mode === 'intro' || mode === 'end' || flicker ? 0 : 32;
    const pulse = 0.53 + 0.47 * Math.sin(time * 2.7);
    for (const f of fuses) f.halo.material.opacity = 0.57 + 0.43 * pulse;
    tower.beacons.forEach((s, i) => (s.material.opacity = i === 4 ? 0.45 + pulse : 0.28 + 0.53 * pulse));
    building.porch.intensity = flicker ? 0 : count === 2 ? 2 : 15;
    building.porchGlow.material.opacity = building.porch.intensity / 17;
    building.windowGlow.material.opacity = 0.56 + 0.21 * pulse;
    building.emergency.intensity = count === 1 ? 10 + 6 * pulse : 6;
    building.ceiling.intensity = powered ? 22 : 0;
    building.sockets.forEach(({ halo, bar }, i) => {
      bar.material.color.setHex(powered ? 0xc1f5ff : i < count ? 0xff982a : 0x8f2112);
      halo.material.color.copy(bar.material.color);
    });
    scene.fog.far = [86, 74, 62, 51][count];
    tower.light.color.setHex(powered ? 0xc6efff : 0xff3021);
    tower.led.material.color.copy(tower.light.color);
    tower.button.material.color.copy(tower.light.color);
    tower.light.intensity = powered ? 24 : 8;
    if (mode === 'sending') tower.light.intensity = 35 + 22 * Math.sin(time * 9);
  }

  let previous = performance.now();
  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.075);
    previous = now;
    if (mode !== 'paused') time += dt;
    if (mode === 'play') {
      walker.move(dt);
      focus();
      if (time > messageUntil) $('#message').textContent = '';
    } else if (mode === 'sending' && time - sendTime >= 3.6) finish();
    if (mode === 'intro' || mode === 'end') {
      camera.position.set(-6, 1.55, 29);
      camera.fov = 57;
      const narrow = Math.max(0, 1.6 - camera.aspect);
      const tilt = camera.aspect < 1 ? 0.11 : 0.21 + narrow * 0.09;
      camera.rotation.set(tilt, 0.075 - narrow * 0.265 + 0.002 * Math.sin(time * 0.2), 0, 'YXZ');
    } else camera.fov = 70;
    camera.updateProjectionMatrix();
    lights();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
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
