export const ground = (z) => Math.max(0, z - 8) * 0.155;
export const stations = [
  [-2.6, 1.36, 31.9],
  [-2.55, 1.42, 1.04],
  [2.55, 1.42, 1.04],
  [0, 1.38, -17.8],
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
    [s * 1.87, -5, 0.46, 7],
  ]),
];
export function clear(x, z, open) {
  if (z > 45 || z < -18.7) return false;
  const width = z > 0.31 ? (z < 8 ? 6.7 : 5.9) : z > -1.4 ? 1.14 : z > -9.3 ? 1.35 : 4;
  return (
    (open || z > 0.31) &&
    Math.abs(x) < width &&
    !obstacles.some(([cx, cz, w, d]) => Math.abs(cx - x) < w / 2 + 0.31 && Math.abs(cz - z) < d / 2 + 0.31)
  );
}
export function use(state, id) {
  if (id !== state.phase) return 'blocked';
  state.phase++;
  return ['note', 'power', 'door', 'signal'][id];
}
