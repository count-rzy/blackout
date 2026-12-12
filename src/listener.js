import { t } from './locale.js';

// One timed sweep, always starting at the same panel. No AI or damage state.
export function encounter() {
  let phase = 'idle', remaining = 0, still = 0;
  function start() {
    phase = 'seek';
    remaining = 16;
    still = 0;
  }
  function tick(dt, { x, z }, quiet) {
    const hidden = x >= 4.35 && x < 8 && z >= 2 && z < 5;
    if (phase === 'seek') {
      remaining -= dt;
      still = hidden && quiet ? still + dt : 0;
      if (still >= 0.55) {
        phase = 'pass';
        remaining = 4.6;
      } else if (remaining < -0.55) phase = 'caught';
    } else if (phase === 'pass') {
      remaining -= dt;
      if (!hidden || !quiet) phase = 'caught';
      else if (remaining <= 0) phase = 'clear';
    }
    if (phase === 'seek') {
      if (hidden) return t('stop');
      return t('seek') + Math.max(0, Math.ceil(remaining)) +
        t('desk');
    }
    if (phase === 'pass') return t('pass');
    if (phase === 'caught') return t('caught');
    return '';
  }
  return {
    start, tick,
    get phase() { return phase; },
    get active() { return phase === 'seek' || phase === 'pass' || phase === 'caught'; },
    get remaining() { return remaining; },
  };
}
