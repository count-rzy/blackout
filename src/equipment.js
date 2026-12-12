import * as T from '../vendor/three.module.min.js';
import { red } from './site.js';

const steel = 0x394752, black = 0x12191e, blue = 0x8ceaff;

export function equipment(g, fuses) {
  const { box, sign, mesh, bright, lamp, glow } = g;
  const controls = [];
  function control(id, label, x, y, z) {
    controls.push({ id, label, point: new T.Vector3(x, y, z) });
  }
  // The three cases share a shutter. The cartridge itself stays in the original spot.
  const shutters = fuses.map(({ point: { x, y, z } }, i) => {
    const w = i === 0 ? 1.56 : 1.08;
    box(x, y + 0.16, z - 0.22, w, 0.93, 0.08, black);
    for (const s of [-1, 1])
      box(x + s * (w / 2 - 0.05), y + 0.16, z, 0.1, 0.93, 0.46, steel);
    box(x, y + 0.59, z, w, 0.1, 0.5, steel);
    const shutter = mesh(new T.BoxGeometry(w - 0.18, 0.81, 0.066),
      new T.MeshLambertMaterial({ color: 0x51616d }), x, y + 0.12, z + 0.2);
    const plate = sign(i ? 'FUSE   /   LOCKED' : 'LOCK   /   HH MM', x, y + 0.12, z + 0.24,
      w - 0.26, 0.21, 0, '#61271d');
    const led = bright(x, y + 0.59, z + 0.26, 0.42, 0.046, 0.034, red);
    control('case' + i, i ? 'Inspect fuse lock' : 'Set archive lock', x, y + 0.12, z + 0.26);
    return { shutter, plate, led };
  });

  // Open log with a ribbon, left on the first shelf facing the archive entrance.
  box(-4.96, 1.4, 0.51, 1.22, 0.85, 0.12, 0x73372c);
  for (const x of [-5.23, -4.69]) {
    box(x, 1.4, 0.59, 0.52, 0.74, 0.05, 0xd2c6a6);
    for (let i = 0; i < 9; i++)
      box(x, 1.61 - 0.056 * i, 0.62, 0.38 - (i % 3) * 0.042, 0.014, 0.01, steel);
  }
  box(-4.91, 1.24, 0.64, 0.04, 0.68, 0.024, red);
  sign('SHIFT LOG', -4.96, 1.99, 0.51, 1.32, 0.25);
  control('log', 'Read operator log', -4.96, 1.45, 0.66);

  function notice(id, text, x, z) {
    sign(text, x, 1.2, z, 1.94, 0.4, 0, '#cbb57f', '#171e22');
    control(id, 'Read ' + text, x, 1.2, z + 0.05);
  }
  notice('pressure', 'PRESSURE CHART', -46.92, -22.92);
  notice('routing', 'WIRING ORDER', 59, 28.18);
  // Reserve the protruding valves, breaker handles and log in the collision grid.
  g.walls.push(
    { x: -44, z: -28.58, w: 4.4, d: 0.84, top: 2.8 },
    { x: 59.57, z: 19.11, w: 3.78, d: 0.5, top: 2.67 },
    { x: -4.96, z: 0.51, w: 1.22, d: 0.23, top: 1.83 },
  );
  const wheels = [];
  const gauges = [];
  box(-44, 1.56, -28.75, 4.4, 2.48, 0.26, steel, 'metal');
  sign('PRESSURE', -44, 2.54, -28.56, 2.5, 0.35);
  for (let i = 0; i < 6; i++)
    gauges.push(bright(-44.9 + 0.36 * i, 2.12, -28.57, 0.26, 0.12, 0.08, red));
  for (const [x, id, color] of [[-45, 'bleed', 0x328cd1], [-43, 'feed', 0xc13826]]) {
    box(x, 1.28, -28.46, 0.18, 2.06, 0.18, black);
    const mat = new T.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.17 });
    const wheel = mesh(new T.TorusGeometry(0.37, 0.061, 6, 12), mat, x, 1.42, -28.24);
    for (let i = 0; i < 3; i++) {
      const spoke = new T.Mesh(new T.BoxGeometry(0.76, 0.057, 0.075), mat);
      spoke.rotation.z = i * Math.PI / 3;
      wheel.add(spoke);
    }
    wheel.add(new T.Mesh(new T.BoxGeometry(0.17, 0.17, 0.24), mat));
    wheels.push(wheel);
    sign(id.toUpperCase(), x, 0.78, -28.32, 1.12, 0.27);
    control(id, 'Turn ' + id + ' valve', x, 1.42, -28.11);
  }

  const breakers = [];
  box(59.57, 1.58, 19, 3.78, 2.17, 0.26, steel, 'metal');
  sign('ROUTING   /   07', 59.57, 2.4, 19.15, 2.54, 0.34);
  for (const [i, name] of ['Mast', 'Monitor', 'Earth'].entries()) {
    const x = 58.31 + i * 0.87;
    box(x, 1.5, 19.19, 0.5, 0.76, 0.16, black);
    sign(name.toUpperCase(), x, 1.99, 19.17, 0.8, 0.21);
    const handle = bright(x, 1.31, 19.34, 0.4, 0.16, 0.19, 0xffc985);
    const led = bright(x, 0.98, 19.17, 0.2, 0.09, 0.06, red);
    breakers.push({ handle, led });
    control('switch' + i, name, x, 1.5, 19.38);
  }
  sign('TEST', 60.87, 1.99, 19.17, 0.72, 0.21);
  const test = bright(60.87, 1.5, 19.24, 0.38, 0.36, 0.18, red);
  control('test', 'Test circuit', 60.87, 1.5, 19.38);
  const fault = lamp(59, 2.6, 20, red, 0, 6);

  // Acoustic dead zone behind the receiver bench, visible from the panel.
  sign('DEAD ZONE', 5.96, 3.17, 4.81, 2.81, 0.56, Math.PI, '#173c41', '#aef6fa');
  sign('KEEP STILL', 5.96, 2.67, 4.81, 2.4, 0.34, Math.PI);
  for (let i = 0; i < 11; i++)
    box(4.58 + 0.3 * i, 0.084, 2.1, 0.17, 0.02, 0.42, 0xa9dede, 'unlit', 0.45);
  box(4.37, 0.084, 3.43, 0.09, 0.02, 2.8, 0xa9dede, 'unlit');
  const strip = bright(6, 3.67, 4.7, 2.8, 0.09, 0.09, blue);
  const zone = lamp(6, 2.4, 4, blue, 0, 5);
  const halo = glow(6, 3.67, 4.54, 3, blue);
  const direction = sign('DEAD ZONE  →', 7.12, 0.94, -1.58, 1.84, 0.29, -Math.PI / 2);
  function update(state, danger, trip, dt) {
    shutters.forEach(({ shutter, plate, led }, i) => {
      shutter.visible = plate.visible = !state.solved[i];
      led.material.color.setHex(state.solved[i] ? blue : red);
    });
    gauges.forEach((m, i) => {
      m.visible = i < state.config.valves.length;
      m.material.color.setHex(i < state.pressure ? blue : 0x521719);
    });
    wheels.forEach((m) => m.rotation.z = T.MathUtils.damp(m.rotation.z, m.userData.turn || 0, 9, dt));
    breakers.forEach(({ handle, led }, i) => {
      handle.position.y = state.switches[i] ? 1.7 : 1.3;
      led.material.color.setHex(trip ? red : state.switches[i] ? blue : 0x682016);
    });
    fault.intensity = trip ? 14 : 0;
    test.material.color.setHex(state.solved[2] ? blue : red);
    direction.visible = strip.visible = halo.visible = danger;
    zone.intensity = danger ? 20 : 0;
  }
  return { controls, wheels, gauges, update };
}
