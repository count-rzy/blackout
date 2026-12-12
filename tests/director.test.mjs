import test from 'node:test';
import assert from 'node:assert/strict';
import { director } from '../src/director.js';

import { normal, hardcore } from '../src/difficulty.js';

function setup(difficulty = normal, rng = () => 0.5) {
  const cues = [];
  const d = director(cue => cues.push(cue), rng, difficulty);
  const view = { eye: { x: 10, y: 1.62, z: -12 }, dir: { x: 0, y: 0, z: -1 }, aspect: 16 / 9 };
  const state = { count: 3, solved: 3, clear: true, outdoors: true };
  const advance = seconds => {
    for (let i = 0; i < Math.round(seconds * 60); i++) d.tick(1 / 60, view, state);
  };
  function defend() {
    if (d.active.kind === 'front') {
      assert.ok(d.press(view));
      d.release();
    } else {
      view.dir.z *= -1;
      advance(0.15);
    }
    assert.equal(d.active.phase, 'recoil');
    advance(1);
    assert.equal(d.active, null);
  }
  return { d, cues, view, state, advance, defend };
}

test('exactly five rising edges, no regeneration or held repeats', () => {
  const { d, view, state, cues, advance } = setup();
  state.outdoors = false;
  assert.equal(d.charges, 5);
  for (let i = 4; i >= 0; i--) {
    assert.equal(d.press(view), true);
    assert.equal(d.charges, i);
    advance(1);
    assert.equal(d.burst, 0);
    assert.equal(d.press(view), false);
    d.release();
  }
  advance(60);
  assert.equal(d.press(view), false);
  assert.equal(d.charges, 0);
  assert.deepEqual(cues, Array(5).fill('flash'));
});

test('all milestones already met still require eight unique encounters and five hits', () => {
  const { d, cues, advance, defend } = setup();
  for (let i = 0; i < 8; i++) {
    assert.equal(d.complete, false);
    assert.equal(d.canPower, i >= 6);
    advance(i ? 5.4 : 0.35);
    defend();
  }
  advance(90);
  assert.equal(new Set(d.completed).size, 8);
  assert.equal(d.charges, 0);
  assert.ok(d.complete && !d.active && !d.death);
  for (const [name, n] of [['front', 5], ['rear', 3], ['flash', 5], ['retreat', 8]])
    assert.equal(cues.filter(c => c === name).length, n);
});

for (const miss of ['behind', 'wall', 'pitch']) test('wasted charge and lethal rush — ' + miss, () => {
  const { d, view, advance } = setup();
  advance(0.7);
  if (miss === 'behind') view.dir.z = 1;
  if (miss === 'wall') view.clear = () => false;
  if (miss === 'pitch') view.dir = { x: 0, y: 0.8, z: -0.6 };
  d.press(view);
  assert.equal(d.charges, 4);
  assert.equal(d.active.phase, 'tell');
  view.clear = () => true;
  advance(4);
  assert.equal(d.death, 'front');
  const fresh = setup().d;
  assert.equal(fresh.charges, 5);
  assert.deepEqual(fresh.completed, []);
  assert.equal(fresh.death, '');
});

test('no spawn through a wall, in UI or before progress, and no timer while suspended', () => {
  const { d, state, view, advance, defend } = setup();
  view.clear = () => false;
  advance(5);
  assert.equal(d.active, null);
  state.suspended = true;
  view.clear = () => true;
  advance(20);
  assert.equal(d.active, null);
  state.suspended = false;
  advance(0.5);
  const age = d.active.age;
  state.suspended = true;
  advance(30);
  assert.equal(d.active.age, age);
  state.suspended = false;
  defend();
  state.count = state.solved = 0;
  // Progress latches even if a player backtracks.
  advance(5.4);
  defend();
  advance(100);
  assert.equal(d.active, null);
  assert.equal(d.complete, false);
});

test('rear requires a sustained visible turn and does not consume a charge', () => {
  const { d, view, advance, defend } = setup();
  advance(1);
  defend();
  advance(5.5);
  view.dir.z = 1;
  view.clear = () => false;
  advance(2);
  assert.equal(d.active.phase, 'tell');
  view.clear = () => true;
  view.dir = { x: 0, y: 0.8, z: 0.6 };
  advance(1);
  assert.equal(d.active.phase, 'tell');
  view.dir = { x: 0, y: 0, z: 1 };
  advance(0.2);
  assert.equal(d.active.phase, 'recoil');
  assert.equal(d.charges, 4);
});

test('ignoring the rear cue ends the run after the warning', () => {
  const { d, advance, defend } = setup();
  advance(1);
  defend();
  advance(9.3);
  assert.equal(d.death, '');
  advance(0.7);
  assert.equal(d.death, 'rear');
});

