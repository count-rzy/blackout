import { clear } from './route.js';
export function fresh(level = 'easy') {
  return {
    level,
    mill: false,
    pump: false,
    power: 'off',
    gate: false,
    drain: false,
    record: false,
    access: false,
    escape: false,
    done: false,
    pressure: 14,
    frequency: 871,
    code: '',
    circuit: '',
    read: false,
    trace: false,
  };
}
export function act(s, id, v) {
  const error = () => {
    if (s.level === 'hardcore') {
      s.pressure = 14;
      s.circuit = '';
      s.code = '';
      s.frequency = 871;
    }
    return 'fault';
  };
  switch (id) {
    case 0:
      s.read = true;
      return 'note';
    case 4:
      if (s.mill) return 'isolated';
      if (v === 'reset') {
        s.circuit = '';
        return 'reset';
      }
      if (!'312'.startsWith(s.circuit + v)) return error();
      s.circuit += v;
      if (s.circuit !== '312') return 'click';
      s.mill = true;
      return 'mill';
    case 5:
      if (s.pump) return 'stable';
      if (v === '+' || v === '-') {
        s.pressure = Math.min(32, Math.max(10, s.pressure + (v === '+' ? 2 : -2)));
        return 'click';
      }
      if (s.pressure < 20 || s.pressure > 24) return error();
      s.pump = true;
      return 'pump';
    case 1:
      if (v === 'off') {
        s.power = v;
        return 'reset';
      }
      if (!s.mill || !s.pump) return 'blocked';
      if (!['lift', 'drain'].includes(v) || (s.power !== 'off' && s.power !== v)) return error();
      s.power = v;
      if (v === 'drain') {
        s.drain = true;
        return 'drain';
      }
      return 'power';
    case 2:
      if (s.gate) return 'open';
      if (s.power !== 'lift') return 'feed';
      s.gate = true;
      return 'door';
    case 7:
      if (!s.gate && !s.drain) return 'blocked';
      s.record = true;
      return 'record';
    case 6:
      if (s.access) return 'open';
      if (!s.record) return 'log';
      if (v === 'reset') {
        s.code = '';
        return 'reset';
      }
      if (!/^[0-9]$/.test(v)) return 'blocked';
      s.code += v;
      if (s.code.length < 4) return 'click';
      if (s.code !== '0517') {
        s.code = '';
        return error();
      }
      s.access = true;
      return 'security';
    case 3:
      if (!s.access) return 'locked';
      if (s.escape) return 'escape';
      if (v === '+' || v === '-') {
        s.frequency = Math.max(860, Math.min(890, s.frequency + (v === '+' ? 1 : -1)));
        return 'click';
      }
      if (s.frequency !== 876) return error();
      s.escape = true;
      s.drain = true;
      return 'signal';
    case 8:
      if (!s.escape) return 'silent';
      s.done = true;
      return 'end';
    case 11:
      s.trace = true;
      return 'trace';
    case 9:
    case 10:
    case 12:
      return 'decoy';
    default:
      return 'blocked';
  }
}
export function goal(s) {
  if (s.escape) return 'exit';
  if (s.access) return 'archive';
  if (s.record) return 'security';
  if (s.gate || s.drain) return 'record';
  if (s.power === 'lift') return 'lift';
  if (s.mill && s.pump) return 'feed';
  if (s.mill) return 'pump';
  if (s.pump) return 'mill';
  return 'both';
}
export function checkpoint(s, event) {
  if (event === 'security') return 'G';
  if (s.level === 'hardcore') return null;
  return { mill: 'C', pump: 'D', door: 'E', drain: 'F', record: 'R', signal: 'H' }[event] || null;
}
export const safe = {
  A: [0, 43],
  C: [-23, 21],
  D: [23, 21],
  E: [0, 4],
  F: [0, 4],
  R: [18, -32],
  G: [-19, -19],
  H: [0, -15],
};
export function valid(slot, level) {
  const s = slot?.data,
    point = safe[slot?.point];
  const allowed = {
    A: true,
    C: s?.mill,
    D: s?.pump,
    E: s?.gate,
    F: s?.drain,
    R: s?.record,
    G: s?.access,
    H: s?.escape,
  };
  return !!(
    Object.hasOwn(safe, slot?.point) &&
    allowed[slot.point] &&
    (level === 'easy' || slot.point === 'A' || slot.point === 'G') &&
    slot.version === 1 &&
    Number.isSafeInteger(slot.serial) &&
    s?.level === level &&
    Object.entries(fresh(level)).every(([k, v]) => typeof s[k] === typeof v) &&
    ['off', 'lift', 'drain'].includes(s.power) &&
    /^\d{0,4}$/.test(s.code) &&
    '312'.startsWith(s.circuit) &&
    Number.isInteger(s.frequency) &&
    Number.isInteger(s.pressure) &&
    s.frequency >= 860 &&
    s.frequency <= 890 &&
    s.pressure >= 10 &&
    s.pressure <= 32 &&
    (!s.access || s.record) &&
    (!s.record || s.gate || s.drain) &&
    (!s.escape || s.access) &&
    (!(s.gate || s.drain || s.power !== 'off') || (s.mill && s.pump)) &&
    !s.done &&
    clear(...point, s)
  );
}
export function saves(storage) {
  const key = (level, n) => 'relay.below.v2.' + level + '.' + n;
  const read = (level) => {
    const slots = [];
    for (const n of [0, 1])
      try {
        const slot = JSON.parse(storage.getItem(key(level, n)));
        if (valid(slot, level)) slots.push(slot);
      } catch {}
    return slots.sort((a, b) => b.serial - a.serial)[0];
  };
  function write(data, point) {
    const serial = (read(data.level)?.serial || 0) + 1;
    const slot = { version: 1, data: { ...data }, point, serial };
    try {
      storage.setItem(key(data.level, serial % 2), JSON.stringify(slot));
      return read(data.level)?.serial === serial;
    } catch {
      return false;
    }
  }
  return { read, write };
}
