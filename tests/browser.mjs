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
    mode, count, powered, cause, time, level:difficulty.id, config:state?.config,
    gauges:kit.gauges.filter(g => g.visible).length, charges:attacks.charges, done:attacks.completed,
    attack:attacks.active, model:[figure.visible, figure.position.x, figure.position.z], phase:hunt.phase, solved:state?.solved, panel:panel?.active,
    target:!target ? null : target.id || (target === building ? 'power' : target === tower ? 'tower' : 'fuse'),
  });
  window.qa = (${drive.toString()})(snapshot, () => frame(previous + 50));
  qa.ready = () => screen.ready;
  qa.draw = () => renderer.render(scene,camera);
  qa.labels = () => [...world.labels.values()].map(l => l.text).concat(kit.controls.map(c=>c.label));`)
  .replace('director(cue, Math.random, difficulty)', 'director(cue, () => 0.5, difficulty)')
  .replace('let previous = performance.now()', 'let sequence = 123, previous = performance.now()')
  .replace('nextConfig(state?.config)', 'nextConfig(state?.config, sequence++)');

await session(async page => {
  const click = id => page.evaluate(id => document.getElementById(id).click(), id);
  const read = () => page.evaluate(() => qa.snapshot());
  const ready = () => page.waitForFunction(() => qa.ready(), null, { timeout: 4000 });
  async function start() {
    await click('start');
    if (await page.isVisible('#broadcast')) await confirm();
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
  async function confirm() {
    await page.waitForSelector('#ready[aria-disabled=false]', { timeout: 5000 });
    await click('ready');
  }
  async function reset(hard = false) {
    const old = await read();
    await click('start');
    assert.equal(await page.isVisible('#broadcast'), hard);
    if (hard) {
      await run(['tick',120],['flash'],['flash',false]);
      assert.deepEqual(await read(),old);
      await confirm();
    }
    await ready();
    const p = await read();
    assert.equal(p.mode,'play');
    assert.notDeepEqual(p.config,old.config);
    assert.deepEqual([p.count,p.powered,p.charges,p.done,p.solved,p.phase], [0,false,5,[],[false,false,false],'idle']);
  }
  const checkLayout = async (width,height,section) => {
    await page.setViewportSize({ width, height });
    await run(['tick']);
    const ok = await page.evaluate(selector => {
      const b = document.querySelector(selector).getBoundingClientRect();
      return b.top >= 0 && b.right <= innerWidth && b.left >= 0 &&
        b.bottom <= document.querySelector('footer').getBoundingClientRect().top;
    },section);
    assert.ok(ok, section + ' clipped at ' + width);
  };

  assert.equal(await page.locator('html').getAttribute('lang'),'ru');
  assert.equal(await page.locator('#normal').getAttribute('aria-pressed'),'true');
  await checkLayout(1280,720,'article');
  await shot('menu');
  for (const label of await page.evaluate(() => qa.labels())) {
    const { signText } = await import('../src/locale.js');
    assert.doesNotMatch(signText(label), /[A-Za-z]{2}/, label);
  }
  await click('hardcore');
  assert.match(await page.textContent('#caption'), /Быстрые атаки/);
  await click('options');
  assert.ok(await page.isDisabled('#assist'));
  await click('sound');
  await click('options');
  await click('start');
  await click('ready');
  assert.ok(await page.isVisible('#enable'));
  await checkLayout(1280,720,'#broadcast > div');
  await shot('warning');
  await click('en');
  assert.ok(await page.isVisible('#broadcast'));
  await page.keyboard.press('Alt+Enter');
  await page.waitForFunction(() => document.fullscreenElement || document.querySelector('#notice').textContent);
  const native = await page.evaluate(() => !!document.fullscreenElement);
  console.log('Native fullscreen:',native);
  if (native) {
    await page.keyboard.press('Alt+Enter');
    await page.waitForFunction(() => !document.fullscreenElement);
  }
  assert.ok(await page.isVisible('#broadcast'));
  await page.evaluate(() => { window.original = window.AudioContext; window.AudioContext = undefined; });
  await click('enable');
  await page.waitForFunction(() => document.querySelector('#audioStatus').textContent.includes('unavailable'));
  await click('ready');
  assert.ok(await page.isVisible('#broadcast'));
  await page.evaluate(() => { window.AudioContext = window.original; });
  await click('enable');
  await page.waitForSelector('#ready[aria-disabled=false]');
  await click('options');
  await checkLayout(1920,1080,'article');
  await shot('wide');
  await click('options');
  await checkLayout(960,720,'aside');
  await shot('settings');
  await click('options');
  await checkLayout(960,720,'article');
  await shot('narrow');
  await page.setViewportSize({width:1280,height:720});
  await page.reload();
  assert.equal(await page.locator('#start').textContent(),'Start Game');
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = () => Promise.reject(Error('denied'));
    window.denyLock = true;
  });
  await click('options');
  await click('auto');
  await click('assist');
  await click('options');
  await start();
  assert.equal(await page.locator('#message').textContent(), 'Hold left mouse and drag to look.');
  await run(['walk',approach,'front'],['tick',12]);
  assert.equal((await read()).attack.kind,'front');
  assert.ok(await page.isVisible('#warning'));
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForFunction(async () => (await import('/src/audio.js')).audioSuspended());
  const paused = await read();
  assert.equal(paused.mode,'paused');
  await run(['tick',150]);
  assert.deepEqual(await read(),paused);
  await click('options');
  await click('auto');
  await click('fullscreen');
  assert.match(await page.locator('#notice').textContent(),/unavailable/);
  await click('sound');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  await click('sound');
  await click('options');
  await page.evaluate(() => window.denyLock = false);
  await start();
  assert.equal(await page.evaluate(() => !!document.pointerLockElement),true);
  await page.waitForFunction(async () => (await import('/src/audio.js')).audioReady());
  await run(['tick',110]);
  assert.equal((await read()).cause,'front');
  assert.equal(await page.evaluate(() => !!document.pointerLockElement),false);
  await reset();
  await run(['walk',approach,'front'],['tick',14],['flash'],['flash'],['tick',3]);
  assert.equal((await read()).charges, 4);
  await run(['flash',false],['tick',22],['walk',[...approach.slice(1),...pump],'rear'],['tick',110]);
  assert.equal((await read()).cause,'rear');
  await click('home');
  await click('hardcore');
  await click('options');
  await click('sound');
  await click('options');
  await click('start');
  await click('ready');
  assert.ok(await page.isVisible('#enable'));
  await click('enable');
  await confirm();
  await ready();
  await run(['walk',approach,'front']);
  assert.ok(!await page.isVisible('#warning'));
  await page.keyboard.press('Escape');
  assert.ok(await page.isDisabled('#normal'));
  await click('options');
  assert.ok(await page.isDisabled('#assist'));
  await click('normal');
  await click('options');
  await start();
  assert.equal((await read()).level,'hardcore');
  await run(['tick',32]);
  assert.equal((await read()).cause,'front');
  await reset(true);
  await run(['walk',[...approach,...pump],'rear']);
  assert.ok(!await page.isVisible('#warning'));
  await run(['tick',60]);
  const lunging = await read();
  assert.equal(lunging.mode,'play');
  assert.equal(lunging.attack.phase,'rush');
  assert.deepEqual(lunging.model,[true,lunging.attack.point.x,lunging.attack.point.z]);
  const range = p => Math.hypot(p.x - p.attack.point.x, p.z - p.attack.point.z);
  assert.ok(range(lunging) > 1);
  await run(['tick',3],['draw']);
  const closing = await read();
  assert.ok(range(closing) < range(lunging));
  assert.deepEqual(closing.model,[true,closing.attack.point.x,closing.attack.point.z]);
  await run(['tick',9]);
  const caught = await read();
  assert.equal(caught.cause,'rear');
  assert.ok(caught.attack.contactTime > 0);
  console.log('PASS both death paths and difficulty locks, settings, audio gate, fullscreen, pause and restart');
  assert.equal(await page.evaluate(() => localStorage.getItem('relay.chapterOne.complete')), null);
  if (!full) return;
  await click('ru');
  for (const hard of [true,false]) {
    if (!hard) await click('normal');
    await reset(hard);
    const { config, level } = await read();
    assert.equal(level,hard ? 'hardcore' : 'normal');
    console.log('Playing',level);
    await run(['walk',[...approach,...doorway,archive[0]]],['use','log',-4.96,0.66,1.45]);
    assert.match(await page.locator('#reader p').textContent(), new RegExp(config.times[0]));
    await page.keyboard.press('Escape');
    await click('options');
    await click('fullscreen');
    assert.deepEqual((await read()).config, config);
    await lang('en');
    await click('options');
    await start();
    assert.match(await page.locator('#reader p').textContent(),/My voice/);
    await page.keyboard.press('Escape');
    await click('ru');
    await start();
    assert.match(await page.locator('#reader p').textContent(),/голос/);
    assert.deepEqual((await read()).config, config);
    const code = [...config.code].map(n => 'W'.repeat(Number(n))).join('D') + 'E';
    await run(['input','E'],['walk',archive],['use','case0',-5.14,-4.65,1.44],
      ['input',code],['use','fuse',-5.14,-4.91,1.32]);
    assert.equal((await read()).count,1);
    await run(['walk',[...reverse(archive),...reverse(doorway),...pump]],['use','pressure',-46.92,-22.87,1.2],
      ['input','E'],['walk',[[-44,-22],[-44,-26.91]]]);
    assert.equal((await read()).gauges,config.valves.length);
    for (const v of config.valves) await run(['use',v,v==='bleed'?-45:-43,-28.11,1.42]);
    await run(['walk',[[-39.4,-26.51]]],['use','fuse',-39.39,-27.72,1.4]);
    assert.equal((await read()).count,2);
    await run(['walk',[[-44,-26.7],[-44,-22],...reverse(pump.slice(0,-1)),...yard]],
      ['use','routing',59,28.23,1.2],['input','E'],['walk',[[55.72,29.5],[55.72,22.4],[58.3,20.72]]],
      ['walk',[[59.18,20.72]]]);
    for (const [i,on] of config.routing.entries()) {
      if (on) await run(['use','switch'+i,58.31 + 0.87*i,19.38,1.5]);
    }
    await run(['walk',[[60.46,20.72]]],['use','test',60.87,19.38,1.5],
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
    assert.ok((await page.locator('#reader p').textContent()).includes(config.times[3]));
    await run(['input','E']);
    assert.equal((await read()).mode,'sending');
    assert.ok(!await page.isVisible('#chapterTwo'));
    await run(['tick',270]);
    assert.equal((await read()).mode,'end');
    assert.ok(await page.isVisible('#chapterTwo'));
    assert.equal(await page.evaluate(() => localStorage.getItem('relay.chapterOne.complete')), '1');
    assert.match(await page.locator('#caption').textContent(),/СИГНАЛ ОТПРАВЛЕН/);
    if (hard) {
      await click('start');
      assert.ok(await page.isVisible('#broadcast'));
      await click('options');
      assert.ok(await page.isVisible('#chapterTwo'));
      await page.evaluate(() => localStorage.removeItem('relay.chapterOne.complete'));
    } else await reset();
    console.log('PASS transmission and replay');
  }
}, instrument);
