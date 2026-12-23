import * as T from '../vendor/three.module.min.js';
import { seeded } from './render.js';
import { ground } from './route.js';

// Each bench runs continuously around the pit. Join the lip of one bench
// to the foot of the next with a gently sloping maintenance shelf.
export function quarry(scene, assets, profile) {
  const rand = seeded(453);
  const low = !profile.shadow;
  function strip(material, cols, rows, point) {
    const g = new T.PlaneGeometry(1, 1, cols, rows);
    const a = g.attributes,
      colors = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * (cols + 1) + i;
        const [x, y, z, u, v, l] = point(i / cols, 1 - j / rows);
        a.position.setXYZ(k, x, Math.abs(x) < 28 && z < 0 && z > -41 && y > -2 ? Math.max(y, 3.82) : y, z);
        a.uv.setXY(k, u, v);
        colors.push(l, l, l);
      }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    material.vertexColors = true;
    material.side = T.DoubleSide;
    const mesh = new T.Mesh(g, material);
    // Let nearer opaque infrastructure populate depth before the pit walls.
    mesh.renderOrder = 3;
    mesh.receiveShadow = false;
    mesh.userData.exterior = true;
    scene.add(mesh);
  }
  // A recessed quarry bed under the benches, never coplanar with the haul road.
  strip(assets.bench, low ? 72 : 144, low ? 72 : 144, (u, v) => {
    const x = 210 * u - 105,
      z = 143 - 210 * v;
    const d = assets.bench.userData.height(x / 21, z / 21);
    return [
      x,
      Math.abs(x) < 31 && z < 3 ? -4 : -2.4 + d * 1.6 + Math.cos(0.2 * x) * 0.38,
      z,
      x / 21,
      z / 21,
      0.54 + d * 0.3,
    ];
  });
  const radius = (a) => 68 + 6 * Math.sin(5 * a) + 3 * Math.cos(9 * a) + 1.7 * Math.cos(a * 19);
  const height = (a, k) =>
    k * (5.8 + 1.9 * Math.sin(2 * a + 0.2) + Math.sin(7 * a) + 0.27 * Math.sin(22 * a)) -
    0.8 +
    Math.sin(a * 14 + k) * 0.9;
  const walls = [];
  for (let k = 0; k < 2; k++) {
    const mat = k % 2 ? assets.rock : assets.bench;
    const sample = mat.userData.height;
    const wall = (a, t) => {
      const u = a * (4 + k * 0.66) + 0.016 * Math.sin(a * 9) + k * 0.4;
      const v = t * 0.72 + k * 0.29 + 0.075 * Math.sin(6 * a);
      const d = sample(u, v);
      const r =
        radius(a) +
        k * 13 +
        2 * t +
        5.6 * d +
        Math.sin(39 * a + k + t) * 0.7 +
        Math.cos(71 * a + t * 2) * 0.39;
      const y =
        T.MathUtils.lerp(height(a, k), height(a, k + 1), t) +
        d * 1.6 +
        0.64 * Math.sin(47 * a + k) +
        0.31 * Math.sin(103 * a) +
        0.18 * Math.sin(208 * a);
      return [Math.sin(a) * r, y, 41 - Math.cos(a) * r, u, v, 0.65 + 0.29 * t + d * 0.4];
    };
    walls.push(wall);
    for (let sector = 0; sector < 8; sector++) {
      const angle = (s) => ((s + sector - 4) * Math.PI) / 4;
      const near = sector === 3 || sector === 4;
      strip(mat, near && !low ? 160 : 76, near && !low ? 28 : 15, (s, t) => wall(angle(s), t));
      if (!k) continue;
      strip(mat, near && !low ? 160 : 76, 1, (s, t) => {
        const a = angle(s),
          pt = t ? wall(a, 0) : walls[k - 1](a, 1);
        return [pt[0], pt[1], pt[2], a * 6, t * 0.65, t ? 0.32 : 0.78];
      });
    }
  }
  // Blasted cut over the reinforced portal. Keep the excavation clear.
  strip(assets.rock, low ? 220 : 450, low ? 50 : 100, (s, t) => {
    const x = (s - 0.5) * 78;
    const u = x / 10 + 0.08 * Math.sin(t * 3),
      v = 1.14 * t + 0.042 * Math.sin(x * 0.6);
    const d = assets.rock.userData.height(u, v);
    const y = -1 + t * (8.2 + 1.9 * Math.sin(x * 0.21) + 0.6 * Math.cos(x * 0.73) + d * 1.6);
    const z = -1.8 - t * 7 + 2.7 * d + 1.1 * Math.sin(x * 0.8 + t) + 0.6 * Math.cos(2 * x + t);
    const roof = Math.abs(x) < 28 && y < 4.6;
    return [x, roof ? 4.6 : y, roof ? Math.min(z, -0.8) : z, u, v, 0.52 + t * 0.26 + d * 0.6];
  });
  function place(template, x, y, z, size, yaw) {
    const obj = template.clone();
    obj.position.set(x, y, z);
    obj.scale.setScalar(size);
    obj.rotation.y = yaw;
    obj.userData.exterior = true;
    if (template === assets.face) obj.renderOrder = 2;
    scene.add(obj);
    return obj;
  }
  for (const s of [-1, 1]) {
    // Runoff and broken stone between the elevated haul road and pit floor.
    strip(assets.bench, low ? 36 : 68, low ? 70 : 144, (u, v) => {
      const z = 55 - 59 * v;
      const x = s * (29.18 + u * 25);
      const sample = assets.bench.userData.height(x / 8, z / 8);
      const fall = 1 - T.MathUtils.smoothstep(u, 0, 0.37);
      const y =
        ground(z) * fall -
        0.26 +
        Math.min(1, u * 12) * (1.3 + 1.1 * Math.sin(x * 0.51 + z * 0.26) + 2.8 * sample);
      return [x, y, z, x / 8, z / 8, 0.49 + sample * 0.6];
    });
    for (let i = 0; i < 8; i++) {
      const x = s * (34 + i * 3);
      place(assets.face, x, -0.65, 2 + rand() * 1.5, 0.73 + rand() * 0.89, rand() * 0.85 - 0.4);
    }
    for (let i = 0; i < 11; i++) {
      const z = 5 + i * 4;
      place(
        assets.face,
        s * (34 + rand() * 1.6),
        ground(z) - 3.35,
        z,
        0.68 + rand() * 1.03,
        -s * 1.35 + rand() * 1.85,
      );
    }
  }
  // Concentrate hardy grass along damp joints, away from wheel paths.
  for (let j = 0; j < 6; j++) {
    const blade = assets.grass[j].children[0],
      count = low ? 40 : 90;
    const mesh = new T.InstancedMesh(blade.geometry, blade.material, count);
    mesh.userData.exterior = true;
    const m = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const z = 3 + rand() * 40,
        s = i % 2 ? 1 : -1;
      m.position.set(s * (5.75 + rand() * 0.42), ground(z) - 0.007, z);
      m.rotation.y = rand() * 6.28;
      m.scale.setScalar(0.85 + rand() * 2.25);
      m.updateMatrix();
      mesh.setMatrixAt(i, m.matrix);
    }
    scene.add(mesh);
  }
  const machine = place(assets.machine, 4.67, ground(13) + 0.06, 13, 1.32, -1.47);
  machine.rotation.order = 'XYZ';
  machine.rotation.x = -Math.atan(0.155);
}
