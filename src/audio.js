let ctx,
  master,
  noise,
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
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.value = enabled ? 0.46 : 0;
  noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // Beating drones and a low-passed loop of wind.
  play(48, 0.085);
  play(48.32, 0.063);
  play(72, 0.026);
  wind = play(0, 0.38, 0, 0, 340);
  hum = play(100, 0);
}

export function ambience(time, indoors, powered, count) {
  if (!wind) return;
  wind.gain.setTargetAtTime(indoors ? 0.045 : 0.34 + 0.11 * Math.sin(time * 0.37), ctx.currentTime, 0.4);
  hum.gain.setTargetAtTime(indoors && powered ? 0.088 : 0.007 * count, ctx.currentTime, 0.25);
}

export function quiet() {
  ctx?.suspend();
}

function play(hz, volume, duration = 0, delay = 0, filter = 0, pan = 0) {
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
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  } else gain.gain.value = volume;
  if (filter) {
    const low = ctx.createBiquadFilter();
    low.frequency.value = filter;
    src.connect(low).connect(gain);
  } else src.connect(gain);
  if (pan) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo).connect(master);
  } else gain.connect(master);
  if (hz) src.start(start);
  else src.start(start, Math.random() * 4);
  if (duration) src.stop(start + duration);
  return gain;
}

export function step(inside, run) {
  if (!ctx || ctx.currentTime - lastFoot < 0.13) return;
  lastFoot = ctx.currentTime;
  const n = Math.random(),
    weight = run ? 1.25 : 1;
  play(69 + n * 12, 0.16 * weight, 0.22);
  if (inside) {
    play(148 + n * 15, 0.068, 0.22);
    play(0, 0.16, 0.23, 0.074, 760);
  } else {
    play(0, 0.28 * weight, 0.32, 0, 860 + n * 270);
    play(0, 0.12 * weight, 0.24, 0.059 + n * 0.04, 2300);
  }
}

export function locate(pan, strength) {
  play(1046, 0.038 * strength, 0.34, 0, 0, pan);
  play(1568, 0.022 * strength, 0.47, 0.13, 0, pan);
}

export function cue(event) {
  if (typeof event === 'number') {
    play(0, 0.33, 0.12, 0, 1800);
    play(523, 0.13, 0.38);
    play(784, 0.064, 0.51, 0.09);
  }
  switch (event) {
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
