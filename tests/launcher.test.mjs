import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch } from './launch.mjs';
import { defaultPort } from './server.mjs';

test('one browser request after readiness, verified reuse, owner-only shutdown', async () => {
  assert.equal(defaultPort, 5173);
  const opened = [];
  const open = url => opened.push(url);
  const owner = await launch(0, open);
  try {
    const shared = await launch(Number(new URL(owner.url).port), open);
    assert.equal(shared, undefined);
    assert.deepEqual(opened, [owner.url + '/', owner.url + '/']);
    assert.equal((await fetch(owner.url + '/tests/driver.js')).status, 404);
  } finally { await owner.close(); }
  await assert.rejects(fetch(owner.url));
});

test('unrelated listener survives a conflict and is never opened', async () => {
  const foreign = createServer((req,res) => res.end('<title>DEAD SIGNAL</title>'));
  await new Promise(resolve => foreign.listen(0, '127.0.0.1', resolve));
  let opened = false;
  try {
    await assert.rejects(launch(foreign.address().port, () => opened = true), /busy/);
    assert.ok(foreign.listening && !opened);
  } finally { foreign.close(); }
});

test('Windows launcher from a path with spaces, repeat launch and missing Node', {
  skip: process.platform !== 'win32',
}, () => {
  mkdirSync('.qa', { recursive: true });
  const root = mkdtempSync(resolve('.qa/DEAD SIGNAL '));
  try {
    for (const file of ['START_DEAD_SIGNAL.cmd', 'tests/server.mjs', 'tests/launch.mjs',
      'index.html', 'src/main.js', 'src/menu.js']) cpSync(file, join(root, file));
    const run = path => spawnSync(process.env.ComSpec, ['/d', '/c', 'call', join(root, 'START_DEAD_SIGNAL.cmd')], {
      windowsHide: true, encoding: 'utf8', timeout: 12000, input: '\r\n',
      env: { ...process.env, Path: path, DEAD_SIGNAL_NO_BROWSER: '1' },
    });
    const missing = run(join(process.env.SystemRoot, 'System32'));
    assert.match(missing.stdout, /Node.js was not found/);
    assert.equal(missing.status, 1);
    let owned = false;
    for (let i = 0; i < 2; i++) {
      const started = run(process.env.Path);
      assert.equal(started.status, 0, started.stderr + started.stdout);
      assert.match(started.stdout, /127\.0\.0\.1:5173\//);
      if (i === 0) owned = started.stdout.includes('Game ready.');
      if (owned) assert.match(started.stdout, /Game ready\./);
    }
  } finally { rmSync(root, { recursive: true }); }
});
