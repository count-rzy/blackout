import * as T from '../vendor/three.module.min.js';
import { step } from './audio.js';

export function player(camera, walls) {
  const keys = new Set();
  let yaw = 0.18,
    pitch = -0.045,
    pace = 0,
    stepAt = 0;
  const position = new T.Vector3(-4, 1.62, 58);
  const direction = new T.Vector3(),
    delta = new T.Vector3();
  let lift = 0, velocity = 0, moving = false;
  function jump() {
    if (lift || velocity) return;
    velocity = 4.7;
  }
  function checkpoint() {
    position.set(5.95, 1.62, -1.58);
    yaw = 1.98;
    pitch = -0.08;
    lift = velocity = pace = stepAt = 0;
    keys.clear();
    move(0);
  }
  const radius = 0.29;
  // Index expanded wall bounds once. Both feet and sight rays use the same grid.
  const cells = new Map();
  const cell = (n) => Math.floor(n / 5);
  for (const wall of walls) {
    const { x, z, w, d } = wall;
    for (let i = cell(x - w / 2 - radius); i <= cell(x + w / 2 + radius); i++) {
      for (let j = cell(z - d / 2 - radius); j <= cell(z + d / 2 + radius); j++) {
        const id = i * 100 + j;
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(wall);
      }
    }
  }
  function look(dx, dy) {
    yaw -= dx * 0.0022;
    pitch = T.MathUtils.clamp(pitch - dy * 0.0022, -1.42, 1.42);
  }

  function blocked(x, z, r, y = 0) {
    const nearby = cells.get(cell(x) * 100 + cell(z));
    return nearby?.some(
      (b) => y <= (b.top ?? Infinity) && Math.abs(x - b.x) < b.w * 0.5 + r && Math.abs(z - b.z) < b.d * 0.5 + r,
    );
  }

  function move(dt) {
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const stride = (dt * (run ? 4.5 : 2.3)) / (Math.hypot(forward, right) || 1);
    const dx = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * stride;
    const dz = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) * stride;
    const { x, z } = position;
    // Resolve axes independently to slide along walls and door frames.
    if (Math.abs(x + dx) < 72 && !blocked(x + dx, z, radius)) position.x += dx;
    if (z + dz < 70 && z + dz > -41 && !blocked(position.x, z + dz, radius)) position.z += dz;
    // The 0.61 m arc keeps a 1.86 m body below the lowest lintel (2.72 m).
    // Keep the footprint solid in flight, even over low equipment.
    const travel = Math.hypot(position.x - x, position.z - z);
    moving = travel > 0.0001;
    if (velocity || lift) {
      lift += velocity * dt - 9 * dt * dt;
      velocity -= 18 * dt;
      if (lift <= 0) {
        velocity = lift = 0;
        stepAt = -1;
      }
    } else pace += travel;
    if (pace > stepAt) {
      stepAt = pace + (run ? 0.95 : 0.78);
      step(Math.abs(position.x) < 8 && position.z > -6 && position.z < 5, run);
    }
    camera.position.copy(position);
    camera.position.y += lift + Math.sin(pace * 8) * 0.027;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  function aim(point, reach = 2.15) {
    delta.copy(point).sub(camera.position);
    const distance = delta.length();
    if (distance > reach) return 0;
    const score = delta.normalize().dot(camera.getWorldDirection(direction));
    if (score < (distance < 1 ? 0.69 : 0.87)) return 0;
    // Short line-of-sight test prevents picking up through walls or shelving.
    for (let t = 0.08; t < distance - 0.1; t += 0.08) {
      if (blocked(position.x + delta.x * t, position.z + delta.z * t, 0, camera.position.y + delta.y * t))
        return 0;
    }
    return score;
  }
  return { move, look, keys, aim, jump, checkpoint,
    get still() { return !moving && !lift && !velocity; }
  };
}
