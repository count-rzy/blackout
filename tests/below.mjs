import { chromium } from 'playwright-core';
import { serve } from './server.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const server = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await mkdir('.qa', { recursive: true });
  console.log(browser.version());
  const review = process.argv.includes('--review');
  const cinematic = process.argv.includes('--cinematic');
  const page = await browser.newPage({
    viewport:
      review || process.argv.includes('--hd') ? { width: 1920, height: 1080 } : { width: 1280, height: 720 },
  });
  const errors = [];
  if (cinematic) await page.addInitScript(() => localStorage.setItem('relay.belowQuality', '2'));
  page.on('pageerror', (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text());
      errors.push(m.text());
    }
  });
  await page.addInitScript(() => {
    let locked;
    Object.defineProperty(document, 'pointerLockElement', { get: () => locked });
    Element.prototype.requestPointerLock = async function () {
      locked = this;
    };
    document.exitPointerLock = () => {
      locked = null;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
  });
  await page.route('**/below/play.js', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
      window.qa={get view(){return view},state,get mode(){return mode},get z(){return z},
        advance(n){const draw=view.render;view.render=()=>{};cancelAnimationFrame(frame);while(n-- && panel.hidden){tick(last+50);cancelAnimationFrame(frame)}view.render=draw;draw()},
        aim(a,b){yaw=a;pitch=b},
        pose(a,b,c,d){x=a;z=b;yaw=c;pitch=d;move(0);view.render()}
      };`,
    });
  });
  const shot = async (name) => page.screenshot({ path: '.qa/below-' + name + '.jpg', quality: 91 });
  const begin = Date.now();
  await page.goto(server.url + '/below.html');
  await page.waitForFunction(() => window.qa, null, { timeout: 60000 });
  console.log('Ready ms', Date.now() - begin);
  await shot('menu');
  await page.click('#start');
  if (review) {
    await page.keyboard.press('Space');
    await page.waitForFunction(() => qa.mode === 'play');
    for (const [name, ...pose] of [
      ['wide', 0, 43, 0, -0.075],
      ['road', -0.9, 22, -0.22, -0.12],
      ['gate', -0.5, 5.8, 0, 0.09],
    ]) {
      await page.evaluate((args) => qa.pose(...args), pose);
      await page.waitForTimeout(2200);
      await shot(
        (cinematic ? 'cinematic-' : process.argv.includes('--before') ? 'before-' : 'after-') + name,
      );
    }
    for (const [name, ...pose] of [
      ['machine', 2.47, 15.2, -0.77, -0.29],
      ['side', -3.2, 25, -0.38, -0.06],
    ]) {
      await page.evaluate((args) => qa.pose(...args), pose);
      await page.waitForTimeout(400);
      await shot((cinematic ? 'cinematic-' : '') + name);
    }
  } else if (process.argv.includes('--perf')) {
    for (const i of [1, 0, 2]) {
      if (i !== 1) {
        await page.keyboard.press('Escape');
        await page.evaluate((i) => localStorage.setItem('relay.belowQuality', i), i);
        await page.reload();
        await page.waitForFunction(() => window.qa, null, { timeout: 60000 });
        await page.click('#start');
      }
      await page.keyboard.press('Space');
      await page.waitForFunction(() => qa.mode === 'play');
      if (i === 1) {
        await page.keyboard.down('w');
        const walk = await page.evaluate(async () => {
          const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
          let last = await next();
          const frames = [];
          while (qa.z > 7 && frames.length < 1500) {
            const now = await next();
            frames.push(now - last);
            last = now;
          }
          return {
            z: qa.z,
            frames: frames.length,
            fps: (1000 * frames.length) / frames.reduce((a, b) => a + b),
            p95: frames.sort((a, b) => a - b)[Math.ceil(frames.length * 0.95) - 1],
          };
        });
        await page.keyboard.up('w');
        assert.ok(walk.z <= 7);
        console.log('Descent', walk);
      }
      for (const pose of [
        [0, 43, 0, -0.075],
        [-0.9, 22, -0.22, -0.12],
        [-0.5, 5.8, 0, 0.09],
        [0, -11, 0, 0],
      ]) {
        console.log(
          i,
          pose[1],
          await page.evaluate(async (pose) => {
            qa.pose(...pose);
            const r = qa.view.renderer,
              gl = r.getContext(),
              ext = gl.getExtension('WEBGL_debug_renderer_info');
            const sample = () => new Promise((resolve) => requestAnimationFrame(resolve));
            const frames = [];
            let last = await sample();
            for (let j = 0; j < 140; j++) {
              const now = await sample();
              if (j >= 20) frames.push(now - last);
              last = now;
            }
            return {
              gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
              width: r.domElement.width,
              height: r.domElement.height,
              fps: 120000 / frames.reduce((a, b) => a + b),
              p95: frames.sort((a, b) => a - b)[113],
              calls: r.info.render.calls,
              ...r.info.memory,
            };
          }, pose),
        );
      }
    }
  } else {
    await page.evaluate(() => {
      const advance = (n) => qa.advance(n);
      const press = (code, n = 1) => {
        window.dispatchEvent(new KeyboardEvent('keydown', { code }));
        advance(n);
        window.dispatchEvent(new KeyboardEvent('keyup', { code }));
      };
      window.press = press;
      advance(165);
      if (qa.mode !== 'play') throw Error('intro');
    });
    const advance = (n) => page.evaluate((n) => qa.advance(n), n);
    const press = (code, n) => page.evaluate(([code, n]) => press(code, n), [code, n]);
    const aim = (a, b) =>
      page.evaluate(
        ([a, b]) => {
          qa.aim(a, b);
          qa.advance(1);
        },
        [a, b],
      );
    const phase = async (n) => assert.equal(await page.evaluate(() => qa.state.phase), n);
    await shot('overlook');
    await press('Escape');
    await page.click('#lang');
    await page.click('#sound');
    await page.click('#start');
    await page.evaluate(() => qa.advance(1));
    await press('KeyW', 65);
    await aim(0.94, -0.2);
    await shot('board');
    await press('KeyA', 1);
    await aim(0, 0);
    await press('KeyA', 12);
    await aim(0.4, -0.2);
    await press('KeyE');
    await phase(1);
    await aim(0, -0.1);
    await press('KeyD', 13);
    await press('KeyW', 202);
    await shot('portal');
    await press('KeyW', 24);
    assert.ok(await page.evaluate(() => qa.z > 0.3));
    await press('KeyS', 12);
    await press('KeyD', 17);
    await press('KeyE');
    await phase(1);
    await press('KeyA', 35);
    await shot('switch');
    await press('KeyE');
    await phase(2);
    await press('KeyD', 35);
    await press('KeyE');
    await phase(3);
    await press('KeyA', 18);
    await advance(38);
    await aim(0, 0);
    await press('KeyW', 41);
    await shot('hall');
    await press('KeyF');
    await press('KeyW', 61);
    await shot('room');
    await press('KeyF');
    await press('KeyW', 33);
    await shot('receiver');
    await press('KeyE');
    await phase(4);
    await advance(67);
    await shot('archive');
    await advance(100);
    assert.equal(await page.evaluate(() => qa.mode), 'end');
    await page.click('#start');
    await page.waitForFunction(() => window.qa?.mode === 'menu');
    await page.click('#start');
    await page.keyboard.press('Space');
    await page.waitForFunction(() => qa.mode === 'play');
    await page.keyboard.press('Escape');
    await page.click('a');
    await page.waitForSelector('#start:enabled');
  }
  assert.deepEqual(errors, []);
  console.log('PASS');
} finally {
  await browser.close();
  await server.close();
}
