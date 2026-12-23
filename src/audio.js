let ctx,
  master,
  noise,
  bed,
  wind,
  hum,
  lastFoot = -1,
  enabled = true;

export function soundOn(value) {
  enabled = value;
  if (master) master.gain.setTargetAtTime(enabled ? 0.46 : 0, ctx.currentTime, 0.025);
}

export function startAudio() {
  if (!window.AudioContext) return;
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.value = enabled ? 0.46 : 0;
  noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  bed = ctx.createGain();
  bed.connect(master);
  // Beating drones and a low-passed loop of wind.
  play(48, 0.085);
  play(48.32, 0.063);
  play(72, 0.026);
  wind = play(0, 0.38, 0, 0, 340);
  hum = play(100, 0);
  return ctx.resume();
}

// Optional location layers share pause, mute and the archive fade.
export function ambienceBus() {
  return bed;
}

export function ambience(time, indoors, powered, count, silent) {
  if (!wind) return;
  bed.gain.setTargetAtTime(silent ? 0.012 : 1, ctx.currentTime, silent ? 0.08 : 0.45);
  wind.gain.setTargetAtTime(indoors ? 0.045 : 0.34 + 0.11 * Math.sin(time * 0.37), ctx.currentTime, 0.4);
  hum.gain.setTargetAtTime(indoors && powered ? 0.088 : 0.007 * count, ctx.currentTime, 0.25);
}

export function audioSuspended() {
  return enabled && (ctx?.state === 'suspended' || ctx?.state === 'interrupted');
}

export function quiet() {
  ctx?.suspend();
}

function play(hz, volume, duration = 0, delay = 0, filter = 0, pan = 0, attack = 0.014) {
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const src = hz ? ctx.createOscillator() : ctx.createBufferSource();
  if (hz) src.frequency.value = hz;
  else {
    src.buffer = noise;
    src.loop = true;
  }
  const gain = ctx.createGain();
  if (duration) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  } else gain.gain.value = volume;
  if (filter) {
    const low = ctx.createBiquadFilter();
    low.frequency.value = filter;
    src.connect(low).connect(gain);
  } else src.connect(gain);
  if (pan && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo).connect(master);
  } else gain.connect(duration ? master : bed);
  if (hz) src.start(start);
  else src.start(start, Math.random() * 4);
  if (duration) src.stop(start + duration);
  return gain;
}

export function step(surface, run, landing = false) {
  if (!ctx || (!landing && ctx.currentTime - lastFoot < 0.2)) return;
  lastFoot = ctx.currentTime;
  const n = Math.random();
  const weight = (landing ? 1.32 : run ? 1.08 : 1) * (0.88 + n * 0.18);
  const hard = { metal: 179, concrete: 108, wood: 86 }[surface];
  // Rounded sole compression, then grit displaced by the toe. No pitched
  // transient on the trails, even when running or landing.
  play(0, 0.32 * weight, landing ? 0.48 : 0.33, 0, 390 + n * 200, 0, 0.038);
  if (hard) {
    play(hard * (0.94 + n * 0.1), 0.064 * weight, 0.23, 0, 0, 0, 0.025);
    play(0, 0.17, 0.22, 0.032, surface === 'metal' ? 2050 : 1050);
  } else {
    const grit = surface === 'gravel' ? 2100 : surface === 'stone' ? 2900 : 1150;
    play(0, 0.17 * weight, 0.29, 0.026, grit * (0.55 + n * 0.4), 0, 0.045);
    for (let i = 0; i < (surface === 'soil' ? 2 : 4); i++)
      play(0, 0.058 * weight, 0.08 + Math.random() * 0.1,
        0.034 * i + Math.random() * 0.04, grit * (0.72 + Math.random() * 0.45));
  }
}

export function locate(pan, strength) {
  play(1046, 0.038 * strength, 0.34, 0, 0, pan);
  play(1568, 0.022 * strength, 0.47, 0.13, 0, pan);
}

// A small formant synthesizer. Reuse the caller's pitch contour for the reply.
// Bandpass-filtered harmonics suggest syllables through a failing radio.
export function voice(pitch, echo, delay = 0) {
  if (!ctx) return;
  const syllables = [[0, 1, 330, 2100], [0.21, 1.16, 550, 1780], [0.52, 1.04, 610, 1550],
    [0.75, 0.94, 390, 1320], [1.12, 0.9, 730, 1160], [1.32, 0.83, 310, 850], [1.6, 1.1, 560, 1650]];
  for (const [t, bend, a, b] of syllables) {
    const at = ctx.currentTime + delay + t;
    const src = ctx.createOscillator();
    src.type = 'sawtooth';
    src.frequency.setValueAtTime(pitch * bend, at);
    src.frequency.linearRampToValueAtTime(pitch * (bend - 0.1), at + 0.23);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(0.24, at + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 0.29);
    for (const hz of [a, b]) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = hz;
      filter.Q.value = 5;
      src.connect(filter).connect(env);
    }
    env.connect(master);
    if (echo) {
      const repeat = ctx.createDelay();
      repeat.delayTime.value = 0.152;
      const pan = ctx.createStereoPanner();
      pan.pan.value = -0.68;
      env.connect(repeat).connect(pan).connect(master);
    }
    src.start(at);
    src.stop(at + 0.31);
  }
  play(0, 0.18, 2.7, delay, 1600);
}

