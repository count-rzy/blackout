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
  const tap = async selector => {
    await page.locator(selector).tap();
    if (selector === '#start') await page.waitForSelector('#menu[hidden], #broadcast:not([hidden])', {state:'attached'});
  };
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
  const touch = async (type, ...touchPoints) => {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    // Chrome can coalesce touch moves until the next animation frame.
    if (type === 'touchMove') await page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  await page.evaluate(() => document.documentElement.style.setProperty('--safe-area-inset-left', '28px'));
  const sizes = [[568,320], [640,360], [800,360], [960,440], [1024,600], [1080,486]];
  const layout = async selectors => {
    const bad = await page.evaluate(selectors => {
      const rects = [];
      for (const selector of selectors) {
        const r = document.querySelector(selector).getBoundingClientRect();
        if (!r.width || r.left < 27 || r.right > innerWidth - 11 || r.top < 0 || r.bottom > innerHeight - 7 ||
            rects.some(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top))
          return [selector, r.toJSON(), innerWidth, innerHeight];
        rects.push(r);
      }
    }, selectors);
    assert(!bad, JSON.stringify(bad));
  };
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--safe-area-inset-right', '12px');
    document.documentElement.style.setProperty('--safe-area-inset-bottom', '8px');
  });
  const speed = page.locator('#ds-sensitivity');
  for (const lang of ['en','ru']) {
    await tap('#' + lang);
    await tap('#options');
    assert.equal(await page.innerText('#ds-speed span'), lang === 'ru' ? 'Чувствительность' : 'Sensitivity');
    if (lang === 'en') assert.match(await page.innerText('#controls'), /sprint/);
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      await speed.scrollIntoViewIfNeeded();
      await layout(['#ds-sensitivity','footer']);
      assert((await speed.boundingBox()).height >= 44);
      assert(await page.evaluate(() => {
        const el = document.querySelector('#settings');
        el.scrollTop = el.scrollHeight;
        return el.scrollWidth <= el.clientWidth && el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      }));
    }
    await tap('#options');
  }
  assert.equal(await speed.inputValue(),'2');
  await tap('#start');
  for (const [width,height] of sizes.toReversed()) {
    await page.setViewportSize({width,height});
    await layout(['#ds-pad','#ds-use','#ds-jump','#ds-flash','#ds-pause','#battery','#dot']);
    assert((await page.locator('#ds-flash').boundingBox()).width >= 80);
  }
  assert.equal((await snapshot()).level, 'normal');
  for (const id of ['use','flash']) {
    assert.equal(await page.innerText('#ds-' + id), '');
    assert(await page.isVisible('#ds-' + id + ' svg'));
  }
  assert.equal(await page.getAttribute('#ds-flash','aria-label'), 'Вспышка');
  const pad = { id: 1, x: 150, y: 195 };
  const look = { id: 2, x: 310, y: 145 };
  const flash = await point('#ds-flash', 3);
  const startPad = async () => {
    await touch('touchStart', pad);
    assert.deepEqual((await snapshot()).keys, []);
    const center = await point('#ds-ring', 1);
    assert(Math.hypot(center.x-pad.x, center.y-pad.y) < 1);
    await touch('touchMove', {...pad,y:pad.y - 25});
    assert.deepEqual((await snapshot()).keys, ['KeyW']);
  };
  await startPad();
  for (const [dx,dy,keys] of [[1,0,'D'],[1,1,'SD'],[0,1,'S'],[-1,1,'SA'],[-1,0,'A'],[-1,-1,'WA'],[1,-1,'WD']]) {
    await touch('touchMove', {...pad,x:pad.x+dx*25,y:pad.y+dy*25});
    assert.deepEqual((await snapshot()).keys.sort(), [...keys].map(k=>'Key'+k).sort());
  }
  await touch('touchEnd');
  assert.deepEqual((await snapshot()).keys, []);
  pad.x = 88;
  await startPad();
  const sprint = {...pad,y:pad.y-67};
  await touch('touchStart', sprint, look);
  const initial = await snapshot();
  look.x += 50;
  await touch('touchMove', sprint, look);
  await touch('touchStart', sprint, look, flash);
  await page.evaluate(() => qa.step());
  const after = await snapshot();
  assert(after.keys.includes('ShiftLeft') && after.z < initial.z && after.yaw !== initial.yaw);
  assert.equal(after.charges, 4);
  await touch('touchStart', sprint, look, flash, {...flash,id:4,x:flash.x-5}, {...pad,id:5});
  await page.evaluate(() => qa.step());
  assert.equal((await snapshot()).charges, 4);
  assert((await snapshot()).keys.includes('ShiftLeft'));
  await touch('touchCancel');
  assert.deepEqual((await snapshot()).keys, []);
  await startPad();
  await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
  await touch('touchEnd');
  assert.deepEqual((await snapshot()).keys, []);
  await startPad();
  await touch('touchStart', sprint, look, await point('#ds-pause', 3));
  await touch('touchEnd');
  assert.equal((await snapshot()).mode, 'paused');
  assert.deepEqual((await snapshot()).keys, []);
  await tap('#start');
  await startPad();
  await page.evaluate(() => document.dispatchEvent(new Event('dead-signal:pause')));
  assert.deepEqual((await snapshot()).keys, []);
  await touch('touchCancel');
  assert.deepEqual((await snapshot()).keys, []);
  await tap('#start');
  for (const gain of [2,0.5,4]) {
    if (gain !== 2) {
      await tap('#ds-pause');
      await tap('#options');
      await speed.scrollIntoViewIfNeeded();
      const r = await speed.boundingBox();
      await page.touchscreen.tap(r.x + (gain === 4 ? r.width-3 : 3), r.y + r.height/2);
      assert.equal(Number(await speed.inputValue()),gain);
      await tap('#options');
      await tap('#start');
    }
    const before = (await snapshot()).yaw;
    const swipe = {id:2,x:300,y:122};
    await touch('touchStart',swipe);
    for (let x = 10; x <= 170; x += 10) await touch('touchMove',{...swipe,x:300+x});
    await touch('touchEnd');
    await page.evaluate(() => qa.step());
    const degrees = (before - (await snapshot()).yaw) * 180 / Math.PI;
    assert(Math.abs(degrees - 90 * gain) < 2, String(degrees));
    console.log('170 CSS px at',gain,'x:',degrees.toFixed(1),'degrees');
  }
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
  assert(await page.isHidden('#chapterTwo'));
  await page.evaluate(() => { for (let i = 0; i < 280; i++) qa.step(); });
  assert.equal((await snapshot()).mode, 'end');
  await check('#chapterTwo');
  console.log('PASS touch-only puzzles, three carriers and transmit with fixture progression');
  await page.reload();
  await page.waitForSelector('#chapterTwo:visible');
  assert.equal(await speed.inputValue(),'4');
  await tap('#en');
  await tap('#hardcore');
  await tap('#start');
  await page.waitForSelector('#ready[aria-disabled=false]');
  assert(await page.evaluate(async () => (await import('/src/audio.js')).audioReady()));
  await tap('#ready');
  assert.equal((await snapshot()).level, 'hardcore');
  assert.equal(await page.getAttribute('#ds-flash','aria-label'), 'Flash');
  await page.evaluate(() => qa.die());
  await tap('#start');
  assert(await page.isVisible('#broadcast'));
  assert.deepEqual(errors, []);
  console.log('PASS English, Russian, Hardcore audio initialization and restart gate');
} finally {
  await browser.close();
}
