import { signText } from './locale.js';
import * as T from '../vendor/three.module.min.js';
import { texture, surface } from './art.js';

// Batch fixed scenery into spatial cells so dense forest sections can be culled.
export function scenery(scene) {
  const cube = new T.BoxGeometry(),
    rock = new T.IcosahedronGeometry(0.5, 0);
  const pole = new T.CylinderGeometry(0.5, 0.5, 1, 7);
  const materials = {};
  for (const type of ['plain', 'siding', 'metal', 'grit']) {
    materials[type] = new T.MeshLambertMaterial({
      map: type === 'plain' ? null : surface(type),
      flatShading: true,
    });
  }
  const obj = new T.Object3D(),
    cells = [],
    batches = new Map(),
    up = new T.Vector3(0, 1, 0);
  const panels = new T.MeshBasicMaterial();
  function place(geo, x, y, z, w, h, d, color, type = 'plain', rotation = 0) {
    const key = [geo.id, type, Math.round(x / 28), Math.round(z / 28)].join('/');
    if (!batches.has(key)) batches.set(key, { geo, mat: materials[type] || panels, items: [] });
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    if (typeof rotation === 'number') obj.rotation.set(0, rotation, 0);
    else obj.quaternion.copy(rotation);
    obj.updateMatrix();
    batches.get(key).items.push([obj.matrix.clone(), new T.Color(color)]);
  }
  function box(...args) {
    place(cube, ...args);
  }
  function cylinder(...args) {
    place(pole, ...args);
  }
  function stone(...args) {
    place(rock, ...args);
  }
  function beam(a, b, width, color) {
    const v = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    box(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      width,
      v.length(),
      width,
      color,
      'plain',
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    );
  }
  const walls = [];
  function solid(x, y, z, w, h, d, color, type) {
    box(x, y, z, w, h, d, color, type);
    walls.push({ x, z, w, d, top: y + h / 2, bottom: Math.max(0, y - h / 2), surface: type === 'metal' ? 'metal' : 'wood' });
  }
  function mesh(geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  function bright(x, y, z, w, h, d, color) {
    const block = mesh(cube, new T.MeshBasicMaterial({ color }), x, y, z);
    block.scale.set(w, h, d);
    return block;
  }
  function indicator(x, y, z, w, h, d, color) {
    box(x, y, z, w, h, d, color, 'unlit');
  }
  const labels = new Map();
  function sign(text, x, y, z, width, height, angle = 0, bg = '#19282d', fg = '#ffefd1') {
    function paint(c) {
      c.fillStyle = bg;
      c.fillRect(0, 0, 512, 128);
      c.lineWidth = 4;
      c.strokeStyle = fg;
      c.strokeRect(6, 6, 500, 116);
      c.fillStyle = fg;
      c.font = 'bold 86px monospace';
      c.textAlign = 'center';
      c.fillText(signText(text), 256, 94, 462);
    }
    const map = texture(512, 128, paint);
    labels.set(map, { text, paint });
    const label = mesh(
      new T.PlaneGeometry(width, height),
      new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x737373 }),
      x,
      y,
      z,
    );
    label.rotation.y = angle;
    return label;
  }
  const halo = texture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [r, a] of [
      [0, 1],
      [0.09, 0.64],
      [0.26, 0.25],
      [0.6, 0.06],
      [1, 0],
    ])
      g.addColorStop(r, 'rgba(255,255,255,' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  function glow(x, y, z, size, color) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        transparent: true,
        color,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
      }),
    );
    s.position.set(x, y, z);
    s.scale.set(size, size, 1);
    scene.add(s);
    return s;
  }
  // Keep a constant shader light count. Distant lights still have emissive bulbs and halos.
  const lamps = [];
  const slots = Array.from({ length: 3 }, () => {
    const light = new T.PointLight(0xffffff, 0, 1, 1.6);
    scene.add(light);
    return light;
  });
  function lamp(x, y, z, color, intensity, range) {
    const light = new T.PointLight(color, intensity, range, 1.6);
    light.position.set(x, y, z);
    lamps.push(light);
    return light;
  }
  function update(camera) {
    const p = camera.position;
    for (const light of lamps) {
      const d = light.position.distanceTo(p);
      light.weight = light.intensity / (2 + d * d);
    }
    lamps.sort((a, b) => b.weight - a.weight);
    slots.forEach((slot, i) => {
      const light = lamps[i];
      slot.position.copy(light.position);
      slot.color.copy(light.color);
      slot.intensity = light.intensity;
      slot.distance = light.distance;
    });
    for (const group of cells) {
      const { center, radius } = group.boundingSphere;
      group.visible = center.distanceToSquared(p) < (scene.fog.far + radius) ** 2;
    }
  }
  function finish() {
    for (const { geo, mat, items } of batches.values()) {
      const group = new T.InstancedMesh(geo, mat, items.length);
      items.forEach(([matrix, color], i) => {
        group.setMatrixAt(i, matrix);
        group.setColorAt(i, color);
      });
      group.computeBoundingSphere();
      group.castShadow = group.receiveShadow = mat !== panels;
      group.matrixAutoUpdate = false;
      cells.push(group);
      scene.add(group);
    }
    batches.clear();
  }
  return {
    scene,
    box,
    cylinder,
    stone,
    beam,
    solid,
    walls,
    mesh,
    bright,
    indicator,
    sign,
    glow,
    lamp,
    finish,
    labels,
    repaint() {
      for (const [map, label] of labels) {
        label.paint(map.image.getContext('2d'));
        map.needsUpdate = true;
      }
    },
    place,
    update,
  };
}
