import * as T from '../vendor/three.module.min.js';
import { ground } from './route.js';

export function detailing(scene, { add: b, pipe: p, mats }, plate, leaf) {
  const half = Math.PI / 2;
  // Soft contact under fixed equipment, independent of shadow-map resolution.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d'),
    fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, '#000e');
  fade.addColorStop(0.58, '#0009');
  fade.addColorStop(1, '#0000');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry();
  function contact(x, z, w, d, offset = 0.018) {
    const spot = new T.Mesh(plane, shadow);
    spot.position.set(x, ground(z) + offset, z);
    spot.scale.set(w, d, 1);
    spot.rotation.x = -half - (z > 8 ? Math.atan(0.155) : 0);
    scene.add(spot);
  }
  contact(4.67, 13, 4, 5);
  contact(4.67, 13, 3.34, 1.39, 0.073);
  contact(-5, 5, 3.6, 6);
  contact(-2.6, 31.8, 3.2, 1.35);
  contact(0, 0.26, 9, 1.7);
  contact(0, -17.86, 5, 2.3);
  const wire = (points, r = 0.032, material = mats.rubber) => {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const mesh = new T.Mesh(
      new T.TubeGeometry(curve, Math.max(24, points.length * 5), r, 7, false),
      material,
    );
    mesh.castShadow = true;
    scene.add(mesh);
  };
  wire(
    [
      [3.71, ground(13) + 0.67, 13],
      [3.77, ground(13) + 0.28, 13.5],
      [3.14, ground(13.2) + 0.09, 13.2],
      [3.02, ground(12) + 0.06, 12],
      [4.45, ground(10) + 0.06, 10],
      [5, ground(8) + 0.1, 8],
      [5.35, 0.05, 6],
      [5.42, 0.05, 2.2],
      [4.85, 0.06, 0.67],
      [4.76, 1, 0.18],
      [4.8, 1.9, 0.09],
    ],
    0.048,
  );
  for (const s of [-1, 1]) {
    const x = s * 2.55;
    contact(x, 0.59, 3.2, 2.56);
    contact(s * 3.58, -14, 2.6, 9);
    // Hinges, flanged switch housings, retaining collars and safety labels.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) p('steel', x + side * 0.58, 0.69 + i * 0.49, 1.05, 0.026, 0.045, half);
      for (let i = 0; i < 3; i++) p('dark', x + side * 0.71, 0.47 + i * 0.78, 0.98, 0.042, 0.25);
      b('steel', x + side * 0.45, 1.09, 1.075, 0.04, 0.72, 0.075);
    }
    p('steel', x, 1.29, 1.064, 0.303, 0.081, half);
    p('dark', x, 1.29, 1.106, 0.259, 0.023, half);
    for (let i = 0; i < 9; i++) b('dark', x, 0.135 + i * 0.039, 0.999, 1.03, 0.018, 0.034);
    plate(
      x,
      0.715,
      1.044,
      1.06,
      0.14,
      s < 0 ? 'QF-01    /    400 V    ⚡' : 'K-02    /    24 V   DC',
      s < 0 ? 'QF-01    /    400 В    ⚡' : 'К-02    /    24 В',
    );
    for (let i = 0; i < 3; i++) {
      const a = s * (3.65 + i * 0.16);
      p('steel', a, 1.48, 0.12, 0.055, 2.86);
      for (const y of [0.43, 2.37]) p('dark', a, y, 0.12, 0.079, 0.12);
      wire(
        [
          [a, 2.83, 0.12],
          [a, 3.03 + i * 0.1, 0.12],
          [x, 3.03 + i * 0.1, 0.12],
          [x + i * 0.21, 2.86, 0.4],
          [x + i * 0.21, 2.4, 0.46],
        ],
        0.044,
      );
    }
    for (const y of [0.5, 2.36]) b('steel', s * 3.83, y, 0.08, 0.71, 0.077, 0.22);
    b('steel', s * 4.82, 1.91, 0.13, 1.18, 0.96, 0.24);
    for (let j = 0; j < 11; j++) b('dark', s * 4.82, 1.56 + j * 0.07, 0.29, 1.02, 0.046, 0.16, 0.24);
    for (let j = 0; j < 7; j++) {
      const a = s * (1.08 + j * 0.84);
      p('steel', a, 5.26, -0.13, 0.037, 1.04);
      p('dark', a, 4.81, -0.13, 0.071, 0.13);
    }
    for (const y of [5.28, 5.76]) p('steel', s * 3.57, y, -0.13, 0.033, 5.07, 0, half);
    wire(
      [
        [s * 5.95, 5.75, -0.14],
        [s * 4, 4.98, 0.11],
        [s * 0.94, 5.46, -0.1],
        [0, 4.76, 0.12],
      ],
      0.023,
    );
    for (const i of [0, 1, 2]) {
      const z = 3.4 + i * 1.77;
      p('steel', s * 6.78, 1.24, z, 0.062, 1.47);
      p('amber', s * 6.78, 1.89, z, 0.073, 0.18);
    }
    p('steel', s * 6.78, 1.82, 5.17, 0.039, 3.54, half);
    for (const z of [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39]) {
      // Clear road edges with inset retroreflectors.
      b('dark', s * 6.17, ground(z) + 0.39, z, 0.065, 0.2, 0.55, -0.15);
      b('amber', s * 6.127, ground(z) + 0.39, z, 0.026, 0.105, 0.36, -0.15);
    }
    b('dark', s * 1.67, 1.63, 0.053, 0.26, 3.25, 0.12);
    for (let j = 0; j < 13; j++)
      b('amber', s * 1.67, 0.12 + j * 0.25, 0.124, 0.218, 0.113, 0.028, 0, 0, 0.47 * s);
    for (const y of [0.31, 1.6, 2.93]) {
      const rail = new T.Mesh(new T.BoxGeometry(1.29, 0.093, 0.064), mats.dark);
      rail.position.set(0.679 * s, y, 0.011);
      leaf.add(rail);
    }
  }
  b('dark', 0, 3.41, 0.61, 2.36, 0.26, 0.26);
  for (let j = 0; j < 12; j++) b('steel', j * 0.184 - 1, 3.31, 0.78, 0.02, 0.18, 0.046);
  for (let j = 0; j < 5; j++) {
    const x = -5 + j * 0.17;
    wire(
      [
        [x, 1.8, 3.56],
        [x, 0.16, 3.12],
        [x, 0.084, 0.63],
        [x, 0.52, 0.1],
        [x, 1.55, 0.095],
      ],
      0.047,
    );
  }
  // Cross-bracing of the mill's conveyor truss.
  for (let i = 0; i < 37; i++) {
    const x = -10 - i,
      y = 8.34 + i * 0.175;
    b('steel', x, y + 0.51, 8.89, 0.074, 1.3, 0.09, 0, 0, (i % 2 ? 1 : -1) * 0.73);
    b('dark', x, y + 0.95, 8.89, 1.04, 0.089, 0.1, 0, 0, -0.173);
  }
}
