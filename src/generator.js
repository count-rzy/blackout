// One random draw per run. The rest is a deterministic sequence from that seed.
export function freshSeed() {
  return globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ??
    Math.floor(Math.random() * 2 ** 32);
}

function clock(minutes) {
  const hh = Math.floor(minutes / 60) % 24, mm = minutes % 60;
  return [hh, mm].map(n => String(n).padStart(2, '0')).join(':');
}

export function generate(seed) {
  let value = seed >>> 0;
  function pick(n) {
    value = (value + 0x9e3779b9) >>> 0;
    let x = value;
    x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return Math.floor(((x ^ (x >>> 15)) >>> 0) / 2 ** 32 * n);
  }

  const first = 21 * 60 + pick(7 * 60);
  const times = [0, 7, 9, 14, 21].map(offset => clock(first + offset));
  // Alternate pressure phases. Include both a single and a double stroke.
  const length = 5 + pick(2);
  const strokes = length === 5 && pick(2) ? [2, 2, 1] :
    length === 5 ? [2, 1, 1, 1] : [2, 2, 1, 1];
  for (let i = strokes.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [strokes[i], strokes[j]] = [strokes[j], strokes[i]];
  }
  const start = pick(2);
  const valves = strokes.flatMap((n, i) => Array(n).fill((start + i) % 2 ? 'feed' : 'bleed'));
  const mask = 1 + pick(6);
  const routing = [1, 2, 4].map(bit => Boolean(mask & bit));
  return { times, code: times[0].replace(':', ''), valves, routing };
}

export function nextConfig(previous, seed = freshSeed()) {
  let config = generate(seed);
  // Avoid repeating any individual answer on consecutive plays where possible.
  for (let i = 1; previous && i <= 12; i++) {
    if (config.code !== previous.code && String(config.valves) !== String(previous.valves) &&
        String(config.routing) !== String(previous.routing)) break;
    config = generate(seed + i);
  }
  return config;
}
