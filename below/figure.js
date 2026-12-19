import * as T from '../vendor/three.module.min.js';
import { floor } from './movement.js';
export function figure(scene) {
  const group = new T.Group(),
    ink = new T.MeshStandardMaterial({ color: 0x07080c, roughness: 0.96 });
  scene.add(group);
  const skin = new T.SphereGeometry(1, 10, 8);
  function limb(x, y, z, w, h, d, tilt = 0) {
    const m = new T.Mesh(skin, ink);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.z = tilt;
    group.add(m);
    return m;
  }
  const head = limb(-0.07, 1.94, 0.1, 0.135, 0.205, 0.142, 0.21);
  limb(0, 1.52, 0, 0.285, 0.376, 0.155, -0.16);
  limb(0.04, 1.07, 0, 0.161, 0.29, 0.113);
  const legs = [];
  for (const s of [-1, 1]) {
    legs.push(limb(s * 0.108, 0.51, 0, 0.084, 0.54, 0.079, s * 0.064));
    limb(s * 0.305, s < 0 ? 1.13 : 1.23, 0.03, 0.064, s < 0 ? 0.72 : 0.49, 0.062, 0.05 * s);
    for (let i = 0; i < 4; i++)
      limb(s * 0.32 + i * 0.023 - 0.042, s < 0 ? 0.36 : 0.71, 0.049, 0.014, 0.129 - i * 0.014, 0.014);
  }
  return (e, time) => {
    group.visible = e.stage !== 'dormant' && e.stage !== 'dead';
    if (!group.visible) return;
    group.position.set(e.x, floor(e.x, e.z), e.z);
    group.rotation.y = e.angle;
    head.rotation.z = 0.2 + 0.07 * Math.sin(time * 1.2);
    const angle = e.route.length ? Math.sin(time * (e.stage === 'chase' ? 13 : 6)) * 0.41 : 0;
    legs[0].rotation.x = angle;
    legs[1].rotation.x = -angle;
  };
}
