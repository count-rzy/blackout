import { steps } from './layout.js';
import { clear, ground } from './route.js';
export function body(z = 43) {
  return { y: ground(z), vx: 0, vz: 0, vy: 0, grounded: true, crouched: false, drop: 0 };
}
export function jump(b) {
  if (!b.grounded || b.crouched) return false;
  b.grounded = false;
  b.vy = 4.7;
  return true;
}
export function integrate(b, x, z, yaw, f, r, run, dt, doors) {
  const speed = (b.crouched ? 1.25 : run ? 4.5 : 2.3) / (Math.hypot(f, r) || 1);
  b.drop += ((b.crouched ? 0.55 : 0) - b.drop) * (1 - Math.exp(-14 * dt));
  const vx = (r * Math.cos(yaw) - f * Math.sin(yaw)) * speed;
  const vz = (-f * Math.cos(yaw) - r * Math.sin(yaw)) * speed;
  if (b.grounded || (b.vy === 4.7 && (f || r)) || (!b.vx && !b.vz)) {
    b.vx = vx;
    b.vz = vz;
  } else if (f || r) {
    const k = 1 - Math.exp(-9 * dt);
    b.vx += (vx - b.vx) * k;
    b.vz += (vz - b.vz) * k;
  }
  const steps = Math.max(1, Math.ceil(dt * 90)),
    h = dt / steps;
  let landed = false;
  for (let i = 0; i < steps; i++) {
    const nx = x + b.vx * h,
      nz = z + b.vz * h;
    const can = (a, c) => clear(a, c, doors) && floor(a, c) <= b.y + (b.grounded ? 0.22 : 0.001);
    if (can(nx, z)) x = nx;
    if (can(x, nz)) z = nz;
    const y = floor(x, z);
    b.y += b.vy * h - 9 * h * h;
    b.vy -= 18 * h;
    const ceiling = z < 0 ? 2.75 : Infinity;
    if (b.y + 1.86 >= ceiling) {
      b.y = ceiling - 1.86;
      b.vy = Math.min(0, b.vy);
    }
    if (b.y <= y || (b.grounded && b.y - y <= 0.12)) {
      if (!b.grounded && b.vy < -1.3) landed = true;
      b.y = y;
      b.vy = 0;
      b.grounded = true;
    } else b.grounded = false;
  }
  return { x, z, landed };
}
export const ledges = steps;
export function floor(x, z) {
  let h = 0;
  for (const [cx, cz, w, d, y] of ledges)
    if (Math.abs(x - cx) < w / 2 + 0.29 && Math.abs(z - cz) < d / 2 + 0.29) h = Math.max(h, y);
  return ground(z) + h;
}
export function stick(dx, dy, radius) {
  const n = Math.hypot(dx, dy) / radius,
    k = n * radius * Math.sin(Math.PI / 8);
  return {
    KeyW: n >= 0.18 && dy < -k,
    KeyS: n >= 0.18 && dy > k,
    KeyA: n >= 0.18 && dx < -k,
    KeyD: n >= 0.18 && dx > k,
    ShiftLeft: n >= 0.82,
  };
}
