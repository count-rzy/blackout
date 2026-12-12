import { normal } from './difficulty.js';

// Milestones are monotonic. An unsafe stage delays the next entry, never skips it.
const encounters = [
  ['treeline', 'front', s => s.departed, 1.85, -0.14],
  ['echo', 'rear', s => s.visited, 4.8, 0.24],
  ['return', 'front', s => s.count >= 1, 1.65, 0.26],
  ['wire', 'rear', s => s.solved >= 2, 4.6, -0.32],
  ['crossing', 'front', s => s.count >= 2, 1.48, -0.22],
  ['blackout', 'front', s => s.count === 3, 1.72, 0.09],
  ['sweep', 'rear', s => s.clear, 4.5, 0.34],
  ['carrier', 'front', s => s.clear && s.nearTower, 1.42, -0.09],
];

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const flat = p => ({ x: p.x, y: 1.35, z: p.z });
const open = () => true;

// Only test a handful of short corridors in the player's collision grid.
function stage(view, rear, offset, range) {
  const { eye, dir, clear = open } = view;
  const angle = Math.atan2(dir.x, dir.z) + (rear ? Math.PI : 0);
  const half = Math.atan(0.7 * view.aspect);
  if (Math.abs(dir.y) > 0.42 || half < 0.08) return;
  for (const r of rear ? [6, 4.5, 3.2] : [range, 9, 7, 5]) {
    for (const side of [offset, -offset, 0]) {
      if (Math.abs(side) > half * 0.7) continue;
      const point = { x: eye.x + Math.sin(angle + side) * r, y: 1.52,
        z: eye.z + Math.cos(angle + side) * r };
      if (clear(flat(eye), point, 0.23) && clear(eye, point)) return { point, side, range: r };
    }
  }
}

function visible(view, point, flash) {
  const { eye, dir, clear = open } = view;
  const x = point.x - eye.x, y = point.y - eye.y, z = point.z - eye.z;
  const length = Math.hypot(x, y, z);
  const depth = x * dir.x + y * dir.y + z * dir.z;
  const horizontal = Math.hypot(dir.x, dir.z);
  const right = (x * dir.z - z * dir.x) / horizontal;
  const up = (y - depth * dir.y) / horizontal;
  // Inset the frustum slightly so a single pixel in a corner cannot count.
  return depth > 0 && Math.abs(right) < depth * 0.66 * view.aspect &&
    Math.abs(up) < depth * 0.66 && (!flash || (length <= 24 && depth > length * 0.888)) &&
    clear(eye, point);
}

// Intersect the centre ray with a narrow, upright torso and head. Check the
// actual aimed height for obstruction, even when the chest is visible.
function onBody({ eye, dir, clear = open }, point) {
  const dx = point.x - eye.x, dz = point.z - eye.z;
  const depth = (dx * dir.x + dz * dir.z) / (dir.x ** 2 + dir.z ** 2);
  if (!(depth > 0)) return false;
  const hit = { x: eye.x + dir.x * depth, y: eye.y + dir.y * depth, z: eye.z + dir.z * depth };
  const radius = Math.min(hit.y > 1.78 ? 0.19 : 0.245, depth * Math.tan(3.5 * Math.PI / 180));
  return hit.y >= 0.88 && hit.y <= 2.12 && distance(hit, point) <= radius && clear(eye, hit);
}

