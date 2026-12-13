import * as T from '../vendor/three.module.min.js';
import { step } from './audio.js';

export function player(camera, walls, roads = []) {
  const keys = new Set();
  let yaw = 0.18,
    pitch = -0.045,
    pace = 0,
    stepAt = 0;
  const position = new T.Vector3(-4, 1.62, 58);
  const direction = new T.Vector3(),
    delta = new T.Vector3();
  let feet = 0, velocity = 0, moving = false, grounded = true, support;
  let vx = 0, vz = 0;
  const radius = 0.29, height = 1.86, jumpSpeed = 4.7;
  function jump() {
    if (!grounded) return;
    grounded = false;
    velocity = jumpSpeed;
  }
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

  const nearby = (x, z) => cells.get(cell(x) * 100 + cell(z));
  function overlaps(b, x, z, r) {
    return Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r;
  }
  function blocked(x, z, r, low, high = low) {
    return nearby(x, z)?.some(b => low < (b.top ?? Infinity) &&
      high >= (b.bottom ?? 0) && overlaps(b, x, z, r));
  }

  // Same spatial index for sight, flash hits and the Listener's swept corridor.
  function clear(a, b, width = 0, height = 0) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const y = a.y + (b.y - a.y) * t;
      if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, width,
        y, y + height)) return false;
    }
    return true;
  }

  function surface() {
    const { x, z } = position;
    if (support) return support.surface || 'stone';
    if (Math.abs(x) < 8 && z > -6 && z < 5) return 'concrete';
    if (Math.abs(x + 44) < 6 && z > -29 && z < -21) return 'metal';
    if (x > 54 && x < 64 && z > 18 && z < 32) return 'stone';
    return roads.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 4) ? 'gravel' : 'soil';
  }

  function vertical(dt) {
    const { x, z } = position;
    let floor = 0, ceiling = Infinity;
    support = null;
    for (const b of nearby(x, z) || []) {
      if (!overlaps(b, x, z, radius)) continue;
      if (b.top <= feet && b.top > floor) {
        floor = b.top;
        support = b;
      }
      if (b.bottom >= feet + height) ceiling = Math.min(ceiling, b.bottom - height);
    }
    feet += velocity * dt - 9 * dt * dt;
    velocity -= 18 * dt;
    if (feet >= ceiling) {
      feet = ceiling;
      velocity = 0;
    }
    if (feet <= floor) {
      if (!grounded && velocity < -1.3) {
        step(surface(), false, true);
        stepAt = pace + 0.62;
      }
      feet = floor;
      velocity = 0;
      grounded = true;
    } else grounded = false;
  }

  function move(dt, attack) {
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const speed = (run ? 4.5 : 2.3) / (Math.hypot(forward, right) || 1);
    const wantX = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * speed;
    const wantZ = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) * speed;
    // Don't lose takeoff velocity to a one-frame key gap or an abrupt turn.
    // Steering changes velocity gradually in mid-air, never the speed cap.
    if (grounded || (velocity === jumpSpeed && (forward || right)) || (vx === 0 && vz === 0)) {
      vx = wantX;
      vz = wantZ;
    } else if (forward || right) {
      const mix = 1 - Math.exp(-9 * dt);
      vx += (wantX - vx) * mix;
      vz += (wantZ - vz) * mix;
    }
    const dx = dt * vx, dz = dt * vz;
    const { x, z } = position;
    // Substeps bound travel at low frame rates, including the edge of a jump.
    const n = Math.max(1, Math.ceil(dt * 90));
    for (let i = 0; i < n; i++) {
      const nx = position.x + dx / n, nz = position.z + dz / n;
      if (Math.abs(nx) < 72 && !blocked(nx, position.z, radius, feet, feet + height - 1e-6)) position.x = nx;
      if (nz < 70 && nz > -41 && !blocked(position.x, nz, radius, feet, feet + height - 1e-6)) position.z = nz;
      if (attack?.phase === 'tell' &&
          Math.hypot(position.x - attack.point.x, position.z - attack.point.z) <
            Math.min(2.2, Math.hypot(x - attack.point.x, z - attack.point.z))) {
        position.x = x;
        position.z = z;
      }
      vertical(dt / n);
    }
    const travel = Math.hypot(position.x - x, position.z - z);
    moving = travel > 0.0001;
    if (grounded) pace += travel;
    if (grounded && pace > stepAt) {
      stepAt = pace + (run ? 1.32 : 0.87) + Math.random() * 0.09;
      step(surface(), run);
    }
    camera.position.copy(position);
    camera.position.y += feet + Math.sin(pace * 8) * 0.027;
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
  return { move, look, keys, aim, jump, clear,
    get grounded() { return grounded; },
    get feet() { return feet; },
    get still() { return !moving && grounded; }
  };
}
