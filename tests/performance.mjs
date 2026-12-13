import { session } from './session.mjs';

// Keep the real RAF, renderer and simulation. Sample the forest approach,
// including one defense, with one warm-up second excluded.
await session(async page => {
  const result = await page.evaluate(async () => {
    document.querySelector('#start').click();
    const gl = document.querySelector('#view').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const frames = [];
    return new Promise(resolve => {
      let previous, start, walking = false, fired = false;
      function sample(now) {
        start ??= now;
        if (now - start > 1000) {
          if (!walking) {
            document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
            walking = true;
          }
          const { age, mode } = window.readFrame();
          if (!fired && age > 1.1) {
            document.dispatchEvent(new MouseEvent('mousedown', { button: 2 }));
            document.dispatchEvent(new MouseEvent('mouseup', { button: 2 }));
            fired = true;
          }
          if (previous) frames.push(now - previous);
          previous = now;
          if (now - start > 11000) {
            frames.sort((a,b) => a - b);
            resolve({ gpu, count: frames.length,
              fps: frames.length * 1000 / frames.reduce((a,b) => a + b),
              p95: frames[Math.ceil(frames.length * 0.95) - 1], fired, mode });
            return;
          }
        }
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
  });
  console.log(result);
  if (!result.fired || result.mode !== 'play') throw Error('Incomplete approach');
}, source => source
  .replace('director(cue, Math.random, difficulty)', 'director(cue, () => 0.2, difficulty)')
  .replace('  frame(previous);',
  '  window.readFrame = () => ({ age: attacks.active?.age, mode }); frame(previous);'));
