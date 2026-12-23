import test from 'node:test';
import assert from 'node:assert/strict';
import { body, jump, integrate, stick } from '../below/movement.js';

test('crouching lowers view and overrides jump and sprint until released', () => {
  const b = body(5);
  b.crouched = true;
  assert.ok(!jump(b));
  let z = 5;
  for (let i = 0; i < 60; i++) z = integrate(b, 0, z, 0, 1, 0, true, 1 / 60, {}).z;
  assert.ok(Math.abs(z - 3.75) < 0.001);
  assert.ok(Math.abs(b.drop - 0.55) < 0.001);
  b.crouched = false;
  assert.ok(jump(b));
});

test('stair support follows each tread, tall lip requires a jump', () => {
  const b = body(22);
  let z = 22;
  for (let i = 0; i < 78; i++) {
    z = integrate(b, -14, z, Math.PI, 1, 0, false, 1 / 60, {}).z;
    assert.ok(b.grounded);
  }
  assert.ok(b.y > 3.1 && z > 24.9);
  const c = body(21);
  z = 21;
  for (let i = 0; i < 30; i++) z = integrate(c, 15, z, Math.PI, 1, 0, false, 1 / 60, {}).z;
  assert.ok(z < 21.5);
  jump(c);
  for (let i = 0; i < 34; i++) z = integrate(c, 15, z, Math.PI, 1, 0, true, 1 / 60, {}).z;
  assert.ok(z > 22);
});
for (const fps of [30, 60, 120]) {
  test('ground speed and jump at ' + fps, () => {
    for (const run of [false, true]) {
      const b = body(43);
      let z = 43;
      for (let i = 0; i < fps * 4; i++) z = integrate(b, 0, z, 0, 1, 0, run, 1 / fps, true).z;
      assert.ok(Math.abs(43 - z - 4 * (run ? 4.5 : 2.3)) < 0.001);
    }
    const b = body(4);
    for (let n = 0; n < 340; n++) {
      assert.ok(jump(b));
      assert.ok(!jump(b));
      let max = 0,
        count = 0;
      while (!b.grounded && count < fps) {
        integrate(b, 0, 4, 0, 0, 0, false, 1 / fps, true);
        max = Math.max(max, b.y);
        count++;
      }
      assert.ok(Math.abs(max - 0.614) < 0.02);
      assert.ok(Math.abs(count / fps - 0.522) < 0.025);
    }
  });
}
test('stick dead zone, diagonal sprint, closed leaf, slope', () => {
  assert.ok(!stick(0, -10, 100).KeyW);
  const s = stick(65, -65, 100);
  assert.ok(s.KeyW && s.KeyD && s.ShiftLeft);
  const b = body(43);
  let z = 43;
  for (let i = 0; i < 130; i++) {
    z = integrate(b, 0, z, 0, 1, 0, true, 0.09, false).z;
    assert.ok(b.grounded);
  }
  assert.ok(z >= 0.29 && z < 0.4);
});
