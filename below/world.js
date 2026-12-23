import { expand } from './sectors.js';
import { utilities } from './utilities.js';
import { quarry } from './cut.js';
import { detailing } from './industrial.js';
import * as T from '../vendor/three.module.min.js';
import { builder, seeded } from './render.js';
import { ground } from './route.js';
import { barriers } from './layout.js';

export function build(scene, profile, ru, assets) {
  const { add: b, pipe: p, mats, finish } = builder(scene, assets),
    rand = seeded(876),
    half = Math.PI / 2;
  const slope = -Math.atan(0.155);
  const signs = [];
  const halo = document.createElement('canvas');
  halo.width = halo.height = 128;
  const ctx = halo.getContext('2d'),
    falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, a] of [
    [0, 1],
    [0.05, 0.73],
    [0.14, 0.31],
    [0.37, 0.09],
    [1, 0],
  ])
    falloff.addColorStop(r, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(halo);
  function scatter(x, y, z, w, h, tint, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: tint,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.userData.interior = z < -1;
    sprite.scale.set(w, h, 1);
    scene.add(sprite);
    return sprite;
  }

  function plate(x, y, z, w, h, en, local, light = false) {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = Math.round((768 * h) / w);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x777777, roughness: 0.64 }),
    );
    mesh.position.set(x, y, z);
    mesh.userData.interior = z < -1;
    scene.add(mesh);
    signs.push((russian) => {
      const ctx = c.getContext('2d');
      ctx.fillStyle = light ? '#c6ac77' : '#242a2e';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = light ? '#242a2e' : '#eac993';
      ctx.textAlign = 'center';
      ctx.font = 'bold ' + Math.round(c.height * 0.59) + 'px Arial';
      ctx.fillText(russian ? local : en, 384, c.height * 0.72, 710);
      const dust = seeded(129);
      for (let i = 0; i < c.height * 6; i++) {
        ctx.fillStyle = dust() > 0.4 ? '#1a120f30' : '#ffedd929';
        ctx.fillRect(dust() * 768, dust() * c.height, 1 + dust() * 3, dust() * 6);
      }
      map.needsUpdate = true;
    });
  }
  function bulb(x, y, z, color, intensity, range) {
    const l = new T.PointLight(color, intensity, range, 1.65);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }

  quarry(scene, assets, profile);
  // Thin transition cap closes the ramp joint across the full carriageway.
  b('steel', 0, 0.013, 8, 13, 0.026, 0.24, slope / 2);
  b('road', 0, -0.21, 4, 13, 0.42, 8);
  b('road', 0, ground(28) - 0.21, 28.032, 13, 0.425, 40.51, slope);
  // Retain the upper ramp down to the irregular pit bed. Offset the
  // foundation vertically, not along the slope normal, to keep the lip flush.
  b('cement', 0, ground(40) - 5.21, 40, 12.94, 10, 16.4, slope);
  for (let i = -3; i <= 3; i++) {
    const x = i * 2.02;
    p('steel', x, ground(45.7) + 1.24, 45.7, 0.053, 1.5);
    if (i > -3) {
      for (const h of [1.14, 1.94]) p('dark', x - 1.01, ground(45.7) + h, 45.7, 0.044, 2.02, 0, half);
    }
  }
  for (const [x, z] of barriers) {
    const s = Math.sign(x);
    b('dark', s * 6.154, ground(z) + 0.39, z, 0.04, 0.2, 0.55, slope);
    b('amber', s * 6.127, ground(z) + 0.39, z, 0.026, 0.105, 0.36, slope);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      if (i === 4 || i === 5) continue;
      const z = 9.6 + i * 3.22;
      b('cement', s * 6.46, ground(z) + 0.27, z, 0.6, 0.72, 3.258, slope);
      b('amber', s * 6.46, ground(z) + 0.67, z, 0.59, 0.09, 0.39, slope);
      if (i % 3 === 0) {
        p('steel', s * 6.4, ground(z) + 1.25, z, 0.055, 1.3);
        b('lamp', s * 6.4, ground(z) + 1.89, z, 0.17, 0.12, 0.17);
        scatter(s * 6.4, ground(z) + 1.9, z + 0.1, 2, 1.6, 0xffd49a, 0.44);
      }
    }

    for (let j = 0; j < (profile.shadow ? 11 : 0); j++) {
      const z = 2 + rand() * 41;
      for (let k = 0; k < 5; k++) {
        const dz = rand() * 0.53;
        b(
          'wet',
          s * (1 + (j % 4) + rand() * 0.25),
          ground(z + dz) + 0.009 + k * 0.001,
          z + dz,
          0.12 + rand() * 0.55,
          0.004,
          0.13 + rand() * 0.8,
          z + dz < 8 ? 0 : slope,
          rand() * 0.5,
        );
      }
    }
  }
  const shards = Array.from({ length: 5 }, () => {
    const shard = new T.SphereGeometry(0.5, 5, 3);
    const pos = shard.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setXYZ(i, pos.getX(i) * (rand() + 0.6), pos.getY(i), pos.getZ(i) * (rand() + 0.6));
    shard.computeVertexNormals();
    return shard;
  });
  for (let i = 0; i < profile.detail; i++) {
    const z = rand() * 45,
      size = 0.024 + rand() ** 5 * 0.22;
    b(
      i % 3 ? 'dark' : 'rock',
      (i % 2 ? 1 : -1) * (6.1 - rand() ** 2 * 3.5),
      ground(z) + 0.009,
      z,
      size,
      size * 0.55,
      size * 0.8,
      rand(),
      rand(),
      rand(),
      shards[i % 5],
    );
  }
  b('cement', 0, ground(45.7) + 0.24, 45.7, 13, 0.81, 0.6);
  // Quarry conveyor, head frame and moving hoist wheel.
  for (let i = 0; i < 11; i++) {
    const x = -9 - 4 * i,
      y = 8 + i * 0.7;
    b('steel', x, y, 8, 4.2, 0.66, 2, 0, 0, -0.173);
    b('amber', x, y + 0.5, 9, 4.2, 0.12, 0.12, 0, 0, -0.173);
    if (i % 2 === 0) {
      for (const s of [-1, 1]) b('dark', x + s, y / 2, 8, 0.29, y, 0.33, 0, 0, 0.11 * s);
      b('steel', x, y / 2, 8, 0.15, y, 0.16, 0, 0, 0.28);
    }
  }
  b('steel', -10, 9, 8, 4, 3, 3);
  const wheel = new T.Group();
  scene.add(wheel);
  wheel.position.set(-10, 9, 9.62);
  for (let i = 0; i < 5; i++) {
    const spoke = new T.Mesh(new T.BoxGeometry(2.5, 0.11, 0.14), mats.steel);
    spoke.rotation.z = (i * Math.PI) / 5;
    wheel.add(spoke);
  }
  wheel.add(new T.Mesh(new T.TorusGeometry(1.25, 0.115, 8, 32), mats.steel));
  for (const side of [-1, 1]) {
    for (const y of [1.5, 4.5, 7.2]) b('steel', -10, y, 8.24, 0.104, 3.86, 0.12, 0, 0, side * 0.7);
    p('steel', -10 + side * 1.82, 8.78, 9.61, 0.08, 4);
  }
  p('dark', -10, 9, 9.69, 0.36, 0.38, half);
  p('steel', -10, 9, 9.9, 0.18, 0.27, half);
  for (let j = 0; j < 13; j++) p('steel', -10, 7.4 + j * 0.098, 9.95, 0.018, 4, 0, half);
  b('steel', -10, 7.36, 9.96, 4.27, 0.16, 0.8);
  for (let j = 0; j < 19; j++) b('steel', -8.15, 0.52 + j * 0.39, 9.22, 0.68, 0.046, 0.085);
  for (const x of [-8.49, -7.81]) p('steel', x, 3.87, 9.22, 0.044, 7.68);
  b('led', -10, 10.65, 8, 0.22, 0.3, 0.22);

  // Compressor foundation and outgoing pressure hose.
  b('cement', 4.67, ground(13) - 0.05, 13, 2.65, 0.22, 3.6, slope);
  for (let i = 0; i < 3; i++) b('amber', 3.52, ground(12 + i) + 0.07, 12 + i, 0.11, 0.025, 0.39, slope);
  b('cement', 0, 4.34, -3.4, 14, 1.1, 5.3);
  // Inspection board and manual feeder.
  for (const x of [-3.18, -2.02]) p('steel', x, ground(31.8) + 0.84, 31.8, 0.052, 1.9);
  b('dark', -2.6, ground(31.8) + 1.4, 31.8, 1.7, 1, 0.18);
  plate(-2.6, ground(31.8) + 1.55, 31.901, 1.58, 0.39, '02    /    OUTAGE', '02    /    АВАРИЯ', true);
  plate(-2.6, ground(31.8) + 1.15, 31.901, 1.58, 0.29, '← C   /   D →     40 A', '← C   /   D →     40 А');
  b('steel', -5, 1.1, 5, 1.6, 2.2, 3);
  for (let i = 0; i < 11; i++) b('dark', -5, 1.2 + i * 0.07, 6.52, 1.22, 0.04, 0.1);
  for (let i = 0; i < 3; i++) p('rubber', -5 + i * 0.18, 0.08, 1.76, 0.07, 3.5, half);

  // Portal, blast leaf, roller guides, drain and controls.
  for (const s of [-1, 1]) {
    b('cement', s * 4.45, 2, -0.7, 5.9, 4, 1.4);
    b('steel', s * 1.46, 1.7, 0.06, 0.18, 3.4, 0.26);
    b('steel', s * 2.55, 1.23, 0.51, 1.5, 2.46, 0.96);
    b('dark', s * 2.55, 1.45, 1, 1.3, 1.75, 0.06);
    plate(
      s * 2.55,
      2.01,
      1.04,
      1.22,
      0.32,
      s < 0 ? '01 / FEED' : '02 / LIFT',
      s < 0 ? '01 / ВВОД' : '02 / ШЛЮЗ',
      true,
    );
    for (let i = 0; i < 9; i++) p('steel', s * 1.46, 0.18 + i * 0.36, 0.21, 0.055, 0.085, half);
    for (let i = 0; i < 3; i++)
      b(i ? 'enamel' : 'led', s * 2.55 - 0.37 + i * 0.37, 1.68, 1.06, 0.18, 0.1, 0.05);
  }
  const lever = new T.Mesh(new T.BoxGeometry(0.57, 0.13, 0.18), mats.red);
  lever.position.set(-2.55, 1.26, 1.11);
  scene.add(lever);
  p('red', 2.55, 1.3, 1.1, 0.195, 0.16, half);
  b('cement', 0, 4.02, -0.79, 14, 1.56, 2.8);
  plate(0, 4.12, 0.62, 4, 0.78, 'RELAY   /   02', 'УЗЕЛ   /   02');
  b('lamp', 0, 3.32, 0.746, 2, 0.103, 0.046);
  // Task light above the compressor.
  p('steel', 6.21, ground(13) + 1.95, 13, 0.069, 3.9);
  p('dark', 5.69, ground(13) + 3.87, 13, 0.057, 1.14, 0, half);
  b('dark', 5.12, ground(13) + 3.76, 13, 0.48, 0.28, 0.54, 0, 0, -0.37);
  b('strip', 5.06, ground(13) + 3.62, 13, 0.4, 0.044, 0.46, 0, 0, -0.37);
  bulb(4.94, ground(13) + 3.48, 13, 0xffdeb1, 13, 7);
  const spill = scatter(0, 3.32, 0.85, 6, 3.2, 0xffb468, 0.74);
  scatter(5.03, ground(13) + 3.59, 13.3, 3.6, 3, 0xffe5c2, 0.61);
  scatter(-10, 10.73, 8.15, 2.4, 2.4, 0xff4011, 0.87);
  const flood = bulb(0, 3.16, 1.66, 0xffb568, 21, 9);
  b('dark', 0, 0.011, 2.42, 12, 0.02, 0.4);
  for (let i = 0; i < 137; i++) b('steel', i * 0.087 - 5.93, 0.03, 2.42, 0.04, 0.025, 0.41);
  const leaf = new T.Group();
  scene.add(leaf);
  for (let i = 0; i < 9; i++) {
    const geo = new T.BoxGeometry(2.83, 0.355, 0.31);
    const uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j), 0.13 * (i + uv.getY(j)));
    const slab = new T.Mesh(geo, mats.steel);
    slab.position.set(0, 0.18 + i * 0.36, -0.17);
    slab.castShadow = false;
    leaf.add(slab);
  }
  // Cable trays and coolant lines continue from intake to receiver banks.

  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      p(i === 0 ? 'red' : 'steel', s * (1.17 + i * 0.2), 2.95, -9.7, 0.086, 18.6, half);
    for (let j = 0; j < 9; j++) {
      b('dark', s * 1.48, 2.8, -1.6 - j * 2, 1.05, 0.08, 0.09);
      if (j === 0 || j === 3) b('steel', s * 1.94, 1.51, -1.6 - j * 2, 0.14, 3.03, 0.16);
    }
    for (let j = 0; j < 4; j++) {
      const z = -11.8 - j * 1.46;
      b('dark', s * 3.6, 1.28, z, 1.1, 2.56, 1.36);
      for (let i = 0; i < 15; i++) {
        b('steel', s * 3.04, 0.27 + i * 0.14, z, 0.08, 0.116, 1.21);
        b(i % 4 ? 'lamp' : 'led', s * 2.99, 0.27 + i * 0.14, z + 0.4, 0.03, 0.036, 0.05);
      }
      p('rubber', s * 2.52, 2.79, z, 0.052, 2.1, 0, half);
      p('rubber', s * 3.55, 2.68, z, 0.052, 0.27);
    }
  }
  for (const z of [-3, -8, -14, -17]) {
    b('steel', 0, 3.23, z, 1.85, 0.16, 0.45);
    b('strip', 0, 3.12, z, 1.66, 0.075, 0.29);
  }
  const receiver = bulb(0, 2.89, -16, 0xbfeaff, 12, 8);
  b('steel', 0, 0.57, -18.5, 3, 1.14, 1.4);
  b('dark', 0, 1.61, -18.46, 2.7, 1.18, 1.14);
  plate(0, 1.68, -17.877, 1.88, 0.6, '07    /    87.6 MHz', '07    /    87.6 МГц');
  for (let i = 0; i < 13; i++)
    p(i === 6 ? 'red' : 'enamel', -1.08 + i * 0.18, 1.18, -17.83, 0.058, 0.15, half);
  detailing(scene, { add: b, pipe: p, mats }, plate, leaf);
  const sectorUpdate = expand(scene, b, p, plate, mats);
  utilities(b, p, plate, scatter, profile.shadow);
  finish();
  const translate = (value) => signs.forEach((f) => f(value));
  translate(ru);
  function update(phase, lift, spin, flicker, signal) {
    leaf.position.y = lift * 3.3;
    // Slats retract into the lintel rather than emerging through the roof.
    for (const part of leaf.children) part.visible = part.position.y + leaf.position.y < 3.57;
    wheel.rotation.z = spin;
    lever.rotation.z = phase >= 2 ? 1.2 : 0;
    spill.material.opacity = flicker ? 0.07 : 0.74;
    flood.intensity = flicker ? 1 : 21;
    receiver.intensity = signal ? 0.1 : 12;
  }
  return { update, translate, sectorUpdate };
}
