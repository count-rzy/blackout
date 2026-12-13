// Run from mobile after staging and installing the repository's test dependencies.
// Intercept local assets in memory only. No test hook is written to www or the APK.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 568, height: 320 }, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    assert.equal(url.origin, 'https://localhost');
    const name = url.pathname.slice(1) || 'index.html';
    let body = await readFile('www/' + name, 'utf8');
    if (name === 'src/main.js') {
      // Step the game clock manually. Fixture aiming avoids walking the whole map.
      body = body.replace('requestAnimationFrame(frame);', '')
        .replace('  frame(previous);', `
          window.qa = {
            snapshot: () => ({ mode, level: difficulty.id, keys: [...walker.keys],
              charges: attacks.charges, z: camera.position.z, yaw: camera.rotation.y,
              grounded: walker.grounded, config: state?.config, solved: state?.solved }),
            step: () => frame(previous + 60),
            die: () => finish('front'),
            aim(id) {
              const item = kit.controls.find(c => c.id === id);
              if (!item) throw Error(id);
              walker.aim = point => Number(point === item.point);
            },
            finale() {
              attacks = { complete: true, active: null, release() {} };
              hunt = { phase: 'clear' };
              powered = true;
              count = 3;
              walker.aim = point => Number(point === tower.point);
            }
          };
          frame(previous);`);
    }
    await route.fulfill({ body, contentType: name.endsWith('.js') ? 'text/javascript' :
      name.endsWith('.css') ? 'text/css' : 'text/html' });
  });
  await page.goto('https://localhost/');
  await page.waitForSelector('#start:enabled');
  const snapshot = () => page.evaluate(() => qa.snapshot());
  const tap = selector => page.locator(selector).tap();
  const check = async selector => {
    const rect = await page.locator(selector).boundingBox();
    assert(rect && rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 569 &&
      rect.y + rect.height <= 321, selector + JSON.stringify(rect));
  };
  const point = async (selector, id) => {
    const r = await page.locator(selector).boundingBox();
    return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await page.evaluate(() => document.documentElement.style.setProperty('--safe-area-inset-left', '28px'));
  await tap('#en');
  await check('#start');
  await tap('#options');
  assert.match(await page.innerText('#controls'), /sprint/);
  await tap('#options');
  await tap('#ru');
  await check('#normal');
  await check('#start');
  await tap('#start');
  assert.equal((await snapshot()).level, 'normal');
  assert.equal(await page.innerText('#ds-flash'), 'ВСПЫШКА');
  await check('#ds-flash');
  const pad = await point('#ds-pad', 1);
  pad.y -= 15;
  const look = { id: 2, x: 310, y: 145 };
  const flash = await point('#ds-flash', 3);
  await touch('touchStart', pad);
  assert.deepEqual((await snapshot()).keys, ['KeyW']);
  await touch('touchStart', pad, look);
  const initial = await snapshot();
  pad.y -= 22;
  look.x += 50;
  await touch('touchMove', pad, look);
  await touch('touchStart', pad, look, flash);
  await page.evaluate(() => qa.step());
  const after = await snapshot();
  assert(after.keys.includes('ShiftLeft') && after.z < initial.z && after.yaw !== initial.yaw);
  assert.equal(after.charges, 4);
  await touch('touchCancel');
  assert.deepEqual((await snapshot()).keys, []);
  await touch('touchStart', pad, look);
  await touch('touchStart', pad, look, await point('#ds-pause', 3));
  await touch('touchEnd');
  assert.equal((await snapshot()).mode, 'paused');
  await tap('#start');
  await touch('touchStart', pad, look);
  assert((await snapshot()).keys.includes('KeyW'));
  await page.evaluate(() => document.dispatchEvent(new Event('dead-signal:pause')));
  await touch('touchEnd');
  assert.deepEqual((await snapshot()).keys, []);
  await tap('#start');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal((await snapshot()).mode, 'paused');
  await tap('#start');
  await tap('#ds-jump');
  assert(!(await snapshot()).grounded);
  for (let i = 0; i < 5; i++) await tap('#ds-flash');
  assert.equal((await snapshot()).charges, 0);
  await page.evaluate(() => qa.die());
  await tap('#start');
  assert.equal((await snapshot()).charges, 5);
  console.log('PASS Normal, simultaneous touch, cancel, pause, blur, jump, flash and restart');

  const use = async id => {
    await page.evaluate(id => qa.aim(id), id);
    await tap('#ds-use');
  };
  const key = letter => tap('[data-key=Key' + letter + ']');
  const config = (await snapshot()).config;
  await use('log');
  await check('#reader div');
  await check('#ds-puzzle');
  assert(await page.evaluate(() => document.querySelector('#reader div').getBoundingClientRect().bottom <
    document.querySelector('#ds-puzzle').getBoundingClientRect().top));
  // Long Russian notes must scroll independently of the touch keypad.
  await touch('touchStart', { id: 1, x: 250, y: 193 });
  for (let y = 178; y > 42; y -= 15) await touch('touchMove', { id: 1, x: 250, y });
  await touch('touchEnd');
  await page.waitForFunction(() => {
    const note = document.querySelector('#reader div');
    return note.scrollHeight <= note.clientHeight || note.scrollTop > 0;
  });
  await key('Q');
  await use('case0');
  for (const digit of config.code) {
    for (let i = 0; i < Math.min(+digit, 10 - digit); i++) await key(+digit > 5 ? 'S' : 'W');
    await key('D');
  }
  await key('E');
  await use('pressure');
  await key('E');
  for (const valve of config.valves) await use(valve);
  await use('routing');
  await key('E');
  for (const [i, on] of config.routing.entries()) if (on) await use('switch' + i);
  await use('test');
  assert.deepEqual((await snapshot()).solved, [true, true, true]);
  await page.evaluate(() => qa.finale());
  await tap('#ds-use');
  for (const delta of [-4, 13, -5]) {
    for (let i = 0; i < Math.abs(delta); i++) await key(delta < 0 ? 'A' : 'D');
    await key('E');
    await key('E');
  }
  assert.equal((await snapshot()).mode, 'sending');
  assert(await page.isHidden('#ds-actions'));
  console.log('PASS touch-only puzzles, three carriers and transmit with fixture progression');
  await page.reload();
  await tap('#en');
  await tap('#hardcore');
  await tap('#start');
  await page.waitForSelector('#ready[aria-disabled=false]');
  assert(await page.evaluate(async () => (await import('/src/audio.js')).audioReady()));
  await tap('#ready');
  assert.equal((await snapshot()).level, 'hardcore');
  assert.equal(await page.innerText('#ds-flash'), 'FLASH');
  await page.evaluate(() => qa.die());
  await tap('#start');
  assert(await page.isVisible('#broadcast'));
  assert.deepEqual(errors, []);
  console.log('PASS English, Russian, Hardcore audio initialization and restart gate');
} finally {
  await browser.close();
}
