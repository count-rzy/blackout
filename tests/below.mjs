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
  if (process.argv.includes('--walk'))
    await page.addInitScript(() => localStorage.setItem('relay.belowQuality', '0'));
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
    localStorage.setItem('relay.chapterOne.complete', '1');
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
        player(){return {x,z,yaw,pitch,threat:enemy.stage}},doors:flags,panel(){return device},
        sim(n){const draw=view.render;view.render=()=>{};cancelAnimationFrame(frame);while(n--&&panel.hidden){tick(last+50);cancelAnimationFrame(frame)}view.render=draw},
        advance(n){const draw=view.render;view.render=()=>{};cancelAnimationFrame(frame);while(n-- && panel.hidden){tick(last+50);cancelAnimationFrame(frame)}view.render=draw;draw()},
        aim(a,b){yaw=a;pitch=b},
        pose(a,b,c,d){x=a;z=b;yaw=c;pitch=d;Object.assign(walker,body(z));move(0);guideTime=0;updateHud();redraw();view.render()},
        station(i){const [a,h,b]=stations[i];this.pose(a,b+1.42,0,-.19);if(target()!==i)throw Error('Target '+i+' got '+target());},
        air(){return !walker.grounded},
        contact(){Object.assign(enemy,{stage:'hunt',x:x+.47,z,grace:0,last:{x,z},silence:0,angle:-Math.PI/2,goal:{x,z}})}
      };`,
    });
  });
  const shot = async (name) => page.screenshot({ path: '.qa/below-' + name + '.jpg', quality: 91 });
  const begin = Date.now();
  await page.goto(server.url + '/below.html');
  await page.waitForFunction(() => window.qa, null, { timeout: 60000 });
  console.log('Ready ms', Date.now() - begin);
  await shot('menu');
  if (process.argv.includes('--hard')) await page.selectOption('#difficulty', 'hardcore');
  await page.click('#start');
  if (process.argv.includes('--walk')) {
    const { traverse } = await import('./walk2.mjs');
    await traverse(page, process.argv.includes('--hard'));
  } else if (process.argv.includes('--inspect')) {
    await page.keyboard.press('Space');
    await page.waitForFunction(() => qa.mode === 'play');
    await page.evaluate(() => {
      qa.sim(1);
      Object.assign(qa.state, { gate: true, drain: true, mill: true, pump: true });
      qa.sim(45);
    });
    for (const [label, ...pose] of [
      ['portal', 0, 8, 0, 0.24],
      ['crossing', -1, 23, 1.57, -0.11],
      ['tower', -16, 28, -2.48, 0.02],
      ['ramp', 16, 27, 2.22, 0],
      ['drain', 21, -4, Math.PI, 0],
      ['shutter', 0, -5, 0, 0],
      ['sign', 18, -7, 0, 0],
      ['back', 0, 44, Math.PI, -0.05],
      ['sky', 0, 43, 0, 1.42],
      ['spawn', 0, 43, 0, -0.075],
    ]) {
      await page.evaluate((args) => qa.pose(...args), pose);
      await shot((process.argv.includes('--before') ? 'old-' : 'check-') + label);
    }
  } else if (review) {
    await page.keyboard.press('Space');
    await page.waitForFunction(() => qa.mode === 'play');
    for (const [name, ...pose] of [
      ['wide', 0, 43, 0, -0.075],
      ['road', -0.9, 22, -0.22, -0.12],
      ['gate', -0.5, 5.8, 0, 0.09],
      ['yard', -17, 22, 0.95, -0.12],
      ['pump-bay', 20, 23, -0.49, -0.11],
      ['services', 21, -3, 0, -0.03],
      ['security', -18, -15, 0.16, -0.04],
      ['vault', 15, -29, -0.54, -0.09],
      ['receiver', 0.65, -10.2, 0.13, -0.03],
      ['east-wing', 24.45, -14, 0.43, -0.09],
      ['intake', 15.7, 6.8, -0.63, 0.17],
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
    const press = async (key) => page.keyboard.press(key);
    const advance = (n) => page.evaluate((n) => qa.advance(n), n);
    const pose = async (id) => page.evaluate((id) => qa.station(id), id);
    const act = async (id, commands = []) => {
      await pose(id);
      await press('e');
      for (const v of commands) await page.locator('#choices button').nth(v).click();
      await advance(1);
    };
    await advance(165);
    assert.equal(await page.evaluate(() => qa.mode), 'play');
    await press('Space');
    await advance(5);
    assert.ok(await page.evaluate(() => qa.air()));
    await advance(9);
    await page.keyboard.down('w');
    await advance(50);
    await page.keyboard.up('w');
    assert.ok(await page.evaluate(() => qa.z < 38));
    await press('Escape');
    await page.click('#lang');
    await page.click('#sound');
    await page.click('#start');
    await advance(1);
    for (const hard of [false, true]) {
      if (hard) {
        await page.reload();
        await page.waitForFunction(() => window.qa, null, { timeout: 60000 });
        await page.selectOption('#difficulty', 'hardcore');
        await page.click('#start');
        await press('Space');
        await advance(2);
      }
      await act(0);
      await act(2);
      assert.equal(await page.evaluate(() => qa.state.gate), false);
      await act(4, [2, 0, 1]);
      await shot('mill');
      await act(5, [1, 1, 1, 1, 2]);
      await shot('pump');
      await act(1, [hard ? 2 : 1]);
      if (!hard) await act(2);
      await advance(40);
      await shot('open');
      assert.ok(await page.evaluate(() => qa.state.gate || qa.state.drain));
      await act(7);
      await shot('log');
      await act(6, [9, 4, 0, 6]);
      assert.ok(await page.evaluate(() => qa.state.access));
      await page.evaluate(() => qa.contact());
      await advance(64);
      assert.equal(await page.evaluate(() => qa.mode), 'death');
      await shot('death');
      await page.click('#start');
      await advance(1);
      assert.ok(await page.evaluate(() => qa.state.access && qa.z === -19));
      await act(3, [1, 1, 1, 1, 1, 2]);
      assert.equal(await page.evaluate(() => qa.mode), 'archive');
      await advance(65);
      await shot('archive');
      await advance(100);
      assert.equal(await page.evaluate(() => qa.mode), 'play');
      await act(8);
      assert.equal(await page.evaluate(() => qa.mode), 'end');
      await shot('end');
      console.log('PASS', hard ? 'Hardcore' : 'Easy', 'station poses, death, restore, escape');
    }
    await page.click('a');
    await page.waitForSelector('#start:enabled');
  }
  assert.deepEqual(errors, []);
  console.log('PASS');
} finally {
  await browser.close();
  await server.close();
}
