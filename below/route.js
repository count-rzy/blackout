import { walls, cover, barriers, doors, units, cabinets, piers, opened } from './layout.js';
export const ground = (z) => Math.max(0, z - 8) * 0.155;
export const stations = [
  [-2.6, 1.36, 31.9],
  [-2.55, 1.42, 1.04],
  [2.55, 1.42, 1.04],
  [0, 1.38, -17.8],
  ...units.map(([, x, z]) => [x, 1.42, z]),
];
export const obstacles = [
  [-2.6, 31.8, 1.7, 0.26],
  [-2.55, 0.53, 1.5, 0.95],
  [2.55, 0.53, 1.5, 0.95],
  [4.67, 13, 2.65, 3.6],
  [-5, 5, 1.6, 3],
  [0, -18.5, 3, 1.4],
  ...[-1, 1].flatMap((s) => [
    [s * 3.6, -14, 1.1, 6],
    [s * 1.87, -2, 0.46, 2],
    [s * 1.87, -8, 0.46, 2],
  ]),
];
const solids = [...obstacles, ...walls, ...cover, ...barriers, ...cabinets, ...piers];
const grid = new Map();
const cell = (x, z) => Math.floor(x / 4) * 100 + Math.floor(z / 4);
for (const item of solids) {
  const [x, z, w, d] = item;
  for (let a = Math.floor((x - w / 2 - 1) / 4); a <= Math.floor((x + w / 2 + 1) / 4); a++)
    for (let b = Math.floor((z - d / 2 - 1) / 4); b <= Math.floor((z + d / 2 + 1) / 4); b++) {
      const k = a * 100 + b;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(item);
    }
}
export function clear(x, z, flags, r = 0.29, height = 0) {
  if (z > 45 || z < -37.75 || Math.abs(x) > (z > 32 ? 6.15 : z < 0 ? 26 : 29) - r) return false;
  if (z > 31.5 && Math.abs(x) > 6.15 - r) return false;
  if (!opened(flags, 'gate') && Math.abs(x) < 1.6 && Math.abs(z) < 0.06 + r) return false;
  if (z < r && z > -1.42 - r && Math.abs(x) > 1.09 && Math.abs(x) < 7.6) return false;
  if (z < r && z > -1.42 - r && Math.abs(x) > 25.75) return false;
  for (const [a, b, w, d, key] of doors)
    if (!opened(flags, key) && Math.abs(z - b) < d / 2 + r && Math.abs(x - a) < w / 2 + r) return false;
  for (const [a, b, w, d, h = 2.6] of grid.get(cell(x, z)) || [])
    if (height <= h && Math.abs(z - b) < d / 2 + r && Math.abs(x - a) < w / 2 + r) return false;
  return true;
}
export function visible(a, b, flags, trim = 0) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  for (let t = 0.07; t < d - trim; t += 0.07)
    if (!clear(a.x + ((b.x - a.x) * t) / d, a.z + ((b.z - a.z) * t) / d, flags, 0, 1.35)) return false;
  return true;
}