export function cue(event, value) {
  if (typeof event === 'number') {
    play(0, 0.33, 0.12, 0, 1800);
    play(523, 0.13, 0.38);
    play(784, 0.064, 0.51, 0.09);
  }
  switch (event) {
    case 'flash':
      play(0, 0.46, 0.3, 0, 4400);
      play(910, 0.07, 0.21);
      play(228, 0.12, 0.52, 0.03);
      play(0, 0.18, 0.21, 0.39, 900);
      break;
    case 'front':
      for (const t of [0, 0.22]) {
        // Keep a quiet harmonic of each thump on small speakers.
        const low = 118 - t * 132;
        play(0, 0.4, 0.53, t, 950, value);
        play(low, 0.17, 0.72, t, 0, value);
        play(low * 3, 0.075, 0.42, t, 0, value);
      }
      break;
    case 'rush':
      play(0, 0.51, 1.35, 0, 2340, 0, 0.24);
      break;
    case 'rear':
      for (const t of [0, 0.32, 0.64]) {
        const side = value * (1 - t * 0.8);
        play(1240 - t * 510, 0.074, 0.66, t, 0, side);
        play(1261 - t * 490, 0.047, 0.53, t, 0, side);
        play(0, 0.3, 0.57, t, 3200, side);
      }
      break;
    case 'retreat':
      for (const t of [0, 0.08, 0.23, 0.35]) play(0, 0.32, 0.44, t, 2400 - t * 4920);
      break;
    case 'click':
      play(0, 0.22, 0.13, 0, 2100);
      play(143, 0.1, 0.16);
      break;
    case 'paper':
      play(0, 0.16, 0.52, 0, 3400);
      break;
    case 'tune':
      play(0, 0.23 - value * 0.016, 0.3, 0, 3100);
      play(210 + value * 19, 0.015 + value * 0.006, 0.42);
      break;
    case 'valve':
      play(190, 0.08, 0.37);
      play(0, 0.43, 0.91, 0.09, 1280);
      break;
    case 'grind':
      for (const t of [0, 0.13, 0.31, 0.56]) {
        play(67 - t * 21, 0.31, 0.63, t);
        play(0, 0.55, 0.4, t, 620, 0.65);
      }
      break;
    case 'fault':
      play(0, 0.54, 0.55, 0, 4600);
      voice(84, true, 0.35);
      break;
    case 'release':
      play(0, 0.52, 0.47, 0, 740);
      play(112, 0.23, 0.39, 0.12);
      voice(138, true, 0.38);
      break;
    case 'watch':
      play(0, 0.36, 2.5, 0.18, 770, value);
      play(120, 0.16, 1.8, 0.31, 0, value);
      break;
    case 'pass':
      for (let i = 0; i < 5; i++) {
        play(0, 0.39, 0.51, i * 0.72, 850, i * 0.4 - 0.86);
        play(63, 0.31, 0.44, i * 0.72);
      }
      voice(107, true, 1.91);
      break;
    case 'caught':
      play(0, 0.52, 1.2, 0, 1390);
      play(40, 0.39, 2.1);
      break;
    case 'clear':
      play(0, 0.3, 0.46, 0, 1230);
      break;
    case 'door':
      play(61, 0.27, 2.25);
      play(0, 0.49, 0.38, 2.36, 980);
      break;
    case 1:
      for (const d of [0.74, 1.08, 1.23, 1.8]) {
        play(0, 0.32, 0.65, d, 2700);
        play(852 + d * 7, 0.055, 0.46, d + 0.06);
        play(0, 0.21, 0.48, d + 0.09, 940);
      }
      break;
    case 2:
      for (let i = 0; i < 4; i++) {
        const t = 1.4 + i * 0.71,
          p = 0.87 - i * 0.44;
        play(0, 0.31, 0.41, t, 720, p);
        play(76, 0.16, 0.32, t, 0, p);
      }
      break;
    case 3:
      play(38, 0.39, 4, 0.52);
      play(43, 0.36, 4, 0.52);
      play(0, 0.44, 2.8, 0.53, 1100);
      play(0, 0.45, 0.34, 2.06, 2600);
      break;
    case 'power':
      for (const d of [0, 0.32, 0.64, 1.34, 1.7, 2.06]) {
        play(0, 0.49, 0.22, d, 1360);
        play(125, 0.19, 0.24, d);
      }
      play(0, 0.73, 1.3, 1.28, 450);
      play(55, 0.4, 5, 1.31);
      play(110, 0.2, 4, 1.34);
      play(220, 0.08, 2, 1.7);
      break;
    case 'relay':
      play(0, 0.21, 0.97, 0, 1600, -0.6);
      play(394, 0.048, 0.72, 0.24, 0, 0.41);
      play(391, 0.033, 0.93, 0.31, 0, 0.41);
      break;
    case 'send':
      voice(107, false, 1.5);
      voice(107, true, 8.35);
      play(0, 0.31, 4.1, 0, 2900);
      play(49, 0.28, 6, 0.42);
      for (const t of [1.1, 5.85]) {
        const reply = t > 5;
        for (const delay of [0, 0.26, 0.52, 1.08, 1.72]) {
          play(
            reply ? 491 : 736,
            reply ? 0.14 : 0.18,
            delay < 1 ? 0.3 : 0.94,
            t + delay,
            0,
            reply ? -0.56 : 0.15,
          );
        }
      }
      play(0, 0.32, 0.85, 4.51, 2600);
      play(0, 0.27, 3.4, 5.61, 1550);
      play(0, 0.48, 0.54, 8.17, 3000);
      break;
  }
}

export function resetAudio() {
  ctx?.close();
  ctx = master = noise = bed = wind = hum = undefined;
  lastFoot = -1;
}

// Web Audio can report a running context, not speaker volume or audibility.
export function audioReady() {
  return enabled && ctx?.state === 'running' && ctx.sinkId?.type !== 'none';
}

export async function checkAudio() {
  let timeout;
  try {
    await Promise.race([startAudio(), new Promise(resolve => {
      timeout = setTimeout(resolve, 2200);
    })]);
    if (!audioReady()) return false;
    play(440, 0.09, 0.75);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
