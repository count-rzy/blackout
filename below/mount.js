// Chest mount. Keep the simulation heading independent of lens motion.
const limit = (v) => Math.max(-1, Math.min(1, v));
export function mount() {
  let previousYaw, previousPitch, phase, stride, sway, tilt, kick, lag, nod;
  function reset() {
    previousYaw = previousPitch = undefined;
    phase = stride = sway = tilt = kick = lag = nod = 0;
  }
  reset();
  function follow(camera, x, z, walker, yaw, pitch, dx, dz, landed, time, dt, reduced) {
    const y = walker.y + 1.62 - (walker.drop || 0);
    if (!dt || reduced) {
      reset();
      camera.position.set(x, y, z);
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      return;
    }
    const approach = (rate) => 1 - Math.exp(-rate * dt);
    const distance = walker.grounded ? Math.hypot(dx, dz) : 0;
    const speed = distance / dt;
    const lateral = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / dt;
    const forward = -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) / dt;
    phase += Math.PI * distance / (speed > 3 ? 1.32 : 0.87);
    stride += (limit(speed / 4.5) - stride) * approach(12);
    sway += (limit(lateral / 4.5) - sway) * approach(9);
    tilt += (limit(forward / 4.5) - tilt) * approach(8);
    // A short bounded lag on fast pans, with no smoothing of the input itself.
    lag += (limit((yaw - (previousYaw ?? yaw)) / dt / 4) - lag) * approach(17);
    nod += (limit((pitch - (previousPitch ?? pitch)) / dt / 3) - nod) * approach(18);
    previousYaw = yaw;
    previousPitch = pitch;
    kick = landed ? 1 : kick * Math.exp(-12 * dt);
    const side = 0.031 * stride * Math.sin(phase) - 0.023 * sway;
    const breath = Math.sin(time * 1.64) + 0.27 * Math.sin(time * 3.03);
    const rise = 0.004 * breath - 0.032 * stride * Math.cos(2 * phase) - 0.064 * kick;
    camera.position.set(x + side * Math.cos(yaw), y + rise, z - side * Math.sin(yaw));
    camera.rotation.set(
      pitch - 0.018 * nod - 0.011 * tilt - 0.022 * kick + 0.002 * breath
        + 0.006 * stride * Math.sin(2 * phase) - 0.002 * walker.vy,
      yaw - 0.024 * lag + 0.005 * stride * Math.sin(phase),
      0.024 * lag - 0.019 * sway + 0.013 * stride * Math.cos(phase),
      'YXZ',
    );
  }
  return { follow, reset };
}
