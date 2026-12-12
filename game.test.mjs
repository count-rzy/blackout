import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from './vendor/three.module.min.js';
import { generate } from './src/generator.js';
import { puzzles, receiver } from './src/puzzles.js';
import { encounter } from './src/listener.js';
import { player } from './src/player.js';
import { utilityLines } from './src/site.js';

test('both faces of the junction point down the correct trails', () => {
  const signs = [];
  const noop = () => {};
  utilityLines({
    walls: [], box: noop, beam: noop, cylinder: noop, solid: noop, glow: noop, indicator: noop,
    sign(text, x, y, z, w, h, angle) {
      if (x > -6 && x < 0 && z < 10) signs.push({ text, angle });
    },
  });
  assert.equal(signs.length, 4);
  // A local right arrow on the reverse face points west in world space.
  for (const { text, angle } of signs) {
    assert.match(text, /←|→/);
    const east = Math.cos(angle) * (text.includes('→') ? 1 : -1);
    assert.ok(text.includes('PUMP HOUSE') ? east < -0.9 : east > 0.9);
  }
});

test('locks are independent, retryable and stay solved', () => {
  const config = generate(42);
  const state = puzzles(config);
  const archive = () => {
    for (const n of config.code) {
      state.dial(0, Number(n));
      state.dial(1, 0);
    }
    assert.equal(state.unlock(), false);
    state.readLog();
    state.dial(0, 1);
    assert.equal(state.unlock(), false);
    state.dial(0, -1);
    assert.ok(state.unlock());
  };
  const pump = () => {
    const wrong = config.valves[1] === 'feed' ? 'bleed' : 'feed';
    state.valve(config.valves[0]);
    assert.equal(state.valve(wrong), false);
    assert.equal(state.pressure, 0);
    for (const turn of config.valves) assert.ok(state.valve(turn));
    state.valve('feed');
    assert.equal(state.pressure, config.valves.length);
  };
  const yard = () => {
    assert.equal(state.test(), false);
    config.routing.forEach((on,i) => { if (on) state.toggle(i); });
    assert.ok(state.test());
    state.toggle(1);
    assert.ok(state.test());
  };
  yard();
  assert.deepEqual(state.solved, [false, false, true]);
  archive();
  pump();
  assert.deepEqual(state.solved, [true, true, true]);
});

test('exactly one wiring configuration passes', () => {
  for (let bits = 0; bits < 8; bits++) {
    const state = puzzles(generate(42));
    for (let i = 0; i < 3; i++) if (bits & (1 << i)) state.toggle(i);
    assert.equal(state.test(), state.config.routing.every((on,i) => on === !!(bits & (1 << i))));
  }
});

test('the receiver rejects noise and resolves three different carriers', () => {
  const dial = receiver();
  for (const target of ['86.8', '88.1', '87.6']) {
    assert.equal(dial.lock(), false);
    dial.tune(-100);
    for (let i = 0; i < 22 && dial.strength !== 12; i++) dial.tune(1);
    assert.equal(dial.mhz, target);
    assert.ok(dial.lock());
  }
});

test('missing cover and breaking silence both cause capture, a fresh sweep can succeed', () => {
  const hunt = encounter();
  const zone = { x: 5.5, z: 3 };
  hunt.start();
  hunt.tick(17, { x: 6, z: -1 }, true);
  assert.equal(hunt.phase, 'caught');
  hunt.start();
  hunt.tick(1, zone, true);
  hunt.tick(0.1, zone, false);
  assert.equal(hunt.phase, 'caught');
  hunt.start();
  hunt.tick(0.3, zone, true);
  hunt.tick(0.3, zone, true);
  assert.equal(hunt.phase, 'pass');
  hunt.tick(5, zone, true);
  assert.equal(hunt.phase, 'clear');
  assert.equal(hunt.active, false);
});

test('walk and sprint speed, single jump, landing and solid obstacles', () => {
  const camera = new PerspectiveCamera();
  const walker = player(camera, [{ x: -4, z: 50, w: 6, d: 0.11 }]);
  walker.look(0.18 / 0.0022, 0);
  walker.keys.add('KeyW');
  const frames = (n) => { for (let i = 0; i < n; i++) walker.move(1 / 60); };
  frames(60);
  assert.ok(Math.abs(camera.position.z - 55.7) < 0.001);
  walker.keys.add('ShiftLeft');
  frames(60);
  assert.ok(Math.abs(camera.position.z - 51.2) < 0.001);
  walker.jump();
  frames(15);
  assert.ok(camera.position.y > 2.15 && camera.position.y < 2.3);
  walker.jump();
  frames(19);
  assert.ok(camera.position.y < 1.66);
  assert.ok(camera.position.z > 50.34);
  assert.equal(walker.aim(new Vector3(-4, 1.6, 49.5)), 0);
  walker.jump();
  frames(15);
  assert.ok(camera.position.y > 2.15);
});

function track(...walls) {
  const camera = new PerspectiveCamera();
  const walker = player(camera, walls);
  walker.look(0.18 / 0.0022, 0);
  walker.keys.add('KeyW');
  walker.keys.add('ShiftLeft');
  const frames = n => { for (let i = 0; i < n; i++) walker.move(1 / 60); };
  return { camera, walker, frames };
}

test('jump onto a crate, stand, then walk off the edge and fall', () => {
  const { camera, walker, frames } = track({ x: -4, z: 55.6, w: 3, d: 2, top: 0.46 });
  frames(20);
  assert.ok(camera.position.z > 56.85);
  walker.jump();
  frames(27);
  assert.ok(walker.grounded);
  assert.equal(walker.feet, 0.46);
  frames(18);
  assert.ok(!walker.grounded);
  walker.jump();
  frames(18);
  assert.equal(walker.feet, 0);
  assert.ok(walker.grounded);
});

test('clear a low rail but never an adjacent wall', () => {
  const { camera, walker, frames } = track({ x: -4, z: 56.8, w: 2, d: 0.13, top: 0.36 },
    { x: -4, z: 55, w: 2, d: 0.1, top: 2 });
  walker.jump();
  frames(47);
  assert.ok(camera.position.z > 55.33 && camera.position.z < 55.44);
  assert.ok(walker.grounded);
});

test('underside of a low ceiling stops ascent without stopping horizontal movement', () => {
  const { camera, walker, frames } = track({ x: -4, z: 58, w: 4, d: 6, bottom: 2.09, top: 3 });
  walker.jump();
  frames(9);
  assert.ok(walker.feet > 0 && walker.feet <= 0.231);
  frames(22);
  assert.ok(walker.grounded && camera.position.z < 56);
});

test('sprint speed is continuous on takeoff, in flight, landing and the next jump', () => {
  const { walker, camera, frames } = track();
  walker.move(0);
  function speed(n) {
    const z = camera.position.z;
    frames(n);
    assert.ok(Math.abs(60 * (z - camera.position.z) / n - 4.5) < 1e-6);
  }
  speed(20);
  for (let i = 0; i < 3; i++) {
    walker.jump();
    speed(10);
    assert.ok(!walker.grounded);
    walker.keys.delete('KeyW');
    speed(2);
    walker.keys.add('KeyW');
    speed(20);
    assert.ok(walker.grounded);
    speed(10);
  }
});
