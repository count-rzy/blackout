import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from '../vendor/three.module.min.js';
import { mount } from '../below/mount.js';

for (const fps of [15, 30, 60, 120]) {
  test('Chest mount settles after strafing, fast pan and impact at ' + fps + ' fps', () => {
    const rig = mount(), camera = new PerspectiveCamera();
    const player = { y: 0, grounded: true, vy: 0 };
    const frame = (i, dx, landing, reduced = false) =>
      rig.follow(camera, 0, 0, player, i ? 2 : 0, 0, dx, 0, landing, i / fps, 1 / fps, reduced);
    for (let i = 0; i < fps; i++) {
      frame(i, 4.5 / fps, false);
      assert.ok(Math.abs(camera.rotation.z) < 0.06);
      assert.ok(Math.hypot(camera.position.x, camera.position.z) < 0.055);
    }
    frame(fps, 0, true);
    assert.ok(camera.position.y < 1.6);
    for (let i = fps + 1; i <= fps * 2; i++) frame(i, 0, false);
    assert.ok(Math.abs(camera.rotation.z) < 0.0001);
    assert.ok(Math.abs(camera.position.y - 1.62) < 0.006);
    frame(3 * fps, 4.5 / fps, true, true);
    assert.deepEqual(camera.position.toArray(), [0, 1.62, 0]);
    assert.deepEqual(camera.rotation.toArray(), [0, 2, 0, 'YXZ']);
  });
}