test('one wasted flash rules out a win, even after seven correct reactions', () => {
  const { d, view, advance, defend } = setup();
  d.press(view);
  d.release();
  for (let i = 0; i < 7; i++) {
    advance(i ? 5.3 : 0.5);
    defend();
  }
  assert.equal(d.charges, 0);
  advance(5.3);
  assert.equal(d.active.kind, 'front');
  assert.equal(d.press(view), false);
  advance(4);
  assert.equal(d.death, 'front');
  assert.equal(d.complete, false);
});

test('turning and running away from a frontal rush never substitutes for a hit', () => {
  const { d, view, advance } = setup();
  advance(1);
  view.dir.z = 1;
  for (let i = 0; i < 360; i++) {
    view.eye.z += 4.5 / 60;
    advance(1 / 60);
  }
  assert.equal(d.death, 'front');
});

function face(view, point, offset = 0, height = 1.53) {
  const x = point.x - view.eye.x, z = point.z - view.eye.z;
  const angle = Math.atan2(x, z) + offset;
  const pitch = Math.atan2(height - view.eye.y, Math.hypot(x,z));
  view.dir = { x: Math.sin(angle) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(angle) * Math.cos(pitch) };
}

function rear() {
  const game = setup(hardcore);
  game.advance(0.32);
  game.defend();
  while (!game.d.active) game.advance(1 / 60);
  assert.equal(game.d.active.wait, 3);
  return game;
}

test('Normal retains the original opening wait, movement and rear window', () => {
  const { d, advance, defend } = setup();
  advance(0.4);
  assert.equal(d.active.wait,1.85);
  assert.equal(normal.speed(1),10);
  defend();
  advance(5.3);
  assert.equal(d.active.wait,4.8);
  defend();
  assert.equal(d.charges,4);
});

test('Hardcore frontal contact between one and 1.5 seconds for each clear staging range', () => {
  for (const range of [5,7,9,11,14]) {
    const { d, view, advance } = setup(hardcore, () => range === 14 ? 1 : 0);
    view.clear = (a,b) => Math.hypot(b.x-a.x,b.z-a.z) < range + 0.01;
    advance(1 / 60);
    assert.equal(d.active.range,range);
    advance(1);
    assert.equal(d.death,'');
    advance(0.5);
    assert.equal(d.death,'front');
  }
});

for (const failure of ['off-centre','wall','above','late turn']) {
  test('Hardcore three-second deadline, ' + failure, () => {
    const { d, view, state, advance } = rear();
    face(view,d.active.point,0.08);
    if (failure === 'wall') {
      face(view,d.active.point);
      view.clear = () => false;
    }
    if (failure === 'above') face(view,d.active.point,0,20); // Must remain off-body as the Listener closes in.
    advance(2.9);
    state.suspended = true;
    advance(20);
    state.suspended = false;
    if (failure === 'late turn') face(view,d.active.point);
    advance(5/60);
    assert.equal(d.death,'');
    advance(1/60);
    assert.equal(d.death,'rear');
  });
}

test('Hardcore rear continues approaching when turned toward but not aimed at', () => {
  const { d, view, advance } = rear();
  const point = d.active.point;
  face(view, point, 0.12); // Turn toward the figure without putting it under the reticle.
  const gap = () => Math.hypot(view.eye.x - point.x, view.eye.z - point.z);
  let previous = gap();
  for (let i = 0; i < 5; i++) {
    advance(0.5);
    const current = gap();
    assert.ok(current < previous - 0.08, 'Listener must keep closing, never freeze at 5 m');
    assert.equal(d.active.phase, 'tell');
    assert.equal(d.death, '');
    previous = current;
  }
  assert.ok(previous < 2, 'Hardcore Listener should be close just before the deadline');
  advance(0.6);
  assert.equal(d.death, 'rear');
});

test('Hardcore needs 150 ms continuous centre aim and accepts the head', () => {
  const { d, view, advance } = rear();
  face(view,d.active.point);
  advance(8/60);
  face(view,d.active.point,0.1);
  advance(1/60);
  face(view,d.active.point,0,1.94);
  advance(8/60);
  assert.equal(d.active.phase,'tell');
  advance(1/60);
  assert.equal(d.active.phase,'recoil');
});

test('Hardcore full sequence still spends five flashes and has no hints', () => {
  const { d, view, advance, defend } = setup(hardcore);
  assert.equal(hardcore.hints,false);
  for (let i = 0; i < 8; i++) {
    advance(i ? 5.3 : 0.35);
    face(view,d.active.point);
    if (d.active.kind === 'front') defend();
    else {
      advance(0.15);
      assert.equal(d.active.phase,'recoil');
      advance(1);
    }
  }
  assert.ok(d.complete && !d.death);
  assert.equal(d.charges,0);
  assert.equal(new Set(d.completed).size,8);
});
