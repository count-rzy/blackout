import * as T from '../vendor/three.module.min.js';
import { tracks } from './forest.js';
import { texture } from './art.js';

const steel = 0x414751,
  black = 0x191f26,
  rust = 0x763d32,
  concrete = 0x85878a;
export const red = 0xff3021;

export function mast(g) {
  const { beam, box, solid, cylinder, bright, glow, sign, lamp } = g;
  const x = 10,
    z = -18;
  const beacons = [],
    bulbs = [];
  function beacon(x, y, z, size) {
    bulbs.push(bright(x, y, z, 0.25, 0.38, 0.25, 0xff4934));
    beacons.push(glow(x, y, z + 0.14, size, 0xff1708));
  }
  for (let i = 0; i < 10; i++) {
    const y = i * 2.6,
      r = 2.5 - i * 0.205,
      next = r - 0.205;
    const color = i % 4 < 2 ? rust : concrete;
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const base = [x + s * r, y, z + t * r];
        beam(base, [x + s * next, y + 2.6, z + t * next], 0.17, color);
        beam(base, [x - s * next, y + 2.6, z + t * next], 0.09, color);
        beam(base, [x + s * next, y + 2.6, z - t * next], 0.09, color);
        if (i === 0) solid(base[0], 0.5, base[2], 0.94, 1, 0.94, concrete, 'grit');
      }
    for (const s of [-1, 1]) {
      box(x, y, z + s * r, r * 2, 0.13, 0.14, steel);
      box(x + s * r, y, z, 0.14, 0.13, r * 2, steel);
    }
    if (i === 5 || i === 9) {
      box(x, y, z, 2 * r + 1, 0.24, 2 * r + 1, black);
      for (const s of [-1, 1]) {
        beacon(x + s * (r + 0.37), y + 0.32, z + r + 0.37, 3.9);
        beam([x + s * r, y, z], [x + s * 16, 0, z - 14], 0.045, black);
        if (i === 5) solid(x + s * 16, 0.56, z - 14, 0.72, 1.12, 0.72, concrete);
      }
    }
  }
  for (const s of [-1, 1]) box(x + s * 0.32, 13, z, 0.09, 26, 0.1, black);
  g.walls.push({ x, z, w: 0.72, d: 0.1 });
  for (let i = 0; i < 64; i++) box(x, i * 0.4, z, 0.68, 0.06, 0.08, steel);
  cylinder(x, 27.4, z, 0.22, 3.6, 0.22, steel);
  beacon(x, 29.25, z, 7);
  for (const s of [-1, 1]) {
    box(x + 1.3 * s, 21, z, 0.22, 2.8, 0.3, concrete);
    box(x + 1.3 * s, 21, z + 0.26, 0.2, 2.7, 0.12, black);
    box(x, 21, z, 2.6, 0.11, 0.12, steel);
  }
  // Grounding cables and the old perimeter fence on either side of the access lane.
  for (const side of [-1, 1]) {
    g.walls.push({ x: 12 + side * 6.6, z: -10.6, w: 6.1, d: 0.11 });
    for (let i = 0; i <= 3; i++) {
      const u = 12 + side * (3.6 + i * 2);
      box(u, 1.33, -10.6, 0.108, 2.66, 0.108, steel);
      if (i === 3) continue;
      for (const y of [0.24, 2.12, 2.42]) box(u + side, y, -10.6, 2, 0.046, 0.046, concrete);
      for (const dx of [-1, 1])
        beam([u + side * (1 + dx), 0.25, -10.6], [u + side * (1 - dx), 2.1, -10.6], 0.051, steel);
    }
    beam([x + side * 0.6, 1.78, z + 3], [x + side * 2, 2.9, z + 2], 0.085, black);
    for (let j = 0; j < 9; j++)
      box(x + side * 2.3, 0.16 + j * 0.1, z + 2.98, 0.5, 0.09, 0.05, j % 2 ? black : 0xd49946);
  }
  sign('HIGH VOLTAGE', 7.4, 1.54, -10.51, 1.68, 0.42, 0, '#7b2b1e');
  // Keep the player outside the low criss-cross steelwork behind the console.
  g.walls.push({ x, z, w: 5, d: 5 });
  const relays = [];
  for (let i = 0; i < 6; i++) {
    const y = 2.6 + i * 3.9;
    const ring = glow(x, y, z + 2.8 - i * 0.31, 6, 0x9beaff);
    relays.push(ring);
  }
  // Transmission pedestal on the approach to the mast.
  solid(x, 1, z + 3.2, 2, 2, 0.85, steel, 'metal');
  box(x, 1.45, z + 3.66, 1.78, 0.93, 0.1, black);
  sign('TRANSMIT', x, 1.76, z + 3.73, 1.48, 0.28);
  for (let i = 0; i < 5; i++) box(x - 0.67 + 0.18 * i, 1.14, z + 3.74, 0.104, 0.115, 0.135, steel);
  box(x + 0.46, 1.29, z + 3.72, 0.51, 0.36, 0.045, concrete);
  const trace = texture(128, 32, (c) => {
    c.fillStyle = '#071217';
    c.fillRect(0, 0, 128, 32);
    c.fillStyle = '#234440';
    for (let i = 0; i < 128; i += 8) c.fillRect(i, 0, 1, 32);
    c.fillStyle = '#bfffee';
    for (let i = 0; i < 128; i++) {
      const amp = 2 + 12 * Math.sin(i * 0.073) ** 6;
      c.fillRect(i, 15 + Math.round(Math.cos(i * 0.9) * amp), 1, 2);
    }
  });
  const scope = g.mesh(
    new T.PlaneGeometry(0.92, 0.2),
    new T.MeshBasicMaterial({ map: trace }),
    x - 0.31,
    1.42,
    z + 3.723,
  );
  const led = glow(x + 0.46, 1.29, z + 3.83, 1.4, red);
  const button = bright(x + 0.46, 1.29, z + 3.75, 0.39, 0.25, 0.1, red);
  const light = lamp(x, 3.6, z + 3.8, red, 9, 8);
  return { beacons, bulbs, led, light, button, scope, relays, point: new T.Vector3(x, 1.43, z + 3.86) };
}

