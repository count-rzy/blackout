import assert from 'node:assert/strict';
import { session } from './session.mjs';
import { drive } from './driver.js';
import { tracks } from '../src/forest.js';
import { CatmullRomCurve3, Vector3 } from '../vendor/three.module.min.js';

const full = process.argv.includes('full');
const trail = index => new CatmullRomCurve3(tracks[index].map(([x,z]) => new Vector3(x,0,z)))
  .getSpacedPoints(30).map(p => [p.x,p.z]);
const approach = [[-4,51],[-8,40],[-6,28],[0,14],[0,11]];
const doorway = [[0,7],[0,2.85]];
const archive = [[-4.96,2],[-7.28,1.65],[-7.28,-4.18],[-6.74,-4.18]];
const pump = trail(1).slice(0,-1).concat([[-44,-19.8],[-44,-22],[-46.92,-21.8]]);
const yard = trail(2).slice(0,-1).concat([[59,29.6]]);
const reverse = route => [...route].reverse();
const instrument = source => source
  .replace('requestAnimationFrame(frame);','')
  .replace('renderer.render(scene, camera);\n  }\n  frame(previous);', `
    if (draw) renderer.render(scene,camera);
  }
  let draw = true;
  frame(previous);
  draw = false;
  const snapshot = () => ({
    x:camera.position.x, y:camera.position.y, z:camera.position.z,
    yaw:camera.rotation.y, pitch:camera.rotation.x,
    mode, count, powered, cause, charges:attacks.charges, done:attacks.completed,
    attack:attacks.active, phase:hunt.phase, solved:state.solved, panel:panel.active,
    target:!target ? null : target.id || (target === building ? 'power' : target === tower ? 'tower' : 'fuse'),
  });
  window.qa = (${drive.toString()})(snapshot, () => frame(previous + 50));
  qa.ready = () => screen.ready;
  qa.draw = () => renderer.render(scene,camera);
  qa.labels = () => [...world.labels.values()].map(l => l.text).concat(kit.controls.map(c=>c.label));`)
  .replaceAll('director(cue)', 'director(cue, () => 0.5)');

