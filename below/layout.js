// x, z, width, depth, height. Tall walls are shared by movement, sight and rendering.
export const walls = [],
  cover = [];
export const barriers = [];
for (const s of [-1, 1]) {
  const w = (x, z, a, b) => walls.push([s * x, z, a, b, 3.4]);
  w(26, -19, 0.5, 38);
  w(13, -38, 26, 0.5);
  // Breaks in the facade for the east drain and west emergency door.
  w(13.5, -0.6, 12, 1.2);
  w(24.5, -0.6, 3, 1.2);
  w(2.25, -2.25, 0.5, 2.5);
  w(2.25, -7.75, 0.5, 2.5);
  w(4.5, -14, 0.4, 10);
  w(3.2, -9, 2.4, 0.4);
  w(10, -12, 0.55, 18);
  w(10, -32, 0.55, 12);
  w(17.9, -12, 9, 0.5);
  w(17.9, -25, 9, 0.5);
  w(5, -29, 4, 0.5);
  // Road crossings on either side of the compressor.
  for (let i = 0; i < 12; i++) {
    if (i === 4 || i === 5) continue;
    barriers.push([s * 6.46, 9.6 + i * 3.22, 0.6, 3.22, 0.66]);
  }
  for (const [x, z, a, b, h] of [
    [14, 16, 4, 4, 2.3],
    [22, 10, 3, 3, 2.5],
    [19, 25, 5, 2, 2.1],
    [11, 5, 2, 1.5, 1.7],
    [25, 22, 2, 2, 2.6],
    [7, -13, 2, 4, 2.4],
    [15, -19, 2, 5, 2.1],
    [22, -30, 3, 2, 2.3],
    [5, -34, 2, 3, 2.4],
    [19, -5, 2, 3, 2.1],
  ])
    cover.push([s * x, z, a, b, h]);
}
export const doors = [
  [0, -0.17, 3, 0.32, 'gate'],
  [21.25, -0.6, 3.5, 1.2, 'drain'],
  [-21.25, -0.6, 3.5, 1.2, 'escape'],
  [0, -9, 4, 0.4, 'access'],
  [0, -19, 3, 0.5, 'access'],
];
walls.push([-3, -19, 3, 0.5, 3.4], [3, -19, 3, 0.5, 3.4], [0, -25, 0.6, 6, 3.4]);
export const units = [
  ['mill', -23, 19],
  ['pump', 23, 19],
  ['security', -19, -21],
  ['record', 18, -34],
  ['aerial', -19, 28],
  ['decoy', 3.95, 14.78],
  ['vent', -5, 6.55],
  ['trace', -8, -35],
  ['siren', 22, -9],
];
export const cabinets = units
  .filter(([name]) => !['decoy', 'vent'].includes(name))
  .map(([, x, z]) => [x, z - 0.5, 1.6, 1, 2]);
export const piers = [-9, -17, -25].flatMap((x) => [-1, 1].map((s) => [x + s, 8, 1.6, 1.4, 9]));
export const opened = (flags, key) => flags === true || !!flags?.[key];
export const steps = [
  [-14, 23, 3, 1, 0.18],
  [-14, 24, 3, 1, 0.36],
  [-14, 25, 3, 1, 0.54],
  [15, 22, 4, 0.55, 0.48],
];
