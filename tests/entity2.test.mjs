import { createEnemy, think, noise, rules, volume } from '../below/entity.js';
import assert from 'node:assert/strict';
import test from 'node:test';

const quiet = { x: 5, z: 21 };
function start(mode = 'easy') {
  return Object.assign(createEnemy(mode, quiet, {}), { x: 0, z: 3, grace: 0 });
}
function advance(e, player, seconds, flags = {}) {
  for (let i = 0; i < seconds * 60; i++) think(e, player, 1 / 60, flags);
}

for (const mode of ['easy', 'hardcore']) {
  test(mode + ' ignores light and silent movement even in front of it', () => {
    const a = start(mode), b = start(mode);
    advance(a, { x: 0, z: 6, yaw: 0, light: true }, 1);
    advance(b, quiet, 1);
    assert.deepEqual(a, b);
    assert.equal(a.stage, 'patrol');
    assert.equal(a.last, null);
  });

  test(mode + ' hears an impulse, hunts the last sound, searches, then resumes patrol', () => {
    const e = start(mode), source = { x: 0, z: 17 };
    assert.equal(noise(e, source, volume.walk, {}), false);
    assert.ok(noise(e, source, volume.run, {}));
    assert.equal(e.stage, 'investigate');
    advance(e, quiet, 0.35);
    source.z = 18;
    assert.ok(noise(e, source, volume.jump, {}));
    assert.equal(e.stage, 'hunt');
    source.x = 4;
    advance(e, source, 1);
    assert.deepEqual(e.last, { x: 0, z: 18 });
    assert.deepEqual(e.goal, e.last);
    assert.equal(e.x, 0);
    advance(e, quiet, rules[mode].memory);
    assert.equal(e.stage, 'search');
    advance(e, quiet, rules[mode].search + 1);
    assert.equal(e.stage, 'patrol');
    noise(e, { ...e }, volume.alarm, {});
    assert.equal(e.stage, 'investigate');
  });

  test(mode + ' kills on sustained physical contact including a silent player, with respawn grace', () => {
    const e = start(mode);
    e.grace = 1;
    const p = { x: 0, z: 3.35 };
    advance(e, p, 0.2);
    assert.equal(e.hold, 0);
    e.grace = 0;
    Object.assign(p, { x: e.x, z: e.z });
    advance(e, p, 0.1);
    assert.ok(e.hold > 0);
    advance(e, quiet, 0.1);
    assert.equal(e.hold, 0);
    advance(e, p, 1);
    assert.equal(e.stage, 'dead');
  });
}

test('closed shutter blocks sound and attacks, open shutter transmits sound', () => {
  const e = Object.assign(start(), { z: 0.36 });
  const p = { x: 0, z: -0.64 };
  assert.equal(noise(e, p, volume.alarm, {}), false);
  assert.equal(e.last, null);
  advance(e, p, 1);
  assert.equal(e.hold, 0);
  assert.ok(noise(e, p, volume.alarm, { gate: true }));
});

test('noise percentages, distance and occlusion determine hearing', () => {
  assert.deepEqual(volume, { walk: 10, run: 70, jump: 50, use: 80, switch: 90, alarm: 100 });
  const e = start();
  assert.ok(noise(e, { x: 0, z: 6 }, volume.walk, {}));
  assert.ok(!noise(e, { x: 0, z: 6.3 }, volume.walk, {}));
  assert.ok(!noise(e, { x: 0, z: 23 }, volume.jump, {}));
  assert.ok(noise(e, { x: 0, z: 23 }, volume.run, {}));
  const blocked = Object.assign(start(), { x: 5, z: 11 });
  assert.ok(!noise(blocked, { x: 8, z: 11 }, volume.walk, {}));
});
