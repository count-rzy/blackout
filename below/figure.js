import * as T from '../vendor/three.module.min.js';
import { floor } from './movement.js';

// The head turns towards sound, while the feet follow the navigation path.
// The figure has no eyes or independent tracking of the camera.
export function figure(scene) {
  const root = new T.Group(), trunk = new T.Group(), head = new T.Group();
  scene.add(root);
  root.add(trunk);
  trunk.position.y = 1.02;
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
  shape(head, 0, 0.14, 0.04, 0.139, 0.214, 0.154);
  shape(trunk, 0, 0.72, 0.04, 0.088, 0.21, 0.09);
  shape(trunk, 0, 0.47, 0, 0.265, 0.35, 0.176, -0.09);
  shape(trunk, 0, 0.15, 0, 0.15, 0.29, 0.125);
  shape(trunk, 0, 0, 0, 0.185, 0.142, 0.133);
  const limbs = [-1, 1].map(side => {
    const thigh = joint(root, side * 0.106, 1.02, 0);
    shape(thigh, 0, -0.23, 0, 0.092, 0.3, 0.102);
    const shin = joint(thigh, 0, -0.48, 0);
    shape(shin, 0, -0.23, 0, 0.059, 0.27, 0.07);
    shape(shin, 0, -0.49, 0.065, 0.066, 0.055, 0.145);
    const arm = joint(trunk, side * 0.238, 0.61, 0);
    shape(arm, 0, -0.22, 0, 0.074, 0.32, 0.081);
    const elbow = joint(arm, 0, -0.49, 0);
    shape(elbow, 0, -0.24, 0, 0.052, 0.28, 0.057);
    shape(elbow, 0, -0.52, 0, 0.065, 0.11, 0.047);
    for (let i = 0; i < 4; i++)
      shape(elbow, (i - 1.5) * 0.029, -0.68, 0.018, 0.013, 0.15 - i * 0.014, 0.014, (i - 1.5) * 0.07);
    return { side, thigh, shin, arm, elbow };
  });
  return (e, time) => {
    root.visible = e.stage !== 'dead';
    if (!root.visible) return;
    const hunting = e.stage === 'hunt', searching = e.stage === 'search';
    const moving = e.route.length && !e.hold;
    const phase = e.stride * (hunting ? 2.94 : 4.23);
    const swing = moving ? Math.sin(phase) : 0;
    root.position.set(e.x, floor(e.x, e.z) - (hunting ? 0.086 : 0.032) * Math.abs(swing), e.z);
    root.rotation.y = e.angle;
    trunk.rotation.x = e.hold ? 0.66 : hunting ? 0.45 : 0.135;
    trunk.rotation.z = swing * 0.065;
    head.rotation.z = searching ? 0.62 : 0.22 + 0.072 * Math.sin(time * 1.24);
    const bearing = e.last ? Math.atan2(e.last.x - e.x, e.last.z - e.z) - e.angle : 0;
    head.rotation.y = searching ? Math.sin(time * 2.2) * 0.98 :
      e.stage === 'patrol' ? 0 : T.MathUtils.clamp(Math.atan2(Math.sin(bearing), Math.cos(bearing)), -1, 1);
    for (const { side, thigh, shin, arm, elbow } of limbs) {
      const stride = side * swing;
      thigh.rotation.x = stride * (hunting ? 0.62 : 0.34) - 0.12;
      shin.rotation.x = 0.21 + (moving ? Math.max(0, side * Math.cos(phase)) * (hunting ? 0.81 : 0.42) : 0);
      arm.rotation.z = 0.15 * side;
      arm.rotation.x = e.hold ? -1.96 : stride * -0.32 + side * 0.14 - trunk.rotation.x;
      elbow.rotation.x = hunting ? -0.78 : -0.23;
    }
  };
}
