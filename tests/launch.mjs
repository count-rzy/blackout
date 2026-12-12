import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { serve, defaultPort } from './server.mjs';

async function matchesGame(url) {
  // Also recognize the pre-launcher static server, without trusting its title.
  for (const name of ['index.html', 'src/main.js', 'src/menu.js']) {
    const file = await readFile(new URL('../' + name, import.meta.url));
    const response = await fetch(url + name, {
      signal: AbortSignal.timeout(2500), redirect: 'error', cache: 'no-store',
    });
    if (!response.ok) return false;
    let offset = 0;
    for await (const chunk of response.body) {
      if (!file.subarray(offset, offset + chunk.length).equals(chunk)) return false;
      offset += chunk.length;
    }
    if (offset !== file.length) return false;
  }
  return true;
}

function openBrowser(url) {
  // Only the loopback URL built from the numeric listener port reaches START.
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.ComSpec, ['/d', '/c', 'start', url], {
      windowsHide: true, stdio: 'ignore',
    });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(Error('START failed')));
  });
}

export async function launch(port = defaultPort, open = openBrowser) {
  let server;
  try {
    server = await serve(port);
  } catch (error) {
    if (error.code !== 'EADDRINUSE') throw error;
  }
  const url = server ? server.url + '/' : 'http://127.0.0.1:' + port + '/';
  if (!await matchesGame(url).catch(() => false)) {
    await server?.close();
    throw Error(server ? 'Cannot read the game files.' :
      'Port ' + port + ' is busy. Cannot verify DEAD SIGNAL. Close the conflicting service or use npm start -- 5174.');
  }
  console.log(server ? 'Game ready.' : 'Reusing the existing DEAD SIGNAL server.');
  console.log(url);
  try { await open(url); }
  catch { console.log('Open the URL above in your browser.'); }
  return server;
}

if (import.meta.main) {
  try {
    const server = await launch(defaultPort, process.env.DEAD_SIGNAL_NO_BROWSER === '1' ? () => {} : openBrowser);
    if (server) {
      console.log('Keep this window open while playing. Press Enter or Ctrl+C to stop.');
      const input = createInterface({ input: process.stdin });
      input.once('line', () => input.close());
      input.once('SIGINT', () => input.close());
      input.once('close', () => server.close());
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
