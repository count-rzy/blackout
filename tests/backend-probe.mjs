// Install the candidate only in .qa/gpu. Never serve its files in the release.
import { chromium } from 'playwright-core';
import { serve } from './server.mjs';
import { resolve } from 'node:path';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const server = await serve();
try {
  for (const forceWebGL of [false, true]) {
    const page = await browser.newPage();
    await page.route('**/probe.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }),
    );
    await page.route(/\/three\.[\w.]+\.js$/, (r) =>
      r.fulfill({
        path: resolve('.qa/gpu/node_modules/three/build', new URL(r.request().url()).pathname.slice(1)),
        contentType: 'text/javascript',
      }),
    );
    await page.goto(server.url + '/probe.html');
    console.log(
      await page.evaluate(async (forceWebGL) => {
        const T = await import('/three.webgpu.js');
        const canvas = document.querySelector('canvas');
        const renderer = new T.WebGPURenderer({ canvas, forceWebGL });
        await renderer.init();
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(60, 2, 0.1, 10);
        camera.position.z = 2;
        scene.add(new T.HemisphereLight(0xffffff, 0xaaaaaa, 3));
        const material = new T.MeshStandardMaterial({ color: 0xc97023 });
        let patched = false;
        material.onBeforeCompile = () => {
          patched = true;
        };
        scene.add(new T.Mesh(new T.SphereGeometry(0.6), material));
        renderer.render(scene, camera);
        const target = document.createElement('canvas').getContext('2d');
        target.drawImage(canvas, 0, 0, 300, 150);
        const pixel = [...target.getImageData(150, 75, 1, 1).data];
        const result = {
          revision: T.REVISION,
          forceWebGL,
          backend: renderer.backend.constructor.name,
          patched,
          pixel,
        };
        renderer.dispose();
        return result;
      }, forceWebGL),
    );
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
