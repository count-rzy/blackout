import test from 'node:test';
import assert from 'node:assert/strict';
import { director, outdoors } from '../src/director.js';
import { random } from '../src/art.js';
import { player } from '../src/player.js';
import { PerspectiveCamera } from '../vendor/three.module.min.js';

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
  assert.equal(d.active.phase, 'rush');
  assert.equal(d.death, '');
  advance(0.5);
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

function rear(mode = hardcore) {
  const game = setup(mode);
  game.advance(0.32);
  game.defend();
  while (!game.d.active) game.advance(1 / 60);
  assert.equal(game.d.active.wait, mode === hardcore ? 3 : 4.8);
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
    assert.equal(d.active.phase,'rush');
    assert.equal(d.death,'');
    advance(1);
    if (failure === 'wall') {
      assert.equal(d.death,'');
      view.clear = () => true;
      advance(1);
    }
    assert.equal(d.death,'rear');
    assert.ok(gap(view, d.active) <= 0.641);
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
  advance(0.4);
  assert.ok(gap() < 2, 'Hardcore Listener should be close just before the deadline');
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

const gap = (view, attack) => Math.hypot(view.eye.x - attack.point.x, view.eye.z - attack.point.z);

for (const mode of [normal, hardcore]) {
  test(mode.id + ' sprinting away triggers a visible accelerating pursuit, then contact', () => {
    const { d, view, state, advance, cues } = rear(mode);
    const a = d.active;
    const run = () => {
      view.eye.z -= 4.5 / 60;
      advance(1/60);
    };
    for (let i = 0; i < a.wait * 60; i++) run();
    assert.equal(a.phase, 'rush');
    assert.ok(gap(view, a) > 12);
    assert.equal(d.death, '');
    state.suspended = true;
    const frozen = structuredClone(a);
    advance(60);
    assert.deepEqual(a, frozen);
    state.suspended = false;
    const speeds = [];
    for (let i = 0; i < 360 && !d.death; i++) {
      const before = a.stride;
      run();
      speeds.push(a.speed);
      assert.ok(Math.abs(a.speed / 60 - (a.stride - before)) < 1e-6);
      if (gap(view, a) > 0.641) assert.equal(d.death, '');
    }
    assert.ok(speeds[12] > speeds[0] && speeds[25] > speeds[12]);
    assert.equal(cues.filter(c => c === 'rear').length, 1);
    assert.equal(d.death, 'rear');
    assert.ok(gap(view, a) <= 0.641 && a.contactTime > 0);
    const fresh = setup(mode).d;
    assert.deepEqual([fresh.active,fresh.death,fresh.charges,fresh.completed], [null,'',5,[]]);
  });

  test(mode.id + ' solid wall stops a missed rear attack even at striking distance', () => {
    const { d, view, advance } = rear(mode);
    const p = d.active.point;
    const wall = {x:p.x, z:p.z - 0.32, w:10, d:0.1};
    view.clear = player(new PerspectiveCamera(), [wall]).clear;
    view.eye.x = p.x;
    view.eye.z = p.z - 0.63;
    const before = {...p};
    advance(12);
    assert.equal(d.active.phase,'rush');
    assert.deepEqual(p,before);
    assert.equal(d.death,'');
    view.eye.z = p.z + 2;
    advance(1);
    assert.equal(d.death,'rear');
  });

  test(mode.id + ' seeded routes vary both openings and keep every milestone', () => {
    const openings = new Set(), echoes = new Set();
    for (let seed = 1; seed <= 32; seed++) {
      const { d, view, state, advance, cues } = setup(mode,random(seed * 713));
      Object.assign(state, {count:0, solved:0, clear:false});
      Object.assign(view.eye, {x:-4,z:58});
      const walls = [{x:-7,z:32,w:1,d:1}, {x:-1,z:24,w:1,d:2,top:0.45}];
      view.clear = player(new PerspectiveCamera(), walls).clear;
      for (let i = 0; i < 8; i++) {
        if (i === 1) {
          view.eye.x = -14;
          view.eye.z = 14;
          view.dir = {x:-1,y:0,z:0};
        }
        if (i === 2) Object.assign(state,{count:1,solved:1});
        if (i === 3) state.solved = 2;
        if (i === 4) state.count = 2;
        if (i === 5) Object.assign(state,{count:3,solved:3});
        if (i === 6) {
          state.clear = true;
          Object.assign(view.eye,{x:16,z:-7});
          view.dir = {x:0,y:0,z:-1};
        }
        for (let frame = 0; !d.active && frame < 900; frame++) {
          if (i === 0) view.eye.z -= 3/60;
          if (i === 1) view.eye.x -= 3/60;
          advance(1/60);
        }
        const a = d.active;
        assert.ok(a, 'missing encounter ' + i + ' for seed ' + seed);
        assert.equal(d.canPower, i >= 6);
        assert.ok(outdoors(a.point) && gap(view,a) >= 4.49);
        assert.ok(view.clear(view.eye,a.point));
        assert.ok(view.clear({...view.eye,y:0},{...a.point,y:0},0.27,2.13));
        if (i === 0) openings.add(Math.round(view.eye.z));
        if (i === 1) echoes.add(Math.round(view.eye.x));
        face(view,a.point);
        if (a.kind === 'front') {
          assert.ok(d.press(view));
          d.release();
        } else advance(0.15);
        assert.equal(a.phase,'recoil');
        advance(1);
        assert.equal(d.active,null);
      }
      assert.ok(d.complete && !d.death);
      assert.equal(d.charges,0);
      assert.deepEqual(d.completed,['treeline','echo','return','wire','crossing','blackout','sweep','carrier']);
      assert.equal(cues.filter(c=>c==='front').length,5);
      assert.equal(cues.filter(c=>c==='rear').length,3);
    }
    assert.ok(openings.size >= 6 && echoes.size >= 6);
  });
}

test('reject a low barrier, a trunk, a building interior and the edge of the world', () => {
  const { d, view, advance } = setup();
  for (const top of [0.46, 4]) {
    view.clear = player(new PerspectiveCamera(), [{x:10,z:-15,w:20,d:0.14,top}]).clear;
    advance(1);
    assert.equal(d.active,null);
  }
  view.clear = () => true;
  Object.assign(view.eye,{x:0,z:7});
  advance(1);
  assert.equal(d.active,null);
  view.eye.z = -39;
  advance(1);
  assert.equal(d.active,null);
  view.dir.z = 1;
  advance(0.3);
  assert.equal(d.active.id,'treeline');
});

test('rear pursuit follows a clear path around the corner without crossing the wall', () => {
  const { d, view, advance } = rear();
  const wall = { x:12, z:-10, w:0.2, d:6 };
  view.clear = player(new PerspectiveCamera(), [wall]).clear;
  const a = d.active;
  for (const [dx,dz,n] of [[0,-1,30],[1,0,64],[0,1,50],[0,0,240]]) {
    for (let i = 0; i < n && !d.death; i++) {
      view.eye.x += dx * 0.075;
      view.eye.z += dz * 0.075;
      const before = {...a.point};
      advance(1/60);
      assert.ok(view.clear(before,a.point,0.18));
      if (d.death) assert.ok(gap(view,a) <= 0.641 && view.clear(a.point,view.eye));
    }
  }
  assert.equal(d.death, 'rear');
});
