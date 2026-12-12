import { chromium, firefox } from 'playwright-core';
import { serve } from './server.mjs';
import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

export async function session(test, instrument, original = false) {
  const channel = process.env.BROWSER || 'chrome';
  const browser = channel === 'firefox' ?
    await firefox.launch({ headless: true, firefoxUserPrefs: { 'webgl.force-enabled': true } }) :
    await chromium.launch({ headless: true, channel, args: ['--enable-unsafe-swiftshader'] });
  const server = await serve();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    page.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
    await mkdir('.qa', { recursive: true });
    // Never request native capture, even headless. Model the asynchronous
    // change/error events and send relative movement only to the document.
    await page.addInitScript(() => {
      let locked = null;
      Object.defineProperty(document, 'pointerLockElement', { get: () => locked });
      const change = value => {
        locked = value;
        queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
      };
      Element.prototype.requestPointerLock = async function () {
        if (window.denyLock) throw Error('denied');
        change(this);
      };
      document.exitPointerLock = () => change(null);
    });
    await page.route('**/src/*.js', async route => {
      const file = new URL(route.request().url()).pathname.slice(1);
      let body = original ? execFileSync('git', ['show', '086fb61:' + file], { encoding: 'utf8' }) :
        await (await route.fetch()).text();
      if (file === 'src/main.js') body = instrument(body.replaceAll('\r\n', '\n'));
      await route.fulfill({ body, contentType: 'text/javascript' });
    });
    console.log(channel, browser.version());
    await page.goto(server.url);
    await page.waitForSelector('#start:enabled', { timeout: 15000 });
    await test(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
}
