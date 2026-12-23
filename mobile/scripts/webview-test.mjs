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
    // The first shader compilation on the software GPU can stall DevTools
    // longer than a normal frame. Preserve which command timed out.
    const [message] = await once(socket, 'message', { signal: AbortSignal.timeout(150000) })
      .catch(error => { throw new Error('CDP timeout: ' + method + ' ' + JSON.stringify(params), { cause: error }); });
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
async function wait(expression, attempts = 180) {
  for (let i = 0; i < attempts; i++) {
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
  if (process.argv[2] === 'resume') {
    // Disposable emulator only. The real victory trigger is tested in the
    // browser journeys. Here seed just the completion marker via CDP.
    await tap('#ds-pause');
    await wait('!document.querySelector("#menu").hidden');
    assert.equal(await evaluate('localStorage.getItem("relay.chapterOne.complete")'), null);
    await evaluate('localStorage.setItem("relay.chapterOne.complete","1")');
    await send('Page.navigate', { url: 'https://localhost/index.html' });
    await wait('document.querySelector("#chapterTwo:not([hidden])") !== null');
    console.log('Chapter II visible in menu after reload');
    await evaluate('document.querySelector("#chapterTwo").scrollIntoView({block:"center"})');
    await tap('#chapterTwo');
    await wait('location.pathname === "/below.html" && !!document.getElementById("world")');
    console.log('Chapter II page loaded, waiting for WebGL and controls');
    await wait('!!document.querySelector("#start:enabled")', 300);
    console.log(await evaluate('document.body.innerText'));
    assert.ok(await evaluate('!!document.querySelector("#quality option")'));
    await evaluate('document.querySelector("#start").scrollIntoView({block:"center"})');
    await tap('#start');
    await wait('!document.querySelector("#touch").hidden');
    console.log('Chapter II started, touch controls enabled');
    await evaluate('if (!document.getElementById("skip").hidden) document.getElementById("skip").click()');
    await wait('!document.querySelector("#actions").hidden');
    await tap('#crouch');
    await wait('document.querySelector("#crouch").getAttribute("aria-pressed") === "true"');
    await tap('#pauseTouch');
    await wait('!document.querySelector("main").hidden');
    console.log('PASS offline Chapter II WebView launch, crouch and pause with completion fixture');
  }
} finally {
  socket.close();
}
