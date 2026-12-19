import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { clear, ground, use } from '../below/route.js';

test('Local Chapter II assets match the CC0 inventory', async () => {
  const root = new URL('../below/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('manifest.json', root)));
  assert.equal(Object.keys(manifest).length, 58);
  for (const [name, entry] of Object.entries(manifest)) {
    const bytes = await readFile(new URL('assets/' + name, root));
    assert.equal(bytes.length, entry.bytes, name);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, name);
  }
});

test('Interlock refuses early, stale and duplicate actions including archive replay', () => {
  const state = { phase: 0 };
  for (const [id, event] of ['note', 'power', 'door', 'signal'].entries()) {
    for (const other of [0, 1, 2, 3].filter((value) => value !== id)) {
      assert.equal(use(state, other), 'blocked');
      assert.equal(state.phase, id);
    }
    assert.equal(use(state, id), event);
    assert.equal(use(state, id), 'blocked');
  }
  assert.equal(state.phase, 4);
});

test('Descent, service aisle, closed gate, cabinets, racks and perimeter', () => {
  for (let i = -170; i <= 430; i++) {
    const z = i / 10;
    assert.ok(clear(0, z, true));
    assert.ok(Math.abs(ground(z) - ground(z + 0.1)) < 0.016);
    assert.equal(clear(7, z, true), false);
  }
  for (let i = -70; i <= 70; i++) assert.equal(clear(i / 10, 0, false), false);
  for (const [x, z] of [
    [5, 13],
    [-2.6, 31.8],
    [2.55, 1],
    [-3.6, -13],
    [0, -18],
    [0, 46],
  ]) {
    assert.equal(clear(x, z, true), false);
  }
});
