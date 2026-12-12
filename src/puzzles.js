// State is independent of rendering. Locked controls never undo a solved room.
export function puzzles() {
  const solved = [false, false, false];
  const digits = [0, 0, 0, 0];
  const switches = [false, false, false];
  const sequence = ['bleed', 'feed', 'feed', 'bleed'];
  let read = false, cursor = 0, pressure = 0;
  return {
    solved, digits, switches,
    get cursor() { return cursor; },
    get pressure() { return pressure; },
    get read() { return read; },
    readLog() { read = true; },
    dial(dx, dy) {
      cursor = (cursor + dx + 4) % 4;
      digits[cursor] = (digits[cursor] + dy + 10) % 10;
    },
    unlock() {
      return solved[0] ||= read && digits.join('') === '0210';
    },
    valve(name) {
      if (solved[1]) return true;
      pressure = sequence[pressure] === name ? pressure + 1 : 0;
      solved[1] = pressure === sequence.length;
      return pressure > 0;
    },
    toggle(i) {
      if (!solved[2]) switches[i] = !switches[i];
    },
    test() {
      const [mast, monitor, earth] = switches;
      return solved[2] = mast && !monitor && earth;
    },
  };
}

// Tenths of a MHz. The second harmonic only resolves after the first is decoded.
export function receiver() {
  const channels = [868, 881, 876];
  let dial = 872, channel = 0;
  return {
    get mhz() { return (dial / 10).toFixed(1); },
    get channel() { return channel; },
    get strength() { return Math.max(0, 12 - Math.abs(channels[channel] - dial)); },
    tune(step) { dial = Math.max(864, Math.min(885, dial + step)); },
    lock() {
      if (this.strength !== 12) return false;
      if (channel < 2) channel++;
      return true;
    },
  };
}
