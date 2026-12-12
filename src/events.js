import * as T from '../vendor/three.module.min.js';
import { cue, locate, ambience } from './audio.js';
import { random, texture } from './art.js';

const smooth = T.MathUtils.smoothstep;

// One short sequence plays on the way in. Wait until the doorway is actually in view.
export function events(camera, figure, fuses, scene, flashlight, tower, building, walker) {
  const direction = new T.Vector3(),
    offset = new T.Vector3();
  const interference = document.querySelector('#noise');
  const rand = random(346);
  const grain = texture(240, 128, (c) => {
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 240; x++) {
        c.fillStyle = rand() > 0.49 ? '#c6dbeb' : '#07080b';
        c.fillRect(x, y, 1, 1);
      }
  });
  interference.style.backgroundImage = 'url(' + grain.image.toDataURL() + ')';
  grain.dispose();
  const trail = [[-54, 12], [-35, 21], [-18, 10], [24, 7], [39, 20], [36, 40], [0, -3.4]]
    .map(([x, z]) => new T.Vector3(x, 1.5, z));
  let watched = false;
  let sighting = -Infinity,
    nextPing = 0,
    nextRadio = 0,
    nextMix = 0;
  let fogRange = 86;
  function staticBurst(strength, time) {
    interference.style.opacity = strength;
    if (strength) interference.style.backgroundPositionY = Math.floor(time * 29) * 71 + 'px';
  }
  function update({ time, dt, mode, count, eventTime, powerTime, sendTime, hunt, trip, solved }) {
    const age = time - eventTime,
      power = time - powerTime,
      tx = time - sendTime;
    const playing = mode === 'play',
      sending = mode === 'sending',
      online = power > 1.32;
    const position = camera.position;
    const inside = Math.abs(position.x) < 8 && position.z < 5 && position.z > -6;
    camera.getWorldDirection(direction);
    let distance = position.distanceTo(figure.position);
    if (playing && !watched && count >= 2 && !hunt.active && !online && age > 5 && time - sighting > 12) {
      const spot = trail.find((p) => position.distanceTo(p) > 7 && walker.aim(p, 16) > 0.94);
      if (spot) {
        watched = true;
        sighting = time;
        figure.position.set(spot.x, 0, spot.z);
        distance = position.distanceTo(figure.position);
        offset.subVectors(spot, position).normalize();
        cue('watch', T.MathUtils.clamp(offset.z * direction.x - offset.x * direction.z, -1, 1));
      }
    }
    if (
      playing &&
      sighting === -Infinity &&
      distance < 20 &&
      position.z > 12 &&
      Math.abs(position.x) < 7 &&
      offset.subVectors(figure.position, position).normalize().dot(direction) > 0.93
    ) {
      sighting = time;
      cue('door');
    }
    const elapsed = time - sighting;
    const passing = hunt.phase === 'pass';
    const caught = hunt.phase === 'caught';
    const reply = sending && tx > 7.75;
    figure.visible = playing && elapsed < 2.36 && distance > (watched ? 4 : 6);
    if (passing) {
      const t = 4.6 - hunt.remaining;
      figure.visible = t < 4.2;
      figure.position.set(1.85 + 2.18 * smooth(t, 0, 2.8), 0.07, 2.94);
    } else if (reply) {
      figure.visible = true;
      figure.position.set(0, 0, 5.54);
    }
    figure.rotation.y = Math.atan2(position.x - figure.position.x, position.z - figure.position.z);
    const lean = smooth(passing ? 4.6 - hunt.remaining - 1 : reply ? tx - 7.75 : elapsed, 1, 2.3);
    figure.userData.head.rotation.z = -lean * 0.53;
    figure.userData.head.position.x = 0.05 + lean * 0.088;
    figure.rotation.z = lean * 0.049;
    const dark = trip || caught || passing ||
      (elapsed >= 2.36 && elapsed < 2.74) ||
      (count === 3 && age > 0.5 && age < 2.06) ||
      (power > 0.67 && power < 1.3);
    const dip =
      (count === 1 && ((age > 0.74 && age < 1) || (age > 1.78 && age < 2.04))) ||
      (count === 2 && age > 2.8 && age < 3.35);
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.7);
    flashlight.intensity = playing && !dark ? (dip ? 5 : 41) : 0;
    flashlight.target.position.x = 0.04 + Math.sin(time * 1.5) * 0.026;
    flashlight.target.position.y = -0.23 + Math.sin(time * 2.2) * 0.031;
    if (playing || sending) {
      if (time > nextMix) {
        ambience(time, inside, online, count, elapsed < 2.36 || hunt.active || tx > 4.5);
        nextMix = time + 0.22;
      }
      if (inside && count > 0 && !online && age > 7 && time > nextRadio) {
        cue('relay');
        nextRadio = time + 37;
      }
    }
    for (const [index, fuse] of fuses.entries()) {
      if (!solved[index]) {
        fuse.pool.intensity = 0;
        fuse.halo.visible = false;
        fuse.parts.forEach((part) => part.visible = false);
        continue;
      }
      if (fuse.taken) {
        fuse.pool.intensity = 0;
        continue;
      }
      fuse.halo.visible = true;
      fuse.parts.forEach((part) => part.visible = true);
      const range = position.distanceTo(fuse.point);
      const beat = (1 + Math.cos(time * 2.1)) * 0.5;
      fuse.halo.material.opacity = 0.39 + 0.51 * beat;
      fuse.pool.intensity = 0.45 + 1.18 * beat;
      if (playing && range < 6 && time > nextPing && age > 3) {
        offset.subVectors(fuse.point, position).normalize();
        const pan = offset.z * direction.x - offset.x * direction.z;
        locate(pan, 1 - range * 0.11);
        nextPing = time + 2.99;
      }
    }
    const target = online ? 75 : [86, 76, 64, 52][count];
    fogRange = T.MathUtils.damp(fogRange, target, 0.38, dt);
    scene.fog.far = fogRange;
    const loss = sending && tx > 4.5;
    const echo = loss && tx > 5.85 ? Math.exp(-((tx - 5.85) % 0.56) * 6) : 0;
    const porch = reply ? 22 : dark || loss ? 0 : online ? 18 : count >= 2 ? 3 : 14;
    building.porch.intensity = porch;
    building.tube.visible = porch > 0;
    building.porchGlow.material.opacity = porch / 17;
    building.windowGlow.material.opacity = dark ? 0.05 : 0.53 + 0.22 * pulse;
    building.emergency.intensity = dark ? 0 : online ? 9 : count ? 7 + 5 * pulse : 5;
    building.emergency.color.setHex(online ? 0xbdefff : 0xff2518);
    building.ceiling.intensity = online && !dark ? 23 : 0;
    building.strips.forEach((m, i) => (m.visible = !dark && power > 1.32 + i * 0.36));
    building.sockets.forEach(({ halo, bar }, i) => {
      const active = power > i * 0.32;
      bar.material.color.setHex(active ? 0xc7f6ff : i < count ? 0xf59839 : 0x6d2116);
      halo.material.color.copy(bar.material.color);
      halo.material.opacity = active ? 0.8 : 0.25;
    });

    tower.beacons.forEach((s, i) => {
      tower.bulbs[i].visible = !loss || (i === 4 && echo > 0.1);
      s.material.opacity = loss ? (i === 4 ? echo * 2 : 0) : i === 4 ? 0.5 + pulse : 0.34 + 0.57 * pulse;
    });
    tower.scope.visible = online && !loss;
    tower.scope.material.map.offset.x = time * (sending ? 1.45 : 0.26);
    tower.light.color.setHex(online ? 0xbceeff : 0xff3021);
    tower.led.material.color.copy(tower.light.color);
    tower.button.material.color.copy(tower.light.color);
    tower.light.intensity = loss ? 0 : sending ? 31 + 11 * Math.sin(time * 7) : online ? 21 : 7;
    tower.relays.forEach((ring, i) => {
      const rise = tx - 0.9 - i * 0.48;
      ring.visible = online && !loss;
      ring.material.opacity = sending
        ? smooth(rise, 0, 0.28) * 1.8
        : smooth(power, 1.6 + i * 0.15, 2 + i * 0.15) * 0.44;
    });
    const hiss = (count === 1 && age > 0.74 && age < 2.02) || (count === 3 && age > 0.51 && age < 0.93);
    const burst = (tx > 4.48 && tx < 4.84) || (tx > 7.56 && tx < 7.93);
    staticBurst(caught ? 0.44 : trip ? 0.25 : sending && burst ? 0.59 : playing && hiss ? 0.17 * (1 + Math.sin(time * 19)) : 0.0, time);
  }
  return update;
}

