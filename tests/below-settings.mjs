import { chromium } from 'playwright-core';
import { serve } from './server.mjs';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const server = await serve();
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
try {
  await mkdir('.qa', { recursive: true });
  const manifest = JSON.parse(await readFile('below/manifest.json', 'utf8'));
  const errors = [],
    requested = new Set();
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    viewport: { width: 844, height: 390 },
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => {
    if (r.url().includes('/below/assets/')) requested.add(r.url().split('/below/assets/')[1]);
  });
  await page.addInitScript(() => {
    localStorage.setItem('relay.chapterOne.complete', '1');
    Element.prototype.requestPointerLock = async () => {
      throw Error('Unexpected pointer lock on mobile');
    };
  });
  await page.route('**/below/play.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
      window.probe=()=>({z,yaw,grounded:walker.grounded,crouched:walker.crouched,noise:document.querySelector('#volume').textContent,access:state.access,mode,quality,high:display.high,width:canvas.width,torch:torch.visible,
        gpu:view.renderer.info.memory,loads:performance.getEntriesByType('navigation').length});
      window.initialRenderer=view.renderer;
      window.same=()=>initialRenderer===view.renderer;
    `,
    });
  });
  const probe = () => page.evaluate(() => probe());
  const begin = Date.now();
  await page.goto(server.url + '/below.html');
  await page.waitForFunction(() => window.probe, null, { timeout: 60000 });
  console.log('Mobile emulation ready ms', Date.now() - begin, await probe());
  assert.equal(requested.size, 30);
  assert.ok([...requested].every((n) => n.startsWith('low/') || n.endsWith('.glb')));
  console.log(
    'Mobile bytes',
    [...requested].reduce((n, p) => n + manifest[p].bytes, 0),
  );
  assert.equal((await probe()).quality, 0);
  for (const [id, key] of [['sound', 'belowSound'], ['lang', 'belowLanguage']]) {
    const button = page.locator('#' + id);
    const original = await button.textContent();
    await button.tap();
    assert.notEqual(await button.textContent(), original);
    const value = await page.evaluate((k) => localStorage.getItem('relay.' + k), key);
    assert.ok(value);
    await button.tap();
    assert.equal(await button.textContent(), original);
    assert.notEqual(await page.evaluate((k) => localStorage.getItem('relay.' + k), key), value);
  }
  await page.tap('#start');
  await page.tap('#skip');
  await page.waitForFunction(() => probe().mode === 'play');
  console.log(
    'Low on host GPU',
    await page.evaluate(async () => {
      const times = [];
      let previous;
      for (let i = 0; i < 141; i++) {
        const now = await new Promise((r) => requestAnimationFrame(r));
        if (i > 20) times.push(now - previous);
        previous = now;
      }
      return {
        fps: 120000 / times.reduce((a, b) => a + b),
        p95: times.sort((a, b) => a - b)[113],
        calls: initialRenderer.info.render.calls,
      };
    }),
  );
  await page.tap('#jump');
  await page.waitForFunction(() => !probe().grounded, null, { timeout: 4000 });
  await page.waitForFunction(() => probe().grounded);
  await page.tap('#crouch');
  assert.equal((await probe()).crouched, true);
  await page.tap('#jump');
  assert.ok((await probe()).grounded);
  const cdp = await page.context().newCDPSession(page);
  const dispatch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await dispatch('touchStart', [{ x: 112, y: 298, id: 1 }]);
  await dispatch('touchMove', [{ x: 112, y: 215, id: 1 }]);
  await page.waitForFunction(() => probe().z < 42 && probe().noise === '0%');
  await page.screenshot({ path: '.qa/crouch-touch.jpg' });
  await dispatch('touchEnd', []);
  await page.tap('#crouch');
  await dispatch('touchStart', [{ x: 112, y: 298, id: 1 }]);
  await dispatch('touchMove', [{ x: 112, y: 215, id: 1 }]);
  await page.waitForFunction(() => probe().noise === '70%');
  await page.waitForFunction(() => probe().z < 41);
  await dispatch('touchEnd', []);
  await dispatch('touchStart', [{ x: 544, y: 205, id: 2 }]);
  await dispatch('touchMove', [{ x: 566, y: 215, id: 2 }]);
  await dispatch('touchEnd', []);
  assert.ok(Math.abs((await probe()).yaw) > 0.05);
  const light = await page.locator('#light').boundingBox();

  await dispatch('touchStart', [{ x: light.x + light.width / 2, y: light.y + light.height / 2, id: 3 }]);
  await dispatch('touchEnd', []);

  await page.waitForFunction(() => !probe().torch, null, { timeout: 5000 });
  await page.screenshot({ path: '.qa/mobile-quarry.jpg' });
  await page.tap('#pauseTouch');
  const paused = await probe();
  assert.equal(paused.mode, 'pause');
  assert.equal(paused.torch, false);
  await page.evaluate(() => (window.identity = performance.timeOrigin));
  for (const [setting, value] of [
    ['resolution', 1],
    ['quality', 2],
    ['resolution', 0],
    ['quality', 0],
  ]) {
    await page.selectOption('#' + setting, String(value));
    await page.waitForFunction(() => !document.querySelector('#start').disabled, null, { timeout: 90000 });
    const current = await probe();
    assert.ok(await page.evaluate(() => window.identity === performance.timeOrigin && same()));
    assert.equal(current.z, paused.z);
    assert.equal(current.yaw, paused.yaw);
    assert.equal(current.mode, 'pause');
    assert.equal(current.torch, false);
    if (setting === 'quality') assert.equal(current.quality, value);
    if (setting === 'resolution') assert.equal(current.width, value ? 1440 : 960);
    console.log(setting, value, current.width, current.gpu);
  }
  await page.tap('#start');
  await page.waitForFunction(() => probe().mode === 'play');
  assert.deepEqual(errors, []);
  console.log('PASS touch, runtime quality, resolution, player and renderer continuity');
} finally {
  await browser.close();
  await server.close();
}