export function director(sound = () => {}, random = Math.random, difficulty = normal) {
  const completed = [];
  let charges = 5, held = false, burst = 0, cooldown = 0, active = null, death = '';
  let departed = false, visited = false, nearTower = false;
  const trail = [];
  function repel() {
    active.phase = 'recoil';
    active.age = 0;
    sound('retreat');
  }
  function press(view) {
    if (held || death || !charges) return false;
    held = true;
    charges--;
    burst = 0.49;
    sound('flash');
    if (active?.kind === 'front' && active.phase !== 'recoil' && visible(view, active.point, true)) repel();
    return true;
  }

  // If the player rounds a corner, follow the last clear section of their actual
  // route. Never cut a wall or use an obstructed line for a lethal touch.
  function pursue(dt, view, speed, stop) {
    const { eye, clear = open } = view;
    const p = active.point;
    const here = flat(eye);
    const direct = clear(p, here, 0.18);
    if (direct) trail.length = 0;
    if (!trail.length || distance(trail.at(-1), here) > 0.17) trail.push(here);
    const target = trail[0];
    if (!direct && !clear(p, target, 0.15)) return;
    const d = distance(p, target);
    const travel = Math.min(speed * dt, Math.max(0, d - (trail.length === 1 ? stop : 0)));
    if (d > 0) {
      p.x += (target.x - p.x) * travel / d;
      p.z += (target.z - p.z) * travel / d;
    }
    if (d <= travel + 0.001 && trail.length > 1) trail.shift();
  }

  function tick(dt, view, state) {
    if (death) return;
    burst = Math.max(0, burst - dt);
    if (state.suspended) return;
    const { eye, clear = open } = view;
    departed ||= distance(eye, { x: -4, z: 58 }) > 12;
    visited ||= state.solved > 0 || state.read || eye.x < -34 || eye.x > 36;
    nearTower ||= state.clear && distance(eye, { x: 10, z: -14 }) < 17;
    if (!active) {
      cooldown -= dt;
      const next = encounters[completed.length];
      if (!next || cooldown > 0 || !state.outdoors ||
          !next[2]({ ...state, departed, visited, nearTower })) return;
      cooldown = 0.21;
      const [id, kind, , originalWait, offset] = next;
      const spawn = stage(view, kind === 'rear', offset, 11 + random() * 3);
      if (!spawn) return;
      const wait = kind === 'rear' ? difficulty.rearLimit ?? originalWait :
        difficulty.windup(originalWait, spawn.range);
      active = { id, kind, ...spawn, age: 0, wait, phase: 'tell', index: completed.length,
        initial: Math.atan2(view.dir.x, view.dir.z), seen: 0 };
      trail.length = 0;
      trail.push(flat(eye));
      // The same yaw offset projects onto opposite stereo sides behind us.
      const pan = Math.sign(spawn.side || offset) * (kind === 'rear' ? 0.72 : -0.72);
      sound(kind, pan);
      return;
    }
    const a = active;
    a.age += dt;
    if (a.phase === 'recoil') {
      if (a.age >= 0.92) {
        completed.push(a.id);
        active = null;
        cooldown = 4 + random() * 2;
      }
    } else if (a.kind === 'rear') {
      const precise = difficulty.rearLimit !== null;
      // In Hardcore the Listener advances steadily for the full three-second
      // deadline. Turning without centering the reticle never stops its approach.
      // Normal retains the original distant, staged encounter.
      const rearSpeed = precise ? (a.range - 0.72) / a.wait : 5.8;
      pursue(dt, view, rearSpeed, precise ? 0 : 5);
      const turned = Math.cos(a.initial - Math.atan2(view.dir.x, view.dir.z)) < -0.34;
      const seen = turned && (precise ? onBody(view, a.point) : visible(view, a.point, false));
      // Only credit the part of this frame before the deadline.
      a.seen = seen ? a.seen + Math.min(dt, a.wait - a.age + dt) : 0;
      if (a.seen + 1e-9 >= difficulty.dwell) repel();
      else if (precise && distance(eye, a.point) < 0.78 && clear(eye, a.point)) death = 'rear';
      else if (!precise && !clear(eye, a.point)) a.age -= dt;
      else if (a.age + 1e-9 >= a.wait) death = 'rear';
    } else {
      const rush = a.age - a.wait;
      if (rush > 0 && a.phase === 'tell') {
        a.phase = 'rush';
        sound('rush');
      }
      pursue(dt, view, rush > 0 ? difficulty.speed(rush) : 0, 0);
      if (rush > 0 && distance(eye, a.point) < 0.92 && clear(eye, a.point)) death = 'front';
    }
  }
  return {
    tick, press, release() { held = false; },
    get active() { return active; },
    get death() { return death; },
    get burst() { return burst; },
    get charges() { return charges; },
    get completed() { return completed.slice(); },
    get canPower() { return completed.length >= 6; },
    get complete() { return completed.length === encounters.length; },
  };
}
