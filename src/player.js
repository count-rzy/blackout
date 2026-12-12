import * as T from '../vendor/three.module.min.js';
import { step } from './audio.js';

export function player(camera, walls) {
  const keys = new Set();
  let yaw = 0.18,
    pitch = -0.045,
    pace = 0,
    stepAt = 0;
  const position = new T.Vector3(-4, 1.62, 58);
  const direction = new T.Vector3();
  const radius = 0.29;
  function look(dx, dy) {
    yaw -= dx * 0.0022;
    pitch = T.MathUtils.clamp(pitch - dy * 0.0022, -1.42, 1.42);
  }

  function blocked(x, z, r) {
    return walls.some((b) => Math.abs(x - b.x) < b.w * 0.5 + r && Math.abs(z - b.z) < b.d * 0.5 + r);
  }

  function move(dt) {
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const stride = (dt * (run ? 3.15 : 1.58)) / (Math.hypot(forward, right) || 1);
    const dx = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * stride;
    const dz = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) * stride;
    const { x, z } = position;
    // Resolve axes independently to slide along walls and door frames.
    if (Math.abs(x + dx) < 72 && !blocked(x + dx, z, radius)) position.x += dx;
    if (z + dz < 70 && z + dz > -41 && !blocked(position.x, z + dz, radius)) position.z += dz;
    pace += Math.hypot(position.x - x, position.z - z);
    if (pace > stepAt) {
      stepAt = pace + (run ? 0.95 : 0.78);
      step();
    }
    camera.position.copy(position);
    camera.position.y += Math.sin(pace * 8) * 0.027;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  function facing(point) {
    const delta = point.clone().sub(camera.position);
    const distance = delta.length();
    if (distance > 2.45 || delta.normalize().dot(camera.getWorldDirection(direction)) < 0.78) return false;
    // Short line-of-sight test prevents picking up through walls or shelving.
    for (let t = 0.08; t < distance - 0.1; t += 0.08) {
      if (blocked(position.x + delta.x * t, position.z + delta.z * t, 0)) return false;
    }
    return true;
  }
  return { move, look, keys, facing };
}