await session(async page => {
  const click = id => page.evaluate(id => document.getElementById(id).click(), id);
  const read = () => page.evaluate(() => qa.snapshot());
  const ready = () => page.waitForFunction(() => qa.ready(), null, { timeout: 4000 });
  async function start() {
    await click('start');
    await ready();
    assert.equal((await read()).mode,'play');
  }
  const run = (...commands) => page.evaluate(commands => {
    for (const [what,...args] of commands) qa[what](...args);
  }, commands);
  async function shot(name) {
    await run(['draw']);
    await page.screenshot({ path: '.qa/' + name + '.jpg', quality: 86 });
  }
  const lang = value => page.evaluate(v => {
    const menu = document.querySelector('#language');
    menu.value = v;
    menu.dispatchEvent(new Event('change'));
  }, value);
  const reset = async () => {
    await start();
    const p = await read();
    assert.deepEqual([p.count,p.powered,p.charges,p.done,p.solved,p.phase], [0,false,5,[],[false,false,false],'idle']);
  };

  assert.equal(await page.locator('html').getAttribute('lang'),'ru');
  await shot('menu');
  for (const label of await page.evaluate(() => qa.labels())) {
    const { signText } = await import('../src/locale.js');
    assert.doesNotMatch(signText(label), /[A-Za-z]{2}/, label);
  }
  await lang('en');
  await page.reload();
  assert.equal(await page.locator('#start').textContent(),'Start Game');
  await click('fullscreen');
  await page.waitForFunction(() => document.fullscreenElement || document.querySelector('#notice').textContent);
  const native = await page.evaluate(() => !!document.fullscreenElement);
  console.log('Native fullscreen:', native);
  if (native) {
    await page.keyboard.press('Alt+Enter');
    await page.waitForFunction(() => !document.fullscreenElement);
  }
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = () => Promise.reject(Error('denied'));
    window.denyLock = true;
  });
  await click('auto');
  await click('assist');
  await start();
  assert.equal(await page.locator('#message').textContent(), 'Hold left mouse and drag to look.');
  await run(['walk',approach,'front'],['tick',12]);
  assert.equal((await read()).attack.kind,'front');
  await shot('attack');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const paused = await read();
  assert.equal(paused.mode,'paused');
  await run(['tick',150]);
  assert.deepEqual(await read(),paused);
  await click('auto');
  await click('fullscreen');
  assert.match(await page.locator('#notice').textContent(),/unavailable/);
  await click('sound');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  await click('sound');
  await page.evaluate(() => window.denyLock = false);
  await start();
  assert.equal(await page.evaluate(() => !!document.pointerLockElement),true);
  await run(['tick',110]);
  assert.equal((await read()).cause,'front');
  assert.equal(await page.evaluate(() => !!document.pointerLockElement),false);
  await reset();
  await run(['walk',approach,'front'],['tick',14],['flash'],['flash'],['tick',3]);
  assert.equal((await read()).charges, 4);
  await shot('burst');
  await run(['flash',false],['tick',22],['walk',[...approach.slice(1),...pump],'rear'],['tick',110]);
  assert.equal((await read()).cause,'rear');
  console.log('PASS menu, English, pause, lock simulation, death and restart');
  if (!full) return;
  await lang('ru');
  await reset();
  await run(['walk',[...approach,...doorway,archive[0]]],['use','log',-4.96,0.66,1.45]);
  await shot('journal');
  await page.keyboard.press('Escape');
  await lang('en');
  await start();
  assert.match(await page.locator('#reader p').textContent(),/My voice/);
  await page.keyboard.press('Escape');
  await lang('ru');
  await start();
  assert.match(await page.locator('#reader p').textContent(),/голос/);
  await run(['input','E'],['walk',archive],['use','case0',-5.14,-4.65,1.44],
    ['input','DWWDWE'],['use','fuse',-5.14,-4.91,1.32]);
  assert.equal((await read()).count,1);
  await run(['walk',[...reverse(archive),...reverse(doorway),...pump]],['use','pressure',-46.92,-22.87,1.2],
    ['input','E'],['walk',[[-44,-22],[-44,-26.91]]]);
  for (const x of [-45,-43,-43,-45]) await run(['use',x===-45?'bleed':'feed',x,-28.11,1.42]);
  await run(['walk',[[-39.4,-26.51]]],['use','fuse',-39.39,-27.72,1.4]);
  assert.equal((await read()).count,2);
  await run(['walk',[[-44,-26.7],[-44,-22],...reverse(pump.slice(0,-1)),...yard]],
    ['use','routing',59,28.23,1.2],['input','E'],['walk',[[55.72,29.5],[55.72,22.4],[58.3,20.72]]],
    ['use','switch0',58.31,19.38,1.5],['walk',[[60.46,20.72]]],
    ['use','switch2',60.05,19.38,1.5],['use','test',60.87,19.38,1.5],
    ['walk',[[56.48,21.76]]],['use','fuse',56.48,20.49,1.46]);
  assert.equal((await read()).count,3);
  await run(['walk',[[55.72,22.4],[55.72,29.5],...reverse(yard),...doorway,[3.45,2.85],[3.45,-1.58],[5.9,-1.58]]],
    ['use','power',6.92,-1.58,1.63]);
  assert.equal((await read()).phase,'seek');
  await run(['walk',[[3.48,-1.58],[3.48,3.16],[5.7,3.16]]],['tick',112]);
  assert.equal((await read()).phase,'clear');
  await run(['walk',[[3.45,2.86],...reverse(doorway),[0,11],[14,9],[14,-9],[10,-11.7],[10,-12.94]]]);
  const p = await read();
  assert.equal(p.done.length,8);
  assert.equal(p.charges,0);
  console.log('PASS all puzzles, sweep and encounters',p.done);
  await run(['use','tower',10,-14.14,1.43],['input','AAAAEEDDDDDDDDDDDDDEEAAAAAE']);
  await shot('tape');
  await run(['input','E']);
  assert.equal((await read()).mode,'sending');
  await run(['tick',270]);
  assert.equal((await read()).mode,'end');
  assert.match(await page.locator('#caption').textContent(),/СИГНАЛ ОТПРАВЛЕН/);
  await reset();
  console.log('PASS transmission and fresh replay');
}, instrument);