// Pull out from the console to watch the signal travel up the tower, then wait for an echo.
export function transmission(camera, elapsed) {
  const progress = smooth(elapsed, 0.84, 5.5);
  if (elapsed > 0.84) {
    camera.position.set(14.5 - progress * 2.6, 2.9 + progress * 6.2, 7.6 - progress * 5.2);
    camera.lookAt(10, 10.7 + progress * 9, -18);
    camera.fov = 73 - progress * 14;
  }
  if (elapsed > 7.75) {
    // The return signal is coming from the doorway where the first sighting occurred.
    const approach = smooth(elapsed, 7.75, 12.6);
    camera.position.set(1.75 - approach * 0.9, 1.62, 13 - approach * 4.4);
    camera.lookAt(0, 1.68, 5.54);
    camera.fov = 58 - 17 * approach;
  }
  const fade = elapsed < 1.4 ? 1 - smooth(Math.abs(elapsed - 0.84), 0, 0.56) : smooth(elapsed, 11.75, 12.72);
  const caption =
    elapsed < 1.5 ? 'TRANSMITTING   /   87.6 MHz' :
    elapsed < 4.5 ? '02:31   /   YOU   “Relay Seven, are you there?”' :
    elapsed < 5.85 ? '' : elapsed < 7.75 ? 'INCOMING   /   02:24' :
    elapsed < 10.8 ? 'YOUR VOICE   /   “Relay Seven, are you there?”' :
    'RELAY 07   /   NEW OPERATOR RECORDED';
  return { fade, caption };
}