export function station(g) {
  const { box, solid, bright, glow, sign, lamp, beam, cylinder, mesh } = g;
  const wall = 0x939590;
  function section(x, z, w, d) {
    solid(x, 2, z, w, 4, d, wall, 'siding');
  }
  section(-8, -0.5, 0.28, 11);
  section(8, -0.5, 0.28, 11);
  section(0, -6, 16, 0.28);
  section(-4.5, 5, 7, 0.3);
  section(4.5, 5, 7, 0.3);
  solid(0, 3.4, 5, 2, 1.2, 0.3, wall, 'siding');
  box(0, 0.035, -0.5, 16, 0.07, 11, 0x555455, 'grit');
  solid(0, 4.15, -0.5, 16.9, 0.35, 11.9, black, 'metal');
  for (const x of [-7.86, -1.1, 1.1, 7.86]) box(x, 2, 5.2, 0.2, 4, 0.2, black);
  for (const x of [-4.55, 4.55]) {
    box(x, 0.36, 5.15, 6.9, 0.72, 0.16, steel, 'grit');
    box(x, 2, 5.18, 3.8, 1.67, 0.12, black);
    for (let i = 0; i < 5; i++) {
      const u = x + (i - 2) * 0.72;
      if (x < 0) g.indicator(u, 2, 5.25, 0.63, 1.42, 0.04, i === 1 ? 0x4a100c : 0xa82e23);
      else box(u, 2, 5.25, 0.63, 1.42, 0.04, 0x18232b);
      box(u, 2.24, 5.3, 0.69, 0.08, 0.06, black);
    }
    box(x, 1.17, 5.34, 4, 0.13, 0.34, black);
    beam([x - 1.85, 1.38, 5.4], [x + 1.85, 2.31, 5.4], 0.24, 0x3a302d);
    if (x > 0) beam([x - 1.79, 2.67, 5.4], [x + 1.82, 1.52, 5.4], 0.28, 0x443930);
  }
  const windowGlow = glow(-4.5, 2, 5.62, 9, 0xed3316);
  solid(0, 2.88, 5.79, 3.65, 0.17, 2.1, black);
  sign('RELAY  07', 0, 3.55, 5.51, 4.18, 0.81);
  const tube = bright(0, 2.76, 6.22, 1.4, 0.075, 0.11, 0xd9f4fe);
  const porch = lamp(0, 2.56, 6.32, 0xcdefff, 13, 8);
  const porchGlow = glow(0, 2.7, 6.35, 3.4, 0xb3dafa);
  lamp(-4.54, 2.65, 6.22, red, 11, 7);
  solid(-2.1, 0.53, 6.22, 0.7, 1.06, 0.66, 0x604936, 'grit');
  // The last shift barricaded the windows and ran a cable through the soffit.
  for (const x of [-7.32, 7.32]) {
    cylinder(x, 1.92, 5.39, 0.135, 3.84, 0.135, rust);
    for (const y of [0.6, 2.87, 3.77]) box(x, y, 5.39, 0.21, 0.086, 0.19, steel);
    beam([x, 3.8, 5.39], [x * 0.83, 4, 5.39], 0.12, rust);
  }
  for (let i = 0; i < 6; i++) box(5.24, 3.46 + i * 0.077, 5.2, 1.37, 0.043, 0.1, black);
  box(0, 4.05, 5.42, 16.95, 0.095, 0.095, steel);
  for (const x of [-1.62, 1.62]) beam([x, 2.3, 5.23], [x, 2.84, 6.58], 0.09, steel);
  for (let i = 0; i < 8; i++) {
    const p = (j) => [2.22 + j * 0.58, 3.93 - Math.sin((j * Math.PI) / 8) * 0.88, 5.54];
    beam(p(i), p(i + 1), 0.038, black);
  }
  // A heavy door hanging open against the inside wall.
  solid(1.07, 1.38, 4.25, 0.16, 2.76, 1.5, rust, 'metal');
  box(0.94, 1.25, 3.64, 0.16, 0.1, 0.1, black);
  cylinder(-6, 5.9, 1, 0.15, 3.2, 0.15, steel);
  const dish = mesh(
    new T.SphereGeometry(1.42, 12, 6, 0, Math.PI * 2, 0, 1.1),
    new T.MeshLambertMaterial({ color: 0x72787a, flatShading: true, side: T.DoubleSide }),
    -6,
    6.85,
    1,
  );
  dish.rotation.z = 2.25;
  dish.rotation.y = 0.5;
  beam([-7, 6, 1.52], [-5.42, 7.26, 0.6], 0.09, black);
  for (let i = 0; i < 3; i++) {
    box(4 + i, 4.9, 3, 0.72, 1.25, 0.72, steel, 'metal');
    box(4 + i, 5.55, 3, 0.93, 0.14, 0.93, black);
  }
  // Separate the archive and the switch room, leaving 1.8 m doorways.
  for (const x of [-2.4, 2.4]) {
    section(x, -2, 0.22, 8);
    section(x, 4.4, 0.22, 1.2);
  }
  sign('ARCHIVE', -2.26, 2.21, 1.1, 1.6, 0.38, Math.PI / 2);
  sign('POWER', 2.26, 2.21, 1.1, 1.5, 0.38, -Math.PI / 2);
  solid(0, 0.53, -5, 3.1, 1.05, 1.6, steel, 'metal');
  sign('← ARCHIVE   POWER →', 0, 2.95, -5.81, 4.24, 0.55, 0, '#6e221a');
  sign('← PUMP HOUSE', 0, 2.34, -5.81, 3.83, 0.46);
  sign('SERVICE YARD →', 0, 1.79, -5.81, 3.83, 0.46);
  for (const z of [-3.3, 0.05]) {
    // Keep the full shelf collision depth without burying the tape boxes in its backing.
    g.walls.push({ x: -4.57, z, w: 4.24, d: 0.86, top: 2.7 });
    box(-4.57, 1.35, z, 4.24, 2.7, 0.12, black);
    for (const x of [-6.65, -4.5, -2.56]) box(x, 1.36, z + 0.385, 0.07, 2.72, 0.07, steel);
    for (let j = 0; j < 4; j++) {
      box(-4.57, 0.46 + j * 0.59, z, 4.23, 0.07, 0.86, steel);
      for (let i = 0; i < 13; i++) {
        if ((i + j) % 6 === 3) continue;
        const x = -6.41 + i * 0.3,
          y = 0.73 + j * 0.59;
        box(x, y, z, 0.268, 0.45, 0.67, i % 3 ? 0x797166 : 0x555956, 'grit');
        box(x, y + 0.08, z + 0.345, 0.18, 0.084, 0.012, (i + j) % 5 ? 0xbbb3a0 : rust);
        box(x, y - 0.09, z + 0.345, 0.075, 0.049, 0.02, black);
      }
    }
  }
  solid(-5.14, 0.52, -5.17, 2.65, 1.04, 1.12, 0x5c4941, 'grit');
  solid(5.98, 0.49, 0.87, 3.33, 0.98, 1.15, steel, 'metal');
  // The operator left the receiver tuned to the emergency frequency.
  box(6.32, 1.42, 0.85, 1.34, 0.89, 0.74, 0x393733, 'grit');
  box(6.32, 1.41, 0.46, 1.19, 0.71, 0.07, black);
  sign('87.6', 6.53, 1.55, 0.414, 0.57, 0.2, Math.PI, '#091518', '#a2e5c3');
  for (let i = 0; i < 6; i++) box(5.87 + i * 0.052, 1.41, 0.41, 0.022, 0.52, 0.04, steel);
  for (let i = 0; i < 3; i++) box(6.3 + i * 0.2, 1.24, 0.383, 0.11, 0.11, 0.12, concrete);
  beam([6.78, 1.8, 0.88], [7.06, 2.67, 0.88], 0.023, concrete);
  for (let i = 0; i < 8; i++)
    box(4.53 + 0.11 * i, 0.082, 0.12 - i * 0.16, 0.24, 0.008, 0.37, 0xaca599, 'grit', i * 1.28);
  for (let i = 0; i < 3; i++) {
    solid(3.37 + i * 1.45, 1.63, -5.31, 1.35, 3.26, 0.91, steel, 'metal');
    for (let j = 0; j < 7; j++) {
      box(3.37 + i * 1.45, 1 + j * 0.28, -4.82, 1.22, 0.24, 0.13, black);
      g.indicator(2.99 + i * 1.45, 1 + j * 0.28, -4.74, 0.062, 0.045, 0.05, j % 3 ? 0x8c1e16 : red);
    }
  }
  solid(7.52, 1.6, -1.58, 0.73, 2.53, 2.23, steel, 'metal');
  sign('MAIN POWER', 7.13, 2.46, -1.58, 1.96, 0.45, -Math.PI / 2, '#772718');
  const sockets = [];
  for (let i = 0; i < 16; i++)
    box(7.108, 0.68, -2.54 + i * 0.128, 0.11, 0.122, 0.126, i % 2 ? 0x151c20 : 0xc68a3e);
  for (const z of [-2.4, -2.22, -0.81]) {
    cylinder(7.48, 3.38, z, 0.092, 1.21, 0.092, black);
    box(7.48, 3.23, z, 0.14, 0.06, 0.14, steel);
  }
  for (const z of [-2.17, -1.58, -0.99]) {
    box(7.1, 1.61, z, 0.22, 1.07, 0.42, black);
    for (const y of [1.19, 2.02]) box(6.94, y, z, 0.17, 0.13, 0.27, 0xac8355);
    for (const y of [1.24, 2])
      for (const dz of [-0.164, 0.164]) box(6.98, y, z + dz, 0.04, 0.044, 0.04, concrete);
    sockets.push({
      halo: glow(6.89, 1.61, z, 0.75, red),
      bar: bright(6.95, 1.61, z, 0.08, 0.68, 0.17, 0xa83320),
    });
  }
  const ceiling = lamp(4.7, 3.17, -1.23, 0xccefff, 0, 8);
  const emergency = lamp(-0.51, 2.68, -3.4, red, 6, 6);
  const strips = [5, 0, -5].map((x) => {
    box(x, 3.92, -1, 1.85, 0.16, 0.56, steel);
    return bright(x, 3.81, -1, 1.67, 0.061, 0.36, 0xc1eeff);
  });
  for (const x of [-2.19, 2.19]) {
    box(x, 0.21, -2, 0.09, 0.28, 8, steel);
    for (const z of [2.04, 3.76]) box(x, 1.48, z, 0.19, 2.96, 0.15, steel);
    box(x, 3, 2.9, 0.19, 0.15, 1.94, steel);
    box(x, 3.59, -0.31, 0.12, 0.1, 9.5, rust);
  }
  for (const z of [-2.81, -2.33, -1.91]) box(0, 0.08, z, 4.28, 0.017, 0.056, 0x968665);
  return {
    porch,
    tube,
    strips,
    porchGlow,
    windowGlow,
    ceiling,
    emergency,
    sockets,
    point: new T.Vector3(6.92, 1.63, -1.58),
  };
}

