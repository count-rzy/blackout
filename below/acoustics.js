import { ambienceBus } from '../src/audio.js';

// Persistent, world-anchored sources. No new nodes on respawn or quality changes.
export function soundscape() {
  let sources;
  return (x, z, yaw, state, time) => {
    const bus = ambienceBus();
    if (!bus) return;
    const ctx = bus.context;
    if (!sources) {
      const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      function source(a, b, hz, band, radius) {
        const src = hz ? ctx.createOscillator() : ctx.createBufferSource();
        if (hz) src.frequency.value = hz;
        else {
          src.buffer = noise;
          src.loop = true;
          src.playbackRate.value = 0.8 + band / 4000;
        }
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = band;
        filter.Q.value = hz ? 1 : 2.4;
        const volume = ctx.createGain();
        volume.gain.value = 0;
        const stereo = ctx.createStereoPanner?.();
        src.connect(filter).connect(volume);
        if (stereo) volume.connect(stereo).connect(bus);
        else volume.connect(bus);
        src.start();
        return (px, pz, angle, level) => {
          const dx = a - px, dz = b - pz, distance = Math.hypot(dx, dz);
          const transmission = b < 0 ? Math.min(1, Math.max(0, (2 - pz) / 5))
            : Math.min(1, Math.max(0, (pz + 3) / 5));
          const pan = (dx * Math.cos(angle) - dz * Math.sin(angle)) / Math.max(2, distance);
          stereo?.pan.setTargetAtTime(pan * 0.82, ctx.currentTime, 0.07);
          volume.gain.setTargetAtTime(level * transmission / (1 + (distance / radius) ** 2),
            ctx.currentTime, 0.22);
        };
      }
      sources = [
        source(-10, 8, 83, 83, 10), source(-10, 8, 0, 630, 8),
        source(22, 10, 0, 280, 8), source(21, -12, 0, 1340, 7),
        source(-19, -21, 149.8, 150, 5), source(0, -16, 0, 480, 6),
      ];
    }
    const belt = state.mill ? 0 : 0.84 + 0.16 * Math.sin(time * 5.7);
    const levels = [0.047 * belt, 0.32 * belt, state.pump ? 0.16 : 0.39,
      state.drain ? 0.18 : 0.07, state.access ? 0.012 : 0.027, 0.19 + 0.04 * Math.sin(time * 2.3)];
    sources.forEach((apply, i) => apply(x, z, yaw, levels[i]));
  };
}
