import { clear, visible } from './route.js';
import { path, dist, line } from './navigation.js';
export const rules = {
  easy: {
    range: 17,
    cos: Math.cos(Math.PI / 4),
    sense: 1.5,
    ear: 0.8,
    warning: 1.4,
    speed: 4,
    walk: 1.3,
    investigate: 2.1,
    memory: 1.8,
    search: 9,
    hold: 0.45,
    grace: 6,
  },
  hardcore: {
    range: 25,
    cos: Math.cos((56 * Math.PI) / 180),
    sense: 0.85,
    ear: 1.15,
    warning: 0.85,
    speed: 4.65,
    walk: 1.6,
    investigate: 2.6,
    memory: 3,
    search: 18,
    hold: 0.25,
    grace: 3,
  },
};
const patrol = [
  [0, 25],
  [13, 6],
  [25, 28],
  [0, 4],
  [-14, 24],
  [-25, 5],
  [0, -5],
  [-19, -16],
  [18, -27],
  [0, -12],
].map(([x, z]) => ({ x, z }));
const copy = ({ x, z }) => ({ x, z });
export function createEnemy(mode, player, flags, active = false) {
  const spawn =
    patrol.find((p) => dist(p, player) > 24 && path(p, player, flags).length && !visible(p, player, flags)) ||
    patrol.find((p) => dist(p, player) > 24 && path(p, player, flags).length) ||
    patrol[0];
  return {
    ...spawn,
    mode,
    angle: 0,
    stage: active ? 'patrol' : 'dormant',
    age: 0,
    detect: 0,
    blind: 0,
    grace: rules[mode].grace,
    route: [],
    repath: 0,
    scan: 0,
    seen: false,
    index: 0,
    goal: null,
    noise: null,
    hold: 0,
  };
}
export function noise(e, source, radius, flags) {
  if (['chase', 'grab', 'dead', 'dormant', 'alert'].includes(e.stage)) return;
  if (dist(e, source) > radius * rules[e.mode].ear) return;
  const route = path(e, source, flags);
  if (!route.length) return;
  let length = 0,
    prev = e;
  for (const p of route) {
    length += dist(prev, p);
    prev = p;
  }
  if (length <= radius * rules[e.mode].ear && (!e.noise || e.noise.power < radius))
    e.noise = { ...copy(source), power: radius };
}
function change(e, stage, goal = null) {
  e.stage = stage;
  e.age = 0;
  e.goal = goal;
  e.route = [];
  e.repath = 0;
  e.hold = 0;
  e.noise = null;
  if (stage === 'search') {
    e.detect = 0;
    e.sweep = 0;
  }
}
export function investigate(e, source) {
  if (!['chase', 'grab', 'alert'].includes(e.stage)) change(e, 'investigate', copy(source));
}
function travel(e, dt, flags, speed) {
  if (!e.goal) return;
  e.repath -= dt;
  if (e.repath <= 0) {
    e.route = line(e, e.goal, flags) ? [copy(e.goal)] : path(e, e.goal, flags);
    e.repath = 0.32;
  }
  let budget = speed * dt;
  while (e.route.length && budget > 0) {
    const next = e.route[0],
      d = dist(e, next);
    if (d < 0.015) {
      e.route.shift();
      continue;
    }
    const delta = Math.min(budget, d, 0.048);
    const x = e.x + ((next.x - e.x) * delta) / d,
      z = e.z + ((next.z - e.z) * delta) / d;
    if (!clear(x, z, flags)) {
      e.route = [];
      e.repath = 0;
      break;
    }
    e.angle = Math.atan2(x - e.x, z - e.z);
    e.x = x;
    e.z = z;
    budget -= delta;
  }
}
export function think(e, p, dt, flags) {
  const r = rules[e.mode];
  if (e.stage === 'dormant' || e.stage === 'dead') return;
  e.age += dt;
  e.grace = Math.max(0, e.grace - dt);
  e.scan -= dt;
  const d = dist(e, p);
  const contact = () => !e.grace && d < 0.85 && visible(e, p, flags) && line(e, p, flags);
  if (e.stage === 'grab') {
    if (!contact()) {
      change(e, 'chase', copy(e.last || e));
      return;
    }
    e.hold += dt;
    if (e.hold >= r.hold) change(e, 'dead');
    return;
  }
  if (e.scan <= 0) {
    const interval = d < 30 ? 0.1 : 0.25;
    e.scan = interval;
    const forward = ((p.x - e.x) * Math.sin(e.angle) + (p.z - e.z) * Math.cos(e.angle)) / (d || 1);
    e.seen = d <= r.range && (d < 1.5 || forward >= r.cos || e.stage === 'chase') && visible(e, p, flags);
    if (e.seen) {
      e.last = copy(p);
      e.blind = 0;
      const beam =
        p.light && ((p.x - e.x) * Math.sin(p.yaw) + (p.z - e.z) * Math.cos(p.yaw)) / (d || 1) > 0.92;
      e.detect = Math.min(
        1,
        e.detect + (interval / r.sense) * (beam ? 1.4 : p.z < 0 ? 0.55 : 1) * (d > r.range / 2 ? 0.65 : 1),
      );
    } else {
      e.detect = Math.max(0, e.detect - interval * 0.8);
      e.blind += interval;
    }
    if (e.stage === 'chase') {
      if (e.seen) e.goal = copy(e.last);
      else if (e.blind >= r.memory) change(e, 'search', copy(e.last || e));
    } else if (e.stage !== 'alert') {
      if (e.seen && e.detect >= 1 && !e.grace) change(e, 'alert', copy(e.last));
      else if (e.noise || (e.seen && e.detect >= 0.35)) change(e, 'investigate', copy(e.noise || e.last));
    }
  }
  if (e.stage === 'alert') {
    e.angle = Math.atan2(e.last.x - e.x, e.last.z - e.z);
    if (e.age >= r.warning) change(e, e.seen ? 'chase' : 'search', copy(e.last));
    return;
  }
  if (e.stage === 'chase') {
    if (contact()) {
      change(e, 'grab');
      return;
    }
    travel(e, dt, flags, r.speed);
    return;
  }
  const arrived = !e.goal || dist(e, e.goal) < 0.25;
  if (e.stage === 'investigate' && (arrived || e.age > 45)) change(e, 'search', copy(e.goal || e));
  if (e.stage === 'search') {
    if (e.age >= r.search) change(e, 'return');
    else if (!e.goal || dist(e, e.goal) < 0.35 || (!e.route.length && e.repath <= 0 && e.age > 0.45)) {
      const a = 2.4 * ++e.sweep;
      const next = { x: e.x + Math.sin(a) * 4, z: e.z + Math.cos(a) * 4 };
      e.goal = clear(next.x, next.z, flags) ? next : null;
      e.repath = 0;
      e.angle += dt * 3;
    }
  }
  if (e.stage === 'return' || e.stage === 'patrol') {
    if (arrived || e.age > 34) {
      for (let i = 0; i < patrol.length; i++) {
        const goal = patrol[e.index++ % patrol.length];
        if (dist(e, goal) > 2 && path(e, goal, flags).length) {
          change(e, 'patrol', goal);
          break;
        }
      }
    }
  }
  travel(e, dt, flags, e.stage === 'investigate' ? (flags.escape ? r.speed : r.investigate) : r.walk);
}
