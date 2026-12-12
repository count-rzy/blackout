// Loaded only by Playwright. Drive the game's document handlers and advance
// the real frame loop in 50 ms increments. Never write player or puzzle state.
export function drive(snapshot, step) {
  const key = (code, down) => document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  const tap = code => { key(code, true); key(code, false); };
  const tick = (n = 1) => { for (let i = 0; i < n; i++) step(); };
  function look(x, z, y = 1.62) {
    const p = snapshot();
    const yaw = Math.atan2(p.x - x, p.z - z);
    const pitch = Math.atan2(y - p.y, Math.hypot(p.x - x, p.z - z));
    document.dispatchEvent(new MouseEvent('mousemove', {
      buttons: 1, movementX: Math.round((p.yaw - yaw) / 0.0022),
      movementY: Math.round((p.pitch - pitch) / 0.0022),
    }));
    tick();
  }
  function flash(down = true) {
    document.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { button: 2 }));
  }
  function respond() {
    const { attack } = snapshot();
    if (!attack) return;
    tick(13);
    look(attack.point.x, attack.point.z, 1.54);
    if (attack.kind === 'front') {
      flash();
      flash(false);
    }
    tick(25);
    if (snapshot().attack || snapshot().mode !== 'play') throw Error('Encounter ' + attack.id);
  }
  function walk(nodes, stopOn = '') {
    for (const [x,z] of nodes) {
      for (let n = 0; ; n++) {
        const p = snapshot();
        if (p.attack) {
          if (stopOn === p.attack.kind) return;
          respond();
          continue;
        }
        if (n > 320 || p.mode !== 'play') throw Error('Blocked at ' + JSON.stringify({ x,z,p }));
        if (Math.hypot(p.x - x, p.z - z) < 0.16) break;
        look(x,z);
        if (snapshot().attack) continue;
        key('ShiftLeft', true);
        key('KeyW', true);
        tick();
        key('KeyW', false);
        key('ShiftLeft', false);
      }
    }
  }
  function use(id, x, z, y) {
    look(x,z,y);
    const p = snapshot();
    if (p.target !== id) throw Error('Expected ' + id + ' at ' + JSON.stringify(p));
    tap('KeyE');
    tick();
  }
  function input(str) {
    for (const char of str) {
      tap('Key' + char);
      tick();
    }
  }
  return { tick, input, look, flash, walk, respond, use, snapshot };
}