export function utilityLines(g) {
  const { box, beam, cylinder, solid, sign, glow } = g;
  function line(points, h) {
    let last;
    for (const [x, z] of points) {
      solid(x, h / 2, z, 0.22, h, 0.22, 0x342d28);
      box(x, h - 0.66, z, 3, 0.18, 0.19, black);
      for (const dx of [-1.31, -0.92, 0.92, 1.31]) {
        cylinder(x + dx, h - 0.47, z, 0.13, 0.28, 0.13, steel);
        if (!last) continue;
        const dy = h - 0.35;
        let p = [last[0] + dx, dy, last[1]];
        for (let j = 1; j <= 12; j++) {
          const t = j / 12;
          const q = [
            last[0] + dx + (x - last[0]) * t,
            dy - Math.sin(t * Math.PI) * (dx > 0 ? 1.26 : 1.75),
            last[1] + (z - last[1]) * t,
          ];
          beam(p, q, 0.036, black);
          p = q;
        }
      }
      last = [x, z];
    }
  }
  line(
    [
      [-13, 54],
      [-12, 32],
      [-9.8, 16],
      [-10, 2],
      [-14, -14],
    ],
    9,
  );
  line(
    [
      [5, 35],
      [2.75, 18],
      [10.8, 3],
      [14, -13],
    ],
    8.6,
  );
  for (const route of tracks.slice(1, 3)) {
    for (const [x, z] of route.slice(1, -1)) {
      if (x === -19) continue; // Leave the bend sign unobstructed.
      solid(x + 2, 1.08, z - 2, 0.2, 2.16, 0.2, black);
      cylinder(x + 2, 2.22, z - 2, 0.09, 0.12, 0.09, red, 'unlit');
      cylinder(x + 2, 2.31, z - 2, 0.24, 0.06, 0.24, black);
      glow(x + 2, 2.22, z - 2, 0.95, red);
    }
  }
  function directions(x, z, lines, angle = 0, back = []) {
    solid(x, 1.2, z, 0.16, 2.4, 0.16, black);
    // Sample the rotated boards so the camera cannot pass through their ends.
    for (let u = -1.5; u <= 1.5; u += 0.25)
      g.walls.push({ x: x + u * Math.cos(angle), z: z - u * Math.sin(angle), w: 0.25, d: 0.14 });
    lines.forEach((text, i) => {
      const y = 2.06 - i * 0.55;
      box(x, y, z, 3.25, 0.53, 0.12, black, 'plain', angle);
      const dx = 0.14 * Math.sin(angle), dz = 0.14 * Math.cos(angle);
      sign(text, x + dx, y, z + dz, 3.21, 0.51, angle);
      if (back[i]) sign(back[i], x - dx, y, z - dz, 3.21, 0.51, angle + Math.PI);
    });
  }
  // North is -Z. At the junction the signs face the arrival path (+Z).
  // Facing back out from the station reverses left and right.
  directions(-4.2, 7.65, ['← PUMP HOUSE', 'SERVICE YARD →'], 0.05,
    ['PUMP HOUSE →', '← SERVICE YARD']);
  directions(11.4, 6.2, ['↖ RADIO TOWER', 'SERVICE YARD ↗'], -0.78);
  directions(-9.55, 45, ['RELAY 07  ↑']);
  // Follow each road's tangent. An up arrow means continue along the trail.
  directions(-18, 7.05, ['↖ PUMP HOUSE'], 1.81, ['↑ RELAY 07']);
  directions(-52.4, 1, ['↑ PUMP HOUSE'], 0.1, ['↑ RELAY 07']);
  directions(34.3, 24, ['↑ SERVICE YARD'], Math.PI, ['↑ RELAY 07']);
  directions(53.92, 36.5, ['↑ SERVICE YARD'], -0.22, ['↑ RELAY 07']);
  directions(10.3, -7.8, ['↑ TOWER'], 0.21);
  const reflectors = [];
  for (const route of tracks.slice(1, 4)) {
    const curve = new T.CatmullRomCurve3(route.map(([x, z]) => new T.Vector3(x, 0, z)));
    const steps = Math.ceil(curve.getLength() / 9);
    for (let i = 1; i < steps; i++) {
      const p = curve.getPointAt(i / steps), t = curve.getTangentAt(i / steps);
      const x = p.x + 2.13 * t.z, z = p.z - 2.13 * t.x;
      const color = route === tracks[1] ? 0x6ac5eb : route === tracks[2] ? 0xff9e50 : 0xc5f5ff;
      box(x, 0.32, z, 0.11, 0.64, 0.11, black);
      g.indicator(x, 0.68, z, 0.12, 0.12, 0.12, color);
      reflectors.push(glow(x, 0.7, z, 0.85, color));
    }
  }
  return reflectors;
}
