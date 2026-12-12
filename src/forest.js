import * as T from '../vendor/three.module.min.js';
import { random, surface } from './art.js';

export const tracks = [
  [
    [-4, 71],
    [-4, 51],
    [-8, 40],
    [-6, 28],
    [0, 14],
    [0, 4],
  ],
  [
    [0, 11],
    [-19, 10],
    [-35, 21],
    [-54, 12],
    [-57, -12],
    [-44, -21],
  ],
  [
    [0, 11],
    [24, 7],
    [39, 20],
    [36, 40],
    [55, 47],
    [60, 29],
  ],
  [
    [14, 9],
    [14, -9],
    [10, -18],
  ],
];

function pineCrown(rng) {
  const points = [];
  for (let j = 0; j < 6; j++) {
    const start = 0.21 + j * 0.128,
      radius = 0.19 - j * 0.026;
    for (let i = 0; i < 9; i++) {
      const angle = (i * Math.PI * 2) / 9 + 2 * j;
      const r = radius * (0.65 + rng() * 0.53);
      const x = Math.cos(angle),
        z = Math.sin(angle);
      const tip = [r * x, start - rng() * 0.09, r * z];
      const top = [0, start + 0.23 - j * 0.009, 0];
      for (const side of [-1, 1]) {
        const a = angle + side * 0.44;
        const edge = [Math.cos(a) * r * 0.78, start + 0.03, Math.sin(a) * r * 0.78];
        points.push(...top, ...(side === 1 ? edge : tip), ...(side === 1 ? tip : edge));
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  return geo;
}

export function forest(g) {
  const { box, beam, stone, cylinder, walls, place, mesh } = g;
  const rng = random(1979);
  const floorMap = surface('grit');
  floorMap.repeat.set(58, 58);
  const ground = mesh(
    new T.PlaneGeometry(270, 270),
    new T.MeshLambertMaterial({ map: floorMap, color: 0x49534e }),
    0,
    -0.025,
    0,
  );
  ground.rotation.x = -Math.PI / 2;
  const roadMap = surface('grit');
  roadMap.repeat.set(1, 1);
  const roadMaterial = new T.MeshLambertMaterial({ map: roadMap, color: 0x92918c });
  const routes = [];
  for (const route of tracks) {
    const curve = new T.CatmullRomCurve3(route.map(([x, z]) => new T.Vector3(x, 0, z)));
    const points = curve.getSpacedPoints(Math.round(curve.getLength() / 1.3));
    routes.push(...points);
    const coords = [],
      uv = [],
      indices = [];
    points.forEach((p, i) => {
      const dir = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(i - 1, 0)])
        .normalize();
      for (const s of [-1, 1]) {
        const r = (1.68 + rng() * 0.65) * s;
        const x = p.x + r * dir.z,
          z = p.z - r * dir.x;
        coords.push(x, (0.004 * routes.length) / 100, z);
        uv.push(s > 0 ? 1 : 0, i * 0.25);
        for (let t = 0; t < 6; t++) {
          stone(
            x + rng() - 0.5,
            0.015,
            z + rng() - 0.5,
            rng() * 0.55,
            0.16,
            rng() * 0.6,
            0x474e4a,
            'plain',
            rng() * 3,
          );
        }
      }
      const n = i * 2;
      if (i > 0) indices.push(n - 2, n, n - 1, n, n + 1, n - 1);
      // Pale chips and thin strips of wet gravel break up the road surface.
      for (let k = 0; k < 20; k++) {
        const dx = (rng() - 0.5) * 3.6;
        box(
          p.x + dir.z * dx,
          0.024,
          p.z - dir.x * dx + rng(),
          0.03 + rng() ** 4 * 0.35,
          0.012,
          rng() * 0.18,
          rng() > 0.55 ? 0x373d40 : 0x9ca5ac,
          'plain',
          rng(),
        );
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    mesh(geo, roadMaterial, 0, 0, 0);
  }

  function clear(x, z, pad = 0) {
    return (
      (Math.abs(x) < 17 + pad && z < 14 + pad && z > -25 - pad) ||
      (Math.abs(x + 44) < 10 + pad && Math.abs(z + 24) < 10 + pad) ||
      (Math.abs(x - 59) < 10 + pad && Math.abs(z - 26) < 10 + pad) ||
      routes.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (2.3 + pad) ** 2)
    );
  }
  const crown = pineCrown(rng);
  const farCrown = new T.ConeGeometry(0.18, 0.88, 7).translate(0, 0.55, 0);
  function tree(x, z, h) {
    cylinder(x, h * 0.43, z, h * 0.027, h * 0.87, h * 0.027, 0x27262a);
    const distant = Math.abs(x) > 72 || z < -41 || z > 70;
    place(distant ? farCrown : crown, x, 0, z, h, h, h, rng() < 0.5 ? 0x122028 : 0x19282a, 'plain', rng() * 6);
    if (!distant) walls.push({ x, z, w: h * 0.024, d: h * 0.024 });
    if (h > 12)
      for (let i = 0; i < 5; i++) {
        const a = rng() * 6.28,
          y = 1.6 + rng() * h * 0.22;
        if (!distant) beam([x, y, z], [x + Math.cos(a), y + 0.4, z + Math.sin(a)], 0.063, 0x191d21);
      }
  }
  for (let i = 0; i < 2150; i++) {
    const x = rng() * 210 - 105,
      z = rng() * 194 - 107;
    if (!clear(x, z, 1.35)) tree(x, z, 6 + rng() * 17);
  }
  // Dense banks of rock, bracken and saplings at the edge of the trails.
  for (let i = 0; i < 4400; i++) {
    const p = routes[Math.floor(rng() * routes.length)];
    const x = p.x + rng() * 18 - 9,
      z = p.z + rng() * 18 - 9;
    if (clear(x, z)) continue;
    if (i % 9 === 0) {
      const w = 0.45 + rng() * 2.8;
      stone(x, 0.02, z, w, w * 0.89, w, 0x485157, 'grit', rng() * 6);
      if (w > 1.3) walls.push({ x, z, w: w * 0.59, d: w * 0.59 });
    } else {
      for (let k = 0; k < 4; k++) {
        const h = 0.08 + rng() * 0.56;
        beam(
          [x, 0, z],
          [x + rng() * 0.44 - 0.22, h, z + rng() * 0.44 - 0.22],
          0.045,
          rng() > 0.4 ? 0x354138 : 0x202e2d,
        );
      }
    }
  }
  for (const [x, z, h] of [
    [-14, 23, 16],
    [-12, 27, 15],
    [4, 24, 18],
    [9, 20, 13],
    [-14, 14, 21],
    [13, 14, 17],
    [-19, 3, 15],
  ])
    tree(x, z, h);
  // Solid tree line around the walkable area.
  for (let i = -75; i <= 75; i += 2) {
    tree(i, -42, 17);
    tree(i, 71, 17);
    if (i > -42) {
      tree(-73, i, 17);
      tree(73, i, 17);
    }
  }
}
