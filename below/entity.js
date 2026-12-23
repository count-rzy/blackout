import { clear, visible } from './route.js';
import { path, dist, line } from './navigation.js';

export const volume = { walk: 10, run: 70, jump: 50, use: 80, switch: 90, alarm: 100 };
export const rules = {
  easy: { radius: 32, repeat: 4, memory: 2.4, search: 9, speed: 4, walk: 1.3, investigate: 2.1, hold: 0.42, grace: 6 },
  hardcore: { radius: 42, repeat: 6, memory: 3.4, search: 16, speed: 4.65, walk: 1.6, investigate: 2.6, hold: 0.26, grace: 3 },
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

export function createEnemy(mode, player, flags) {
  const index = patrol.findIndex(p => dist(p, player) > 24 && path(p, player, flags).length);
  const spawn = patrol[index < 0 ? 0 : index];
  return {
    ...spawn, mode, stage: 'patrol', age: 0, angle: 0, grace: rules[mode].grace,
    index: index + 1, route: [], goal: null, repath: 0, hold: 0,
    last: null, silence: Infinity, sweep: 0, stride: 0,
  };
}

function change(e, stage, goal = null) {
  if (stage !== e.stage) e.age = 0;
  e.stage = stage;
  e.goal = goal;
  e.route = [];
  e.repath = 0;
  if (stage === 'search') e.sweep = 0;
}

// A sound is a single impulse, never a live reference to its emitter.
// Solid doors block propagation. Around corners use the reachable route length.
export function noise(e, source, percent, flags) {
  if (e.stage === 'dead' || !(percent > 0)) return false;
  const r = rules[e.mode], radius = r.radius * Math.min(percent, 100) / 100;
  if (dist(e, source) > radius) return false;
  if (!line(e, source, flags)) {
    const route = path(e, source, flags);
    if (!route.length) return false;
    let length = 0, prev = e;
    for (const point of route) {
      length += dist(prev, point);
      if (length > radius) return false;
      prev = point;
    }
  }
  const repeat = e.silence <= r.repeat;
  e.silence = 0;
  e.last = copy(source);
  change(e, repeat ? 'hunt' : 'investigate', copy(e.last));
  return true;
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
    e.stride += delta;
    e.x = x;
    e.z = z;
    budget -= delta;
  }
}

function patrolNext(e, flags) {
  for (let i = 0; i < patrol.length; i++) {
    const target = patrol[e.index++ % patrol.length];
    if (dist(e, target) > 2 && path(e, target, flags).length) {
      change(e, 'patrol', target);
      return;
    }
  }
}

export function think(e, p, dt, flags) {
  if (e.stage === 'dead') return;
  const r = rules[e.mode];
  e.age += dt;
  e.silence += dt;
  e.grace = Math.max(0, e.grace - dt);
  // Only physical contact tests the current player coordinates. No sight cone.
  if (!e.grace && dist(e, p) < 0.82 && visible(e, p, flags) && line(e, p, flags)) {
    e.hold += dt;
    if (e.hold >= r.hold) change(e, 'dead');
    return;
  }
  e.hold = 0;
  const arrived = !e.goal || dist(e, e.goal) < 0.22;
  if (e.stage === 'hunt' && (arrived || e.silence >= r.memory))
    change(e, 'search', copy(e.last));
  if (e.stage === 'investigate' && (arrived || e.age > 35))
    change(e, 'search', copy(e.last));
  if (e.stage === 'search') {
    if (e.age >= r.search) patrolNext(e, flags);
    else if (!e.goal || dist(e, e.goal) < 0.28 || (!e.route.length && e.repath <= 0 && e.age > 0.5)) {
      const angle = ++e.sweep * 2.4, radius = 2 + (e.sweep % 3);
      const q = { x: e.last.x + Math.sin(angle) * radius, z: e.last.z + Math.cos(angle) * radius };
      e.goal = clear(q.x, q.z, flags) && line(e.last, q, flags) ? q : null;
      e.repath = 0;
    }
  } else if (e.stage === 'patrol' && (arrived || e.age > 34)) {
    patrolNext(e, flags);
    e.age = 0;
  }
  travel(e, dt, flags, e.stage === 'hunt' ? r.speed : e.stage === 'investigate' ? r.investigate : r.walk);
}
