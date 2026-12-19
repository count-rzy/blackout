import * as T from '../vendor/three.module.min.js';
import { walls, cover, doors, units, steps } from './layout.js';
import { ground } from './route.js';

export function expand(scene, b, p, plate, mats) {
  const slope = -Math.atan(0.155),
    half = Math.PI / 2;
  for (const s of [-1, 1]) {
    b('road', s * 18, -0.21, 4, 22, 0.42, 8);
    b('road', s * 17.75, ground(20) - 0.21, 20.032, 22.5, 0.425, 24.29, slope);
    b('steel', s * 17.73, 0.018, 8, 22.56, 0.045, 0.28, slope / 2);
    b('cement', s * 29.25, 0.54, 4, 0.5, 1.12, 8);
    b('cement', s * 29.25, ground(20) + 0.48, 20, 0.5, 1.16, 24.38, slope);
    b('cement', s * 17.62, ground(32) + 0.43, 32.15, 23.15, 1.04, 0.4);
    b('cement', s * 16.5, 3.99, -0.5, 20, 1.2, 1.5);
    b('cement', s * 27.55, 1.75, -0.6, 3.1, 3.5, 1.2);
    for (let j = 0; j < 8; j++) {
      const z = 3 + j * 4;
      p('steel', s * 28.92, ground(z) + 1.25, z, 0.058, 2.5);
      b('lamp', s * 28.92, ground(z) + 2.5, z, 0.25, 0.18, 0.25);
    }
    for (let j = 0; j < 8; j++) {
      const x = s * (8.4 + j * 2.7);
      b('dark', x, 1.62, -0.11, 0.15, 3.3, 0.24);
    }
    for (const x of [8.3, 12, 21]) {
      for (const z of [-4, -16, -30]) {
        b('steel', x * s, 3.19, z, 2.4, 0.18, 0.55);
        b('strip', x * s, 3.07, z, 2.12, 0.082, 0.32);
      }
    }
    // Strong colour coding runs from each intake to its own equipment bay.
    for (const x of [11, 12, 23]) {
      p(s > 0 ? 'red' : 'amber', s * x, 2.82, -19, 0.086, 37.6, half);
      for (let j = 0; j < 9; j++) b('dark', s * x, 2.98, -3 - j * 4, 0.28, 0.48, 0.08);
    }
    for (const z of [5, 12, 20, 27]) {
      b('amber', s * 26, ground(z) + 0.015, z, 0.13, 0.024, 3, z < 8 ? 0 : slope);
    }
  }
  b('cement', 0, -0.16, -19, 52, 0.32, 38);
  b('cement', 0, 3.55, -19, 52, 0.4, 38);
  for (const [x, z, w, d, h] of walls) {
    b('cement', x, z === -0.6 ? 1.7 : h / 2, z, w, h, d);
    b('dark', x, 0.16, z, w + 0.035, 0.28, d + 0.035);
    b(x < 0 ? 'amber' : 'red', x, 1.22, z, w + 0.022, 0.12, d + 0.022);
  }
  for (const [x, z, w, d, h] of cover) {
    const y = ground(z),
      a = z > 8 ? slope : 0;
    b('steel', x, y + h / 2 - 0.09, z, w, h + 0.22, d, a);
    for (let i = 0; i < 6; i++) b('dark', x + w * (i / 5 - 0.5), y + h / 2, z, 0.08, h + 0.14, d + 0.08, a);
    b('amber', x, y + h, z, w + 0.09, 0.1, d + 0.1, a);
  }
  for (const [x, z, w, d, h] of steps) {
    b('steel', x, ground(z) + h / 2, z, w, h, d, slope);
    b('amber', x, ground(z) + h, z, w, 0.04, 0.09, slope);
  }
  const labels = {
    mill: ['C  /  MILL   32 A', 'C  /  МЕЛЬНИЦА   32 А'],
    pump: ['D  /  PUMP   18 A', 'D  /  НАСОС   18 А'],
    security: ['G  /  SECURITY', 'G  /  ОХРАНА'],
    record: ['F  /  LOG   05:24', 'F  /  ЖУРНАЛ   05:24'],
    aerial: ['I  /  UPLINK', 'I  /  АНТЕННА'],
    trace: ['07  /  VALE', '07  /  ВЕЙЛ'],
    siren: ['TEST  /  SIREN', 'ТЕСТ  /  СИРЕНА'],
  };
  for (const [key, x, z] of units) {
    if (!labels[key]) continue;
    const y = ground(z);
    b('steel', x, y + 0.94, z - 0.5, 1.6, 2.12, 1);
    b('dark', x, y + 1.37, z + 0.015, 1.44, 1.18, 0.06);
    plate(x, y + 1.7, z + 0.06, 1.31, 0.35, ...labels[key], true);
    if (key === 'security') {
      for (let i = 0; i < 12; i++)
        b(
          i === 11 ? 'red' : 'enamel',
          x - 0.16 + (i % 3) * 0.16,
          y + 1.45 - Math.floor(i / 3) * 0.134,
          z + 0.09,
          0.13,
          0.102,
          0.08,
        );
      b('strip', x + 0.51, y + 1.38, z + 0.09, 0.17, 0.05, 0.06);
    } else if (key === 'record' || key === 'trace') {
      for (const side of [-1, 1]) {
        p('steel', x + side * 0.32, y + 1.21, z + 0.08, 0.264, 0.08, half);
        p('dark', x + side * 0.32, y + 1.21, z + 0.14, 0.142, 0.08, half);
        p('enamel', x + side * 0.32, y + 1.21, z + 0.19, 0.04, 0.035, half);
      }
      b('rubber', x, y + 0.952, z + 0.115, 0.64, 0.026, 0.03);
      b('led', x, y + 1.4, z + 0.09, 0.052, 0.05, 0.04);
    } else if (key === 'pump') {
      const wheel = new T.Mesh(new T.TorusGeometry(0.256, 0.034, 8, 24), mats.red);
      wheel.position.set(x, y + 1.18, z + 0.17);
      scene.add(wheel);
      p('steel', x, y + 1.18, z + 0.1, 0.069, 0.24, half);
      for (let j = 0; j < 3; j++) b('red', x, y + 1.18, z + 0.17, 0.49, 0.035, 0.04, 0, 0, (j * Math.PI) / 3);
      for (const s of [-1, 1]) p('enamel', x + s * 0.52, y + 1.34, z + 0.084, 0.11, 0.088, half);
    } else if (key === 'mill') {
      for (let i = -1; i <= 1; i++) {
        b('rubber', x + i * 0.395, y + 1.22, z + 0.09, 0.24, 0.42, 0.09);
        b('red', x + i * 0.395, y + 1.27, z + 0.166, 0.22, 0.105, 0.13);
        b('lamp', x + i * 0.395, y + 1.36, z + 0.14, 0.05, 0.035, 0.025);
      }
    } else {
      p('steel', x, y + 1.19, z + 0.09, 0.27, 0.13, half);
      p('red', x, y + 1.19, z + 0.19, 0.18, 0.12, half);
    }
    for (let j = 0; j < 6; j++) b('rubber', x, y + 0.15 + j * 0.085, z + 0.02, 1.24, 0.03, 0.04);
    b('lamp', x, y + 2.06, z - 0.26, 1.2, 0.09, 0.22);
  }
  for (const s of [-1, 1]) {
    // Boiler drums and switchyard busbars above the two outdoor housings.
    const x = s * 22,
      z = 10,
      y = ground(z) + 2.65;
    for (const dx of [-0.85, 0, 0.85]) {
      p(s > 0 ? 'red' : 'steel', x + dx, y + 0.77, z, 0.34, 1.7);
      p('dark', x + dx, y + 1.58, z, 0.39, 0.13);
      p('steel', x + dx, y + 2, z, 0.09, 0.84);
    }
    p('steel', x, y + 2.42, z, 0.09, 1.9, 0, half);
    plate(
      x,
      y - 0.95,
      z + 1.8,
      2.4,
      0.58,
      s < 0 ? 'C / 32 A' : 'D / 2.2 bar',
      s < 0 ? 'C / 32 А' : 'D / 2,2 бар',
    );
    plate(
      s * 21.25,
      3.9,
      0.28,
      3.25,
      0.63,
      s < 0 ? 'I   /   EXIT' : 'F   /   DRAIN',
      s < 0 ? 'I   /   ВЫХОД' : 'F   /   СТОК',
    );
    plate(
      s * 14,
      2.5,
      0.05,
      4,
      0.64,
      s < 0 ? '←  G   05:17' : '05:24   F  →',
      s < 0 ? '←  G   05:17' : '05:24   F  →',
    );
  }
  for (let i = 0; i < 4; i++) {
    const x = -19 + (i % 2 ? 1 : -1) * 0.53,
      z = 27.5 + (i < 2 ? -0.36 : 0.36);
    p('steel', x, ground(z) + 6, z, 0.065, 10);
  }
  for (let j = 0; j < 10; j++) b('steel', -19, ground(28) + 1.8 + j, 27.5, 1.27, 0.08, 0.88);
  b('led', -19, ground(28) + 11.16, 27.5, 0.24, 0.32, 0.24);
  plate(0, 2.49, -8.72, 2.65, 0.37, '← G   /   H   /   F →', '← G   /   H   /   F →');
  // A single light follows the nearest bank of fixtures without adding
  // one light per rack. Use the same positions as the ceiling strips.
  const serviceLight = new T.PointLight(0xb3d7dc, 0, 12, 1.65);
  scene.add(serviceLight);
  for (const side of [-1, 1]) {
    for (const z of [-12, -25]) {
      plate(
        side * 18,
        2.42,
        z + 0.28,
        4.3,
        0.59,
        side > 0 ? 'F    05:24    →' : '←    G    05:17',
        side > 0 ? 'F    05:24    →' : '←    G    05:17',
      );
    }
    for (const z of [-6, -22, -33]) {
      for (let i = 0; i < 5; i++) b('lamp', side * (10.7 + i * 0.52), 0.025, z, 0.27, 0.019, 0.08);
    }
  }
  const shutters = doors.slice(1).map(([x, z, w, d, key]) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, 3.39, d), mats.steel);
    mesh.position.set(x, 1.7, z);
    scene.add(mesh);
    return [key, mesh];
  });
  return (flags, x, z) => {
    scene.userData.unsealed = flags.gate || flags.drain || flags.escape;
    const bx = Math.abs(x) > 16 ? 21 : 10;
    const bz = z > -10 ? -4 : z > -22 ? -16 : -30;
    serviceLight.position.set(x < 0 ? -bx : bx, 2.97, bz);
    serviceLight.intensity =
      z < -1 ? Math.max(0, 1 - Math.abs(z - bz) / 8) * Math.min(1, Math.abs(x) / 6) * 23 : 0;
    for (const [key, mesh] of shutters) mesh.visible = !flags[key];
  };
}
