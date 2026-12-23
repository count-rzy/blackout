// Browser-only driver injected by Playwright. The route is calculated from the
// same obstacle definitions, but inputs go through the game's real handlers.
export async function traverse(page, hard) {
  const result = await page.evaluate(async (hard) => {
    const { path } = await import('/below/navigation.js');
    const { stations } = await import('/below/route.js');
    const log = [];
    const press = (code, down = true, key = '') =>
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key }));
    function tap(code, key) {
      press(code, true, key);
      press(code, false, key);
    }
    function aim(yaw, pitch) {
      const p = qa.player();
      document.dispatchEvent(
        new MouseEvent('mousemove', {
          movementX: Math.round((p.yaw - yaw) / 0.0022),
          movementY: Math.round((p.pitch - pitch) / 0.0022),
          buttons: 1,
        }),
      );
    }
    const order = hard ? [4, 5, 1, 7, 6, 3, 8] : [4, 5, 1, 2, 7, 6, 3, 8];
    let frames = 0;
    const step = (count = 1) => {
      frames += count;
      qa.sim(count);
    };
    tap('Space');
    step(2);
    let retries = 0;
    routeLoop: for (let index = 0; index < order.length; index++) {
      const i = order[index];
      const [x, y, z] = stations[i],
        dest = { x, z: z + 1.35 };
      const route = path(qa.player(), dest, qa.doors());
      if (!route.length)
        throw Error('No path ' + JSON.stringify({ i, log, state: qa.state, p: qa.player() }));
      // Approach the pump quietly, and leave the last known location
      // without leading the Listener straight to the gate.
      const sneak = !hard && (i === 5 || i === 1);
      if (sneak) tap('KeyC');
      else press('ShiftLeft');
      press('KeyW');
      for (const next of route) {
        for (let j = 0; j < 36; j++) {
          const p = qa.player(),
            dx = next.x - p.x,
            dz = next.z - p.z;
          if (Math.hypot(dx, dz) < 0.128) break;
          aim(Math.atan2(-dx, -dz), -0.07);
          step();
          if (qa.mode === 'dying' && hard && qa.state.access && retries++ === 0) {
            step(30);
            log.push(['capture', qa.mode]);
            document.querySelector('#start').click();
            step(1);
            index = order.indexOf(3) - 1;
            continue routeLoop;
          }
          if (qa.mode !== 'play') return { log, mode: qa.mode, at: i, frames, p: qa.player() };
          if (j === 35) throw Error('Stuck ' + JSON.stringify({ p, next, i }));
        }
      }
      press('KeyW', false);
      press('ShiftLeft', false);
      if (sneak) tap('KeyC');
      aim(0, -0.16);
      step();
      tap('KeyE');
      const choices =
        { 4: [2, 0, 1], 5: [1, 1, 1, 1, 2], 6: [9, 4, 0, 6], 3: [1, 1, 1, 1, 1, 2], 1: [hard ? 2 : 1] }[i] ||
        [];
      let selection = 0;
      for (const index of choices) {
        if (qa.panel() !== i) throw Error('Panel ' + i + ' unavailable ' + JSON.stringify(qa.player()));
        while (selection !== index) {
          tap(selection < index ? 'KeyD' : 'KeyA');
          selection += selection < index ? 1 : -1;
        }
        tap('KeyE');
      }
      if (i === 2) step(30);
      if (qa.mode === 'archive') {
        tap('Space');
        step(2);
      }
      log.push([i, qa.mode, qa.player().threat]);
      if (qa.panel() !== -1) throw Error('Incomplete ' + i);
      if (qa.mode === 'end') break;
    }
    return { log, mode: qa.mode, at: qa.player(), frames };
  }, hard);
  console.log(JSON.stringify(result));
  if (result.mode !== 'end') throw Error('Route not completed');
}
