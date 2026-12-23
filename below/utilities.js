import { ground } from './route.js';
import { units } from './layout.js';

// All structural details live on existing solids, above headroom or outside the rail.
export function utilities(b, p, plate, scatter, detailed) {
  const half = Math.PI / 2;
  // Power feed follows the east berm. Span segments meet at the same
  // parabolic sag samples on both quality tiers.
  for (let i = 0; i < 4; i++) {
    const z = 2 + 15 * i, y = 10 + 1.7 * i;
    p('dark', 31, y / 2 - 1, z, 0.145, y + 2);
    b('steel', 31, y, z, 3.1, 0.14, 0.17);
    b('steel', 31, y - 0.73, z, 1.94, 0.12, 0.14);
    for (const s of [-1, 1])
      b('dark', 31 + s * 0.56, y - 0.54, z, 0.09, 1.54, 0.1, 0, 0, -s * 0.8);
    for (const dx of [-1.35, 0, 1.35]) {
      p('steel', 31 + dx, y + 0.18, z, 0.092, 0.35);
      if (!i) continue;
      const sag = (t) => y + 0.35 - t * 1.7 - 4 * t * (1 - t) * (0.9 + dx * 0.12);
      for (let j = 0; j < 12; j++) {
        const a = sag(j / 12), c = sag((j + 1) / 12);
        const width = detailed ? 0.045 : 0.11;
        b('rubber', 31 + dx, (a + c) / 2, z - (j + 0.5) * 1.25,
          width, width, Math.hypot(1.25, c - a) + 0.01, Math.atan2(c - a, 1.25));
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 21.25;
    // Recessed side entrances and a projecting rain lip.
    b('steel', x, 3.31, 0.58, 4.35, 0.15, 1.5, 0.08);
    b('dark', x, 3.12, 1.08, 1.52, 0.21, 0.31);
    b('lamp', x, 2.99, 1.08, 1.3, 0.06, 0.18);
    scatter(x, 2.94, 1.12, 3.3, 1.8, 0xffb076, 0.47);
    for (const j of [-1, 1]) {
      b('steel', x + j * 1.85, 1.65, 0.05, 0.18, 3.3, 0.24);
      for (let i = 0; i < 10; i++)
        b('amber', x + j * 1.85, 0.28 + i * 0.29, 0.18, 0.17, 0.09, 0.025, 0, 0, j * 0.46);
    }
    // Ventilation stacks, inspection platforms and protective cages.
    const stack = s < 0 ? -14.6 : 17.4;
    const h = s < 0 ? 5.6 : 8.2;
    p('steel', stack, 4.4 + h / 2, -2, 0.82, h);
    for (let i = 0; i < h; i++)
      p('dark', stack, 4.55 + i, -2, 0.88, 0.108);
    p('dark', stack, 4.4 + h, -2, 0.79, 0.78);
    p('steel', stack, 4.84 + h, -2, 1.06, 0.14);
    b('steel', stack, 3.8 + h, -2, 3.1, 0.14, 3.1);
    for (let i = 0; i < 3; i++) {
      b('amber', stack, 4.2 + h + i * 0.35, -0.51, 3.1, 0.04, 0.04);
      p('dark', stack + (i - 1) * 1.5, 4.35 + h, -0.51, 0.036, 1.16);
    }
    for (const j of [-1, 1]) {
      p('steel', stack + j * 0.26, 4.14 + h / 2, -0.37, 0.04, h + 1.7);
      b('dark', stack + j * 1.3, 3.25 + h, -1.05, 0.14, 1.55, 0.14, 0.81);
    }
    for (let i = 0; i < (h + 1.6) / 0.35; i++)
      b('steel', stack, 3.41 + i * 0.35, -0.37, 0.52, 0.04, 0.04);
    b('led', stack, 5.02 + h, -2, 0.16, 0.26, 0.16);
    scatter(stack, 5.09 + h, -1.91, 2.8, 2.8, 0xff3819, 0.6);
    // Extraction duct and paired overhead cable trays down each service wing.
    const duct = s * 18.6;
    b('steel', duct, 3, -19, 1.12, 0.55, 37.5);
    for (let i = 0; i < 18; i++) {
      const z = -1.7 - 2.04 * i;
      b('dark', duct, 3, z, 1.2, 0.64, 0.07);
      if (i % 3 === 0) {
        b('rubber', duct, 2.713, z - 0.68, 0.86, 0.04, 0.73);
        for (let j = 0; j < 9; j++)
          b('steel', duct, 2.68, z - 0.38 - j * 0.075, 0.82, 0.04, 0.027, 0.45);
      }
      p('steel', s * 23, 2.82, z, 0.126, 0.13, half);
      if (detailed)
        for (const j of [-1, 1]) p('dark', duct + j * 0.59, 3.1, z, 0.024, 0.54);
    }
    for (const z of [-12, -25]) {
      // Ribbed wall bays and individual feeds into the service gallery.
      for (const a of [14, 15.5, 20.5, 22]) {
        b('steel', s * a, 1.66, z + 0.27, 0.15, 3.32, 0.12);
        b('dark', s * a, 0.25, z + 0.28, 0.25, 0.5, 0.18);
      }
      b('steel', s * 18, 2.97, z + 0.55, 4.2, 0.12, 0.66);
      b('strip', s * 18, 2.88, z + 0.69, 2.7, 0.04, 0.09);
      scatter(s * 18, 2.83, z + 0.71, 4.1, 1, 0x91deff, 0.29);
      b('dark', s * 18, 1.28, z + 0.275, 3.96, 1.22, 0.043);
      for (let i = 0; i < 14; i++)
        b('steel', s * 18, 0.73 + i * 0.085, z + 0.32, 3.94, 0.053, 0.07, 0.52);
      for (const j of [-1, 0, 1]) b('dark', s * 18 + j * 1.15, 1.3, z + 0.37, 0.047, 1.23, 0.046);
    }
    // Grated drainage channels parallel to the pipe runs.
    b('dark', s * 23.75, 0.005, -19, 0.38, 0.01, 37.8);
    for (const j of [-1, 1]) b('steel', s * 23.75 + j * 0.2, 0.012, -19, 0.045, 0.02, 37.8);
    const count = detailed ? 310 : 155;
    for (let i = 0; i < count; i++)
      b('steel', s * 23.75, 0.012, -0.19 - i * 37.6 / count, 0.36, 0.02, 0.039);
  }
  for (const [name, x, z] of units) {
    if (name === 'vent' || name === 'decoy') continue;
    const y = ground(z);
    b('cement', x, y - 0.055, z - 0.51, 1.82, 0.39, 1.24);
    b('steel', x, y + 2.15, z - 0.34, 1.83, 0.11, 1.48, 0.06);
    b('lamp', x, y + 2.055, z + 0.315, 1.18, 0.048, 0.08);
    scatter(x, y + 2.03, z + 0.38, 2.2, 0.85, 0xffc788, 0.38);
    for (const j of [-1, 1]) {
      b('steel', x + j * 0.74, y + 1.09, z + 0.055, 0.065, 1.9, 0.079);
      p('rubber', x + j * 0.57, y + 0.47, z + 0.067, 0.033, 0.77);
      for (const dy of [0.39, 0.86, 1.83])
        p('enamel', x + j * 0.74, y + dy, z + 0.101, 0.026, 0.025, half);
    }
    if (z < 0) {
      p('steel', x, 2.72, z - 0.73, 0.072, 1.23);
      for (const y of [2.28, 3.22]) p('dark', x, y, z - 0.73, 0.12, 0.12);
    }
  }
  plate(16.78, 1.61, -24.62, 1.35, 0.29, 'EXTRACT  /  04', 'ВЫТЯЖКА  /  04');
}
