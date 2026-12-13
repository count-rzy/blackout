// Inspect the debuggable WebView on the isolated CI emulator via adb forward.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';

let target;
for (let i = 0; i < 30 && !target; i++) {
  const pages = await fetch('http://127.0.0.1:9222/json/list').then(r => r.json()).catch(() => []);
  target = pages.find(p => p.url.startsWith('https://localhost/'));
  if (!target) await delay(1000);
}
assert(target, 'offline Capacitor page missing');
const socket = new WebSocket(target.webSocketDebuggerUrl);
await once(socket, 'open');
let id = 0;
async function send(method, params) {
  socket.send(JSON.stringify({ id: ++id, method, params }));
  while (true) {
    const [message] = await once(socket, 'message', { signal: AbortSignal.timeout(30000) });
    const response = JSON.parse(message.data);
    if (response.id !== id) continue;
    assert(!response.error, JSON.stringify(response.error));
    return response.result;
  }
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true });
  assert(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function wait(expression) {
  for (let i = 0; i < 60; i++) {
    if (await evaluate(expression)) return;
    await delay(500);
  }
  console.log(await evaluate('document.body.innerText'));
  throw Error(expression);
}
async function tap(selector) {
  const point = await evaluate(`(() => {
    const r = document.querySelector('${selector}').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
try {
  await wait('document.querySelector("#start:enabled") && !document.hidden && innerWidth > innerHeight');
  console.log(await evaluate('[navigator.userAgent, innerWidth, innerHeight, screen.width, screen.height, document.body.innerText]'));
  await wait('!document.querySelector("#menu").hidden');
  if (process.argv[2] === 'resume') await wait('document.querySelector("#modes").hidden');
  await tap('#start');
  await wait('!document.querySelector("#ds-controls").hidden');
  const cells = 'document.querySelector("#battery output").textContent';
  if (process.argv[2] === 'start') {
    assert.equal(await evaluate(cells), '▮▮▮▮▮');
    await wait('document.querySelector("#ds-sensitivity").value === "2"');
    const [x,y] = await evaluate('[innerWidth * .21, innerHeight * .66]');
    const touch = (type, touchPoints) => send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{x,y}]);
    await touch('touchMove', [{x,y:y-64}]);
    await wait('!document.querySelector("#ds-ring").hidden');
    await delay(350);
    await touch('touchEnd', []);
    await wait('document.querySelector("#ds-ring").hidden');
    await tap('#ds-flash');
  }
  await wait(cells + ' === "▮▮▮▮▯"');
  console.log('PASS offline Android landscape, touch and charges', process.argv[2]);
} finally {
  socket.close();
}
