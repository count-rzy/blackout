import * as T from '../vendor/three.module.min.js';
import { red } from './site.js';

export function depots(g) {
  const { box, solid, cylinder, beam, sign, glow, bright, lamp, mesh } = g;
  const metal = 0x525965,
    dark = 0x1c232c;
  function marker(x, y, z) {
    // Suspended trouble light, with an opaque shade beneath the lens.
    cylinder(x, y + 0.37, z, 0.054, 0.74, 0.054, dark);
    cylinder(x, y, z, 0.155, 0.19, 0.155, red, 'unlit');
    for (const s of [-1, 1]) {
      cylinder(x, y + s * 0.11, z, 0.24, 0.05, 0.24, metal);
      box(x + 0.08 * s, y, z + 0.03, 0.026, 0.23, 0.028, dark);
    }
    glow(x, y, z + 0.1, 1.55, red).material.opacity = 0.56;
    lamp(x, y - 0.36, z + 0.67, red, 10, 7);
  }
  function drum(x, z) {
    cylinder(x, 0.59, z, 0.85, 1.18, 0.85, 0x784335, 'grit');
    for (const y of [0.1, 0.91, 1.16]) cylinder(x, y, z, 0.88, 0.06, 0.88, dark);
    g.walls.push({ x, z, w: 0.78, d: 0.78, top: 1.19 });
  }
  // Pump house with missing doors, pipework and two dead compressors.
  solid(-44, 1.95, -29, 12, 3.9, 0.2, metal, 'metal');
  for (const x of [-50, -38]) solid(x, 1.95, -25, 0.2, 3.9, 8, metal, 'metal');
  for (const x of [-47.75, -40.25]) solid(x, 1.95, -21, 4.5, 3.9, 0.2, metal, 'metal');
  box(-44, 0.015, -25, 11.8, 0.05, 7.9, metal, 'metal');
  solid(-44, 3.99, -25, 12.8, 0.28, 9, dark);
  sign('PUMP HOUSE', -44, 3.4, -20.79, 4, 0.78);
  marker(-44, 2.91, -20.82);
  for (const x of [-46.9, -41.1]) {
    solid(x, 0.75, -24.38, 2.42, 1.5, 2.84, 0x4a5654, 'metal');
    for (let i = 0; i < 3; i++) {
      cylinder(x - 0.7 + i * 0.7, 1.95, -24.52, 0.49, 1.1, 0.49, dark);
      cylinder(x - 0.7 + i * 0.7, 2.48, -24.52, 0.55, 0.14, 0.55, metal);
    }
    const pipe = x < -44 ? x - 1.06 : x + 1.06;
    beam([pipe, 0.95, -23.1], [pipe, 0.3, -22], 0.26, 0x733a2f);
  }
  solid(-39.14, 0.56, -28, 1.91, 1.12, 1.15, 0x705b48, 'grit');
  for (const x of [-50, -49, -48]) drum(x, -20);
  for (const x of [-50, -49]) drum(x, -19);

  // Packing pallets and a low pipe beside the loading apron.
  for (const [x, z] of [[-41, -19], [62, 34]]) {
    solid(x, 0.23, z, 1.65, 0.46, 1.14, 0x805c42, 'grit');
    for (const dx of [-0.68, 0, 0.68]) box(x + dx, 0.23, z, 0.1, 0.48, 1.16, dark);
    solid(x, 0.21, z + 2, 2.32, 0.42, 0.2, 0x844631, 'metal');
  }

  // Service yard. A fenced transformer and a shelter at the end of the trail.
  for (const x of [54, 64]) {
    solid(x, 1.16, 25, 0.16, 2.32, 13, dark);
    for (let i = 0; i <= 13; i++) box(x, 2.45, 18.5 + i, 0.09, 0.34, 0.09, metal);
    solid(x, 1.18, 31.5, 5.2, 2.36, 0.17, metal, 'metal');
  }
  for (const x of [55, 63]) for (const z of [19, 24]) solid(x, 1.85, z, 0.22, 3.7, 0.22, metal);
  solid(59, 3.73, 21.5, 8.9, 0.26, 6, dark);
  solid(59, 1.86, 18.74, 8.2, 3.72, 0.23, metal, 'metal');
  sign('SERVICE YARD', 59, 1.76, 28.14, 4, 0.58);
  marker(59, 2.9, 24.29);
  solid(59, 1.04, 27, 4.9, 2.08, 2.22, metal, 'metal');
  for (let i = 0; i < 4; i++) {
    cylinder(57.24 + i * 1.17, 2.54, 27, 0.38, 1, 0.38, dark);
    for (let j = 0; j < 4; j++) cylinder(57.24 + i * 1.17, 2.33 + j * 0.19, 27, 0.6, 0.08, 0.6, metal);
  }
  solid(56.28, 0.59, 20.2, 2.32, 1.18, 1.21, 0x655446, 'grit');
  for (const z of [20, 21, 22]) drum(62, z);
  drum(61, 20);

  const glass = new T.CylinderGeometry(0.082, 0.082, 0.38, 8);
  const cap = new T.CylinderGeometry(0.104, 0.104, 0.095, 8);
  function fuse(x, y, z) {
    const tube = mesh(glass, new T.MeshBasicMaterial({ color: 0xb1ecfe }), x, y, z);
    const parts = [tube];
    const band = mesh(cap, new T.MeshBasicMaterial({ color: 0x294047 }), x, y, z);
    band.scale.set(0.86, 0.76, 0.86);
    parts.push(band);
    for (const s of [-1, 1]) {
      parts.push(
        mesh(cap, new T.MeshLambertMaterial({ color: 0x995925, emissive: 0x704926 }), x, y + s * 0.22, z),
      );
    }
    const halo = glow(x, y, z, 1.68, 0x92edff);
    const pool = lamp(x, y + 0.28, z + 0.22, 0x78dbff, 1, 2.8);
    return { point: new T.Vector3(x, y, z), parts, halo, pool, taken: false };
  }
  return [fuse(-5.14, 1.32, -4.91), fuse(-39.39, 1.4, -27.72), fuse(56.48, 1.46, 20.49)];
}
