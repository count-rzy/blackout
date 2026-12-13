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
const ground = p => ({ x: p.x, y: 0, z: p.z });
const contact = 0.64;
export function outdoors({ x, z }) {
  return Math.abs(x) < 72 && z > -41 && z < 70 &&
    !(Math.abs(x) < 8.6 && z < 6.7 && z > -6.6) &&
    !(Math.abs(x + 44) < 6.5 && z < -20 && z > -30) &&
    !(x > 53 && x < 65 && z > 18 && z < 32);
}
const open = () => true;

// Only test a handful of short corridors in the player's collision grid.
function stage(view, rear, offset, range) {
  const { eye, dir, clear = open } = view;
  const angle = Math.atan2(dir.x, dir.z) + (rear ? Math.PI : 0);
  const half = Math.atan(0.7 * view.aspect);
  if (Math.abs(dir.y) > 0.42 || half < 0.08) return;
  for (const r of rear ? [range, 5.5, 4.5] : [range, 9, 7, 5]) {
    for (const side of [offset, -offset, 0]) {
      if (Math.abs(side) > half * 0.7) continue;
      const point = { x: eye.x + Math.sin(angle + side) * r, y: 1.52,
        z: eye.z + Math.cos(angle + side) * r };
      if (outdoors(point) && clear(ground(eye), ground(point), 0.27, 2.13) &&
          clear(eye, point)) return { point, side, range: r };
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
  const height = hit.y - (point.y - 1.52);
  const radius = Math.min(height > 1.78 ? 0.19 : 0.245, depth * Math.tan(3.5 * Math.PI / 180));
  return height >= 0.88 && height <= 2.12 && distance(hit, point) <= radius && clear(eye, hit);
}

export function director(sound = () => {}, random = Math.random, difficulty = normal) {
  const completed = [];
  let charges = 5, held = false, burst = 0, cooldown = 0, active = null, death = '';
  let departed = false, visited = false, nearTower = false;
  // Draw route thresholds once. Only eligible outdoor play spends the delay.
  const departure = 9 + 16 * random(), outskirts = 19 + 17 * random();
  const delays = [0.4 + random() * 3, 1 + random() * 5, random() * 2,
    random() * 2, random() * 2, random() * 2, random() * 1.2, random() * 0.8];
  const trail = [];
  function repel() {
    active.phase = 'recoil';
    active.speed = 0;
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
    const { eye, feet = 0, clear = open } = view;
    const p = active.point;
    const here = { x: eye.x, y: feet, z: eye.z };
    const from = { x: p.x, y: p.y - 1.52, z: p.z };
    const passable = to => clear(from, to, 0.19, 2.1);
    const direct = passable(here);
    if (direct) trail.length = 0;
    const last = trail.at(-1);
    if (!last || distance(last, here) > 0.09 || Math.abs(last.y - feet) > 0.08) trail.push(here);
    let budget = speed * dt, moved = 0;
    // Spend the full frame's travel even around a bend. Otherwise a sprinting
    // player can outrun the rush by leaving one breadcrumb per frame.
    while (budget > 0 && trail.length) {
      const target = trail[0];
      if (!direct && !passable(target)) break;
      const d = Math.hypot(target.x - from.x, target.z - from.z, target.y - from.y);
      const travel = Math.min(budget, Math.max(0, d - (trail.length === 1 ? stop : 0)));
      if (travel > 0) {
        from.x += (target.x - from.x) * travel / d;
        from.z += (target.z - from.z) * travel / d;
        from.y += (target.y - from.y) * travel / d;
        budget -= travel;
        moved += travel;
      }
      if (trail.length === 1 || d > travel + 1e-6) break;
      trail.shift();
    }
    p.x = from.x;
    p.z = from.z;
    p.y = from.y + 1.52;
    active.stride += moved;
    active.speed = dt > 0 ? moved / dt : 0;
    return direct && Math.hypot(distance(p, eye), from.y - feet) <= contact + 1e-6 &&
      clear(eye, p);
  }

  function tick(dt, view, state) {
    if (death || state.suspended) return;
    burst = Math.max(0, burst - dt);
    const { eye } = view;
    departed ||= distance(eye, { x: -4, z: 58 }) > departure || state.solved > 0;
    visited ||= state.solved > 0 || state.read || Math.abs(eye.x) > outskirts;
    nearTower ||= state.clear && distance(eye, { x: 10, z: -14 }) < 17;
    if (!active) {
      cooldown -= dt;
      const next = encounters[completed.length];
      if (!next || !state.outdoors ||
          !next[2]({ ...state, departed, visited, nearTower })) return;
      const index = completed.length;
      delays[index] -= dt;
      if (cooldown > 0 || (delays[index] > 0 && !(index === 0 && state.solved))) return;
      cooldown = 0.21;
      const [id, kind, , originalWait, offset] = next;
      const side = (random() < 0.5 ? -1 : 1) * (0.07 + random() * 0.29);
      const rear = kind === 'rear';
      const spawn = stage(view, rear, side, rear ? 5.5 + random() * 3 : 11 + random() * 3);
      if (!spawn) return;
      const wait = kind === 'rear' ? difficulty.rearLimit ?? originalWait :
        difficulty.windup(originalWait, spawn.range);
      active = { id, kind, ...spawn, age: 0, wait, phase: 'tell', index, stride: 0, speed: 0, contactTime: 0,
        initial: Math.atan2(view.dir.x, view.dir.z), seen: 0 };
      trail.length = 0;
      trail.push(ground(eye));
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
      return;
    }
    const rear = a.kind === 'rear';
    const rush = Math.max(0, a.age - a.wait);
    const tellTime = Math.max(0, dt - rush);
    if (rear && a.phase === 'tell') {
      // The last fraction of a frame before the deadline still counts.
      const precise = difficulty.rearLimit !== null;
      const standOff = precise ? 1.45 : 2.25;
      pursue(tellTime, view, (a.range - standOff) / a.wait, standOff);
      const turned = Math.cos(a.initial - Math.atan2(view.dir.x, view.dir.z)) < -0.34;
      const seen = turned && (precise ? onBody(view, a.point) : visible(view, a.point, false));
      a.seen = seen ? a.seen + tellTime : 0;
      if (a.seen + 1e-9 >= difficulty.dwell) return repel();
    } else if (!rear && a.phase === 'tell') {
      pursue(tellTime, view, 0, 0);
    }
    if (a.age + 1e-9 < a.wait) return;
    if (a.phase === 'tell') {
      a.phase = 'rush';
      sound('rush');
    }
    const speed = rear ? Math.min(14, 2.6 + 27 * rush) : difficulty.speed(rush);
    const touching = pursue(Math.min(dt, rush), view, speed, contact);
    // Keep a contact pose on screen before ending the run. Losing sight or
    // breaking contact resets the strike, never the pursuit or the deadline.
    if (touching && (!rear || rush >= 0.18)) {
      if (a.contactTime > 0 && a.contactTime + dt >= 0.09) death = a.kind;
      a.contactTime += Math.min(dt, rush);
    } else a.contactTime = 0;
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
