import { clear, stations } from './route.js';
import { floor } from './movement.js';
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function line(a, b, flags) {
  const n = Math.ceil(dist(a, b) / 0.15) || 1;
  let previous = floor(a.x, a.z);
  for (let i = 1; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n,
      z = a.z + ((b.z - a.z) * i) / n;
    const height = floor(x, z);
    if (!clear(x, z, flags) || height - previous > 0.22) return false;
    previous = height;
  }
  return true;
}
// Integer grid. Cache passability per door configuration. Cardinal edges also
// check their midpoint, so thin doors cannot be skipped between grid centres.
const graphs = new Map(),
  stride = 64;
const id = (x, z) => x + 31 + (z + 40) * stride;
const point = (k) => ({ x: (k % stride) - 31, z: Math.floor(k / stride) - 40 });
const dirs = [1, -1, stride, -stride];
function graph(flags) {
  const key = ['gate', 'drain', 'escape', 'access'].map((k) => +!!flags[k]).join('');
  if (graphs.has(key)) return graphs.get(key);
  const mask = new Uint8Array(88 * stride);
  for (let z = -37; z <= 44; z++)
    for (let x = -28; x <= 28; x++) {
      const k = id(x, z);
      if (!clear(x, z, flags)) continue;
      for (const dir of [-1, -stride]) {
        const dx = dir === -1 ? -1 : 0,
          dz = dir === -1 ? 0 : -1;
        if (!clear(x + dx, z + dz, flags) || !clear(x + dx / 2, z + dz / 2, flags)) continue;
        if (Math.abs(floor(x, z) - floor(x + dx, z + dz)) > 0.24) continue;
        mask[k] |= dir === -1 ? 2 : 8;
        mask[k + dir] |= dir === -1 ? 1 : 4;
      }
    }
  graphs.set(key, mask);
  return mask;
}
const queue = new Int16Array(88 * stride),
  parent = new Int16Array(queue.length);
export function path(a, b, flags) {
  const mask = graph(flags);
  function snap(p) {
    let best = Infinity,
      chosen = 0;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const x = Math.round(p.x) + i,
          z = Math.round(p.z) + j,
          k = id(x, z);
        if (mask[k] && dist(p, { x, z }) < best && line(p, { x, z }, flags)) {
          chosen = k;
          best = dist(p, { x, z });
        }
      }
    return chosen;
  }
  const start = snap(a),
    end = snap(b);
  if (!start || !end) return [];
  parent.fill(0);
  parent[start] = -1;
  queue[0] = start;
  let n = 1;
  for (let i = 0; i < n && !parent[end]; i++) {
    const k = queue[i];
    for (let j = 0; j < 4; j++)
      if (mask[k] & (1 << j)) {
        const next = k + dirs[j];
        if (!parent[next]) {
          parent[next] = k;
          queue[n++] = next;
        }
      }
  }
  if (!parent[end]) return [];
  const route = [{ x: b.x, z: b.z }];
  for (let k = end; k !== -1; k = parent[k]) route.push(point(k));
  return route.reverse();
}

// Point at the farthest safe waypoint before the next turn. Walking to
// the cabinet centre would put the player inside its collision volume.
export function guidance(player, id, flags) {
  const [x, , z] = stations[id], front = { x, z: z + 1.36 };
  if (dist(player, front) < 1.05 && player.z > z && line(player, front, flags))
    return { x, z, near: true, distance: 0 };
  const route = path(player, front, flags);
  if (!route.length) return null;
  let index = route.length - 1;
  while (index && !line(player, route[index], flags)) index--;
  let distance = dist(player, route[index]);
  for (let i = index + 1; i < route.length; i++) distance += dist(route[i - 1], route[i]);
  return { ...route[index], distance: Math.ceil(distance), near: false };
}
