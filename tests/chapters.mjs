import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { serve } from './server.mjs';

const server = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [], assets = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', r => { if (r.url().includes('/below/')) assets.push(r.url()); });
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = async () => { throw Error('No native capture'); };
  });
  await page.goto(server.url + '/below.html');
  await page.waitForURL('**/index.html');
  await page.waitForSelector('#start:enabled');
  assert.deepEqual(assets, []);
  assert.ok(await page.isHidden('#chapterTwo'));
  assert.ok(await page.isVisible('#chapterHint'));
  await page.screenshot({ path: '.qa/before-ending.jpg' });
  // Victory itself is tested on both routes by tests/browser.mjs.
  await page.evaluate(async () => {
    (await import('./src/chapters.js')).completeChapterOne();
    localStorage.setItem('relay.belowQuality', '0');
  });
  await page.reload();
  await page.waitForSelector('#chapterTwo:visible');
  await page.screenshot({ path: '.qa/after-ending.jpg' });
  await page.click('#chapterTwo');
  await page.waitForSelector('#quality option', { state: 'attached', timeout: 90000 });
  assert.ok(assets.length > 0);
  await page.click('a');
  await page.waitForSelector('#chapterTwo:visible');
  await page.evaluate(() => localStorage.removeItem('relay.chapterOne.complete'));
  await page.goBack();
  await page.waitForURL('**/index.html');
  await page.waitForSelector('#start:enabled');
  assert.ok(await page.isHidden('#chapterTwo'));
  assert.deepEqual(errors, []);
  console.log('PASS direct lock before assets, persistent unlock, chapter navigation, back after reset');
} finally {
  await browser.close();
  await server.close();
}
