import { createEnemy, think, noise } from '../below/entity.js';
import assert from 'node:assert/strict';
import test from 'node:test';
const p = { x: 0, z: 6, yaw: 0, light: true };
function start(mode = 'easy') {
  return Object.assign(createEnemy(mode, p, {}, true), {
    x: 0,
    z: 3,
    angle: 0,
    grace: 0,
    stage: 'investigate',
    goal: { x: 0, z: 6 },
  });
}
for (const mode of ['easy', 'hardcore']) {
  test(mode + ' confirms, warns, pursues and kills on contact', () => {
    const e = start(mode),
      stages = new Set();
    for (let i = 0; i < 600; i++) {
      think(e, p, 1 / 60, {});
      stages.add(e.stage);
    }
    for (const stage of ['alert', 'chase', 'grab', 'dead']) assert.ok(stages.has(stage), stage);
  });
  test(mode + ' cannot kill through shutter and forgets concealed target', () => {
    const e = Object.assign(start(mode), { z: 0.34, stage: 'grab', last: { x: 0, z: 0.36 } }),
      player = { ...p, z: -0.5 };
    for (let i = 0; i < 300; i++) think(e, player, 1 / 60, {});
    assert.equal(e.stage, 'search');
    assert.ok(e.last.z > 0);
    for (let i = 0; i < 1200; i++) think(e, player, 1 / 60, {});
    assert.ok(['patrol', 'return'].includes(e.stage));
  });
}
test('noise cannot cross a sealed bunker; grace blocks grab', () => {
  const e = start();
  noise(e, { x: 0, z: -3 }, 28, {});
  assert.equal(e.noise, null);
  noise(e, { x: 1, z: 6 }, 15, {});
  assert.equal(e.noise.x, 1);
  Object.assign(e, { stage: 'chase', grace: 3, z: 5.9 });
  think(e, p, 0.02, {});
  assert.notEqual(e.stage, 'grab');
});
