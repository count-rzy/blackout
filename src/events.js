import { t, story } from './locale.js';
import * as T from '../vendor/three.module.min.js';
import { cue, locate, ambience } from './audio.js';
import { random, texture } from './art.js';

const smooth = T.MathUtils.smoothstep;

// The same rig carries distant sightings, attacks and the final echo.
export function events(camera, figure, fuses, scene, flashlight, tower, building, walker, backlight, aura) {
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
  let watched = false, doorway = false, retreat = Infinity, origin;
  const { shade, head, limbs } = figure.userData;
  let sighting = -Infinity,
    nextPing = 0,
    nextRadio = 0,
    nextMix = 0;
  let fogRange = 86;
  function staticBurst(strength, time) {
    interference.style.opacity = strength;
    if (strength) interference.style.backgroundPositionY = Math.floor(time * 29) * 71 + 'px';
  }
  function update({ time, dt, mode, count, eventTime, powerTime, sendTime, hunt, trip, solved, attack, burstLight, reading }) {
    const age = time - eventTime,
      power = time - powerTime,
      tx = time - sendTime;
    const playing = mode === 'play',
      sending = mode === 'sending',
      online = power > 1.32;
    const position = camera.position;
    const inside = Math.abs(position.x) < 8 && position.z < 5 && position.z > -6;
    camera.getWorldDirection(direction);
    const passing = hunt.phase === 'pass';
    const reply = sending && tx > 7.75;
    const quiet = playing && !hunt.active && !online && !reading && !attack;
    if (quiet && !origin) {
      let spot;
      if (!doorway && count === 0 && position.z > 14 && position.z < 26 && Math.abs(position.x) < 7 &&
          walker.aim(figure.position.set(-0.27, 1.5, 5.2), 23) > 0.92) {
        doorway = true;
        spot = figure.position.clone();
        cue('door');
      } else if (!watched && count >= 2 && age > 5) {
        spot = trail.find(p => position.distanceTo(p) > 9 && walker.aim(p, 20) > 0.94);
        if (spot) {
          watched = true;
          offset.subVectors(spot, position).normalize();
          cue('watch', offset.z * direction.x - offset.x * direction.z);
        }
      }
      if (spot) {
        origin = spot;
        sighting = time;
        retreat = Infinity;
      }
    }
    if (attack || hunt.active) origin = null;
    const elapsed = time - sighting;
    if (origin && (elapsed > 6 || position.distanceTo(origin) < 7.8 ||
        (elapsed > 1.3 && offset.subVectors(origin, position).normalize().dot(direction) < 0.4)))
      retreat = Math.min(retreat, time);
    const leaving = smooth(time - retreat, 0, 1.35);
    if (leaving === 1) origin = null;

    figure.visible = !!(playing && (origin || attack)) || reply;
    aura.visible = false;
    backlight.intensity = 0;
    if (figure.visible) {
      const age = attack ? attack.age : reply ? tx - 7.75 : elapsed;
      const recoil = attack?.phase === 'recoil' ? smooth(age, 0, 0.89) : 0;
      const windup = attack?.kind === 'rear' ? 0.2 : attack?.wait < 1 ? 0.16 : 0.44;
      const rush = attack?.phase === 'rush' ? smooth(age - attack.wait, 0, windup) : 0;
      const gait = attack ? Math.min(1, attack.speed * 0.44) : 0;
      const step = attack ? attack.stride * 3.55 : 0;
      const tilt = attack ? (attack.index % 3 - 1) * 0.57 : -0.53;
      const lean = smooth(age, 0.44, 1.42);
      const source = attack?.point || (reply ? { x: 0, z: 5.54 } : origin);
      figure.position.set(source.x, 0, source.z);
      figure.rotation.order = 'YXZ';
      figure.rotation.y = Math.atan2(position.x - source.x, position.z - source.z);
      if (!attack && !reply) figure.translateZ(-leaving * 1.5);
      figure.rotation.x = rush * 0.24 - recoil * 0.47;
      figure.rotation.z = tilt * 0.14 * lean;
      figure.position.y = (attack ? source.y - 1.52 : 0) + gait * 0.045 * Math.sin(step * 2) + recoil * 0.18;
      head.rotation.set(-rush * 0.45, lean * 0.42, tilt * lean + recoil * 0.89);
      head.position.x = 0.05 - lean * tilt * 0.18;
      for (const { arm, leg, side } of limbs) {
        const swing = side * gait * Math.sin(step);
        leg.rotation.x = swing * 0.78;
        leg.position.z = -swing * 0.34;
        arm.rotation.x = -rush * 1.3 - swing * 0.39 + recoil * 0.84;
        arm.position.z = rush * 0.54 - recoil * 0.41;
        arm.rotation.z = side * (0.096 + recoil * 0.92 + rush * 0.24);
      }
      shade.opacity = attack ? (attack.phase === 'recoil' ? 1 - recoil : 0.24 + 0.76 * smooth(age, 0, 0.48))
        : reply ? 1 : smooth(age, 0, 0.84) * (1 - leaving);
      shade.emissive.setHex(0x030407);
      if (attack) {
        offset.subVectors(figure.position, position).normalize();
        backlight.position.copy(figure.position).addScaledVector(offset, 1.36);
        backlight.position.y = 1.9;
        backlight.intensity = 21 * shade.opacity;
        // A patch of cold mist behind the silhouette keeps it legible against pines.
        aura.visible = true;
        aura.position.copy(backlight.position);
        aura.position.y = 1.36;
        aura.material.opacity = shade.opacity * (0.47 + 0.06 * Math.sin(time * 11));
        shade.emissive.setHex(burstLight && attack.phase === 'recoil' ? 0xded6c4 : 0x121820);
      }
    }
    const dark = trip || passing || (count === 3 && age > 0.5 && age < 2.06) ||
      (power > 0.67 && power < 1.3);
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.7);
    flashlight.intensity = playing ? 380 * smooth(burstLight, 0, 0.36) : 0;
    if (playing || sending) {
      if (time > nextMix) {
        ambience(time, inside, online, count, attack || origin || hunt.active || tx > 4.5);
        nextMix = time + 0.22;
      }
      if (!attack && inside && count > 0 && !online && age > 7 && time > nextRadio) {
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
      if (playing && !attack && range < 6 && time > nextPing && age > 3) {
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
    building.ceiling.intensity = dark ? 0 : online ? 23 : 4;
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
    staticBurst(attack?.phase === 'recoil' ? 0.13 * (1 - attack.age) : trip ? 0.25 : sending && burst ? 0.59 : playing && hiss ? 0.17 * (1 + Math.sin(time * 19)) : 0.0, time);
  }
  update.reset = nextWalker => {
    walker = nextWalker;
    watched = doorway = false;
    origin = null;
    sighting = -Infinity;
    retreat = Infinity;
    nextPing = nextRadio = nextMix = 0;
    fogRange = 86;
  };
  update.watching = () => !!origin;
  return update;
}

// Pull out from the console to watch the signal travel up the tower, then wait for an echo.
export function transmission(camera, elapsed, config) {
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
    elapsed < 1.5 ? t('sending') :
    elapsed < 4.5 ? story('you', config) :
    elapsed < 5.85 ? '' : elapsed < 7.75 ? story('incoming', config) :
    elapsed < 10.8 ? t('reply') :
    t('recorded');
  return { fade, caption };
}
