let ctx,
  master,
  noise,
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
  play(0, 0.39, 0, 0, 340);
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
  src.start(start);
  if (duration) src.stop(start + duration);
}

export function step(delay = 0, pan = 0) {
  play(0, 0.35, 0.31, delay, 640, pan);
  play(81, 0.11, 0.18, delay);
}

export function cue(event) {
  play(0, 0.54, 0.14, 0, 1800);
  switch (event) {
    case 'door':
      play(61, 0.27, 2.25);
      play(0, 0.49, 0.38, 2, 980);
      break;
    case 1:
      play(0, 0.62, 1.36, 0.13, 3400);
      play(864, 0.086, 0.82, 0.2);
      play(857, 0.12, 0.81, 0.25);
      break;
    case 2:
      for (let i = 0; i < 5; i++) step(0.65 + i * 0.59, 0.86 - i * 0.41);
      break;
    case 3:
      play(38, 0.63, 4);
      play(43, 0.45, 4);
      play(0, 0.44, 2.8, 0.29, 1100);
      break;
    case 'power':
      play(0, 0.85, 0.6, 0.24, 450);
      play(110, 0.32, 3, 0.34);
      play(220, 0.1, 2, 0.68);
      break;
    case 'send':
      play(0, 0.38, 4, 0, 2900);
      for (const delay of [0, 0.22, 0.44, 1.3, 2.2]) play(736, 0.25, delay < 1 ? 0.25 : 1, delay);
      break;
  }
}
