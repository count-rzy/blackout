import * as T from '../vendor/three.module.min.js';
import { floor } from './movement.js';

// Tapered, folded shroud over the shoulders. The lower seam hangs unevenly.
function shroud() {
  const rings = [
    [-0.36, 0.245, 0.24], [-0.17, 0.228, 0.204], [0.1, 0.18, 0.16],
    [0.38, 0.238, 0.184], [0.59, 0.302, 0.193], [0.67, 0.257, 0.182],
    [0.73, 0.156, 0.141], [0.805, 0.15, 0.15],
  ];
  const points = [], triangles = [];
  for (const [row, [y, w, d]] of rings.entries()) {
    for (let i = 0; i < 44; i++) {
      const a = Math.PI * i / 22;
      const fold = (0.018 * Math.sin(9 * a + y) + 0.006 * Math.cos(17 * a)) * (1 - y);
      const edge = row ? 0 : Math.sin(3 * a) * 0.08 + Math.cos(13 * a) * 0.045;
      points.push(Math.cos(a) * (w + fold), y + edge, Math.sin(a) * (d + fold) + y * 0.042);
      const k = row * 44 + i, n = row * 44 + (i + 1) % 44;
      if (row) triangles.push(k - 44, k, n, n, n - 44, k - 44);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x080a0d, roughness: 0.94, side: T.DoubleSide }));
}

function contactShade() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#000e');
  g.addColorStop(0.35, '#0007');
  g.addColorStop(1, '#0000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.Mesh(new T.PlaneGeometry(1.44, 1.44),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
}

// The head turns towards sound, while the feet follow the navigation path.
// The figure has no eyes or independent tracking of the camera.
export function figure(scene) {
  const root = new T.Group(), trunk = new T.Group(), head = new T.Group();
  const shade = contactShade();
  scene.add(root, shade);
  root.add(trunk);
  trunk.add(shroud());
  trunk.add(head);
  head.position.set(-0.03, 0.78, 0.075);
  const ink = new T.MeshStandardMaterial({ color: 0x090a0c, roughness: 0.83 });
  const skin = new T.SphereGeometry(1, 12, 9);
  function shape(parent, x, y, z, w, h, d, lean = 0) {
    const m = new T.Mesh(skin, ink);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.z = lean;
    parent.add(m);
    return m;
  }
  function joint(parent, x, y, z) {
    const part = new T.Group();
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  shape(head, 0, 0.14, 0.04, 0.135, 0.214, 0.155);
  shape(head, 0, 0.11, -0.014, 0.148, 0.24, 0.15, 0.09);
  shape(trunk, 0, 0.72, 0.04, 0.088, 0.21, 0.09);
  shape(trunk, 0, 0.47, 0, 0.265, 0.35, 0.176, -0.09);
  shape(trunk, 0, 0.15, 0, 0.15, 0.29, 0.125);
  shape(trunk, 0, 0, 0, 0.185, 0.142, 0.133);
  const limbs = [-1, 1].map(side => {
    const thigh = joint(root, side * 0.106, 1.02, 0);
    shape(thigh, 0, -0.23, 0, 0.092, 0.3, 0.102);
    const shin = joint(thigh, 0, -0.48, 0);
    shape(shin, 0, -0.23, 0, 0.059, 0.27, 0.07);
    const boot = joint(shin, 0, -0.49, 0);
    shape(boot, 0, 0, 0.065, 0.066, 0.055, 0.145);
    const arm = joint(trunk, side * 0.238, 0.61, 0);
    shape(arm, 0, -0.22, 0, 0.074, 0.32, 0.081);
    const elbow = joint(arm, 0, -0.49, 0);
    shape(elbow, 0, -0.24, 0, 0.052, 0.28, 0.057);
    shape(elbow, 0, -0.52, 0, 0.065, 0.11, 0.047);
    for (let i = 0; i < 4; i++)
      shape(elbow, (i - 1.5) * 0.029, -0.68, 0.018, 0.013, 0.15 - i * 0.014, 0.014, (i - 1.5) * 0.07);
    return { side, thigh, shin, boot, arm, elbow };
  });
  return (e, time) => {
    root.visible = shade.visible = e.stage !== 'dead';
    if (!root.visible) return;
    const hunting = e.stage === 'hunt', searching = e.stage === 'search';
    const moving = e.route.length && !e.hold;
    const cycle = hunting ? 1.82 : 1.38;
    const phase = e.stride * Math.PI * 2 / cycle;
    const swing = moving ? Math.sin(phase) : 0;
    const base = floor(e.x, e.z);
    root.position.set(e.x, base, e.z);
    shade.position.set(e.x, base + 0.018, e.z);
    shade.rotation.x = -Math.PI / 2 - (e.z > 8 ? Math.atan(0.155) : 0);
    root.rotation.y = e.angle;
    trunk.rotation.x = e.hold ? 0.66 : hunting ? 0.45 : 0.135;
    trunk.rotation.z = swing * 0.065;
    head.rotation.z = searching ? 0.62 : 0.22 + 0.072 * Math.sin(time * 1.24);
    const bearing = e.last ? Math.atan2(e.last.x - e.x, e.last.z - e.z) - e.angle : 0;
    head.rotation.y = searching ? Math.sin(time * 2.2) * 0.98 :
      e.stage === 'patrol' ? 0 : T.MathUtils.clamp(Math.atan2(Math.sin(bearing), Math.cos(bearing)), -1, 1);
    // Each foot stays fixed in world space for the support half-cycle.
    // Fit the hip to the available reach before solving the two leg joints.
    let hip = hunting ? 0.94 : 1.01;
    const cos = Math.cos(e.angle), sin = Math.sin(e.angle);
    for (const limb of limbs) {
      const t = (e.stride / cycle + (limb.side < 0 ? 0.5 : 0)) % 1;
      const stride = moving ? cycle * (Math.abs(t - 0.5) - 0.25) : 0;
      const lift = moving && t > 0.5 ? -Math.sin(t * 2 * Math.PI) * (hunting ? 0.24 : 0.12) : 0;
      const dx = limb.thigh.position.x;
      limb.z = stride;
      limb.y = floor(e.x + cos * dx + sin * stride, e.z - sin * dx + cos * stride) - base + lift + 0.055;
      hip = Math.min(hip, limb.y + Math.sqrt(0.964 ** 2 - stride ** 2));
    }
    trunk.position.y = Math.max(0.78, hip);
    for (const { side, thigh, shin, boot, arm, elbow, y, z } of limbs) {
      thigh.position.y = trunk.position.y;
      const height = thigh.position.y - y;
      const d = T.MathUtils.clamp(Math.hypot(height, z), 0.05, 0.969);
      const cosA = (d * d + 0.48 ** 2 - 0.49 ** 2) / (2 * d * 0.48);
      thigh.rotation.x = -Math.atan2(z, height) - Math.acos(cosA);
      shin.rotation.x = Math.acos((d * d - 0.48 ** 2 - 0.49 ** 2) / (2 * 0.48 * 0.49));
      boot.rotation.x = -thigh.rotation.x - shin.rotation.x;
      arm.rotation.z = 0.15 * side;
      arm.rotation.x = e.hold ? -1.96 : z * 0.85 + side * 0.14 - trunk.rotation.x;
      elbow.rotation.x = hunting ? -0.78 : -0.23;
    }
  };
}
