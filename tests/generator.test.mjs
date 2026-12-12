import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, nextConfig } from '../src/generator.js';
import { puzzles } from '../src/puzzles.js';
import { switchLanguage, story, t } from '../src/locale.js';

test('2,000 run seeds produce valid times, maintenance cycles and unique wiring solutions', () => {
  const routes = new Map(), cycles = new Set(), codes = new Set();
  let midnight = false;
  for (let seed = 0; seed < 2000; seed++) {
    const c = generate(seed);
    assert.deepEqual(generate(seed), c);
    const minutes = c.times.map(time => {
      assert.match(time, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
      return Number(time.slice(0,2)) * 60 + Number(time.slice(3));
    });
    assert.deepEqual(minutes.map(n => (1440 + n - minutes[0]) % 1440), [0,7,9,14,21]);
    midnight ||= minutes[0] > minutes[4];
    assert.equal(c.code, c.times[0].replace(':',''));
    assert.ok([5,6].includes(c.valves.length));
    assert.equal(new Set(c.valves).size, 2);
    assert.ok(!c.valves.some((v,i,a) => v === a[i+1] && v === a[i+2]));
    routes.set(String(c.routing), c);
    cycles.add(String(c.valves));
    codes.add(c.code);
    const state = puzzles(c);
    const copy = structuredClone(c);
    for (const language of ['en','ru']) {
      switchLanguage(language);
      const stamps = key => story(key,c).match(/\d\d:\d\d/g);
      assert.deepEqual(stamps('log'), c.times.slice(0,3));
      for (const [i,key] of ['tape0','tape1','tape2','you'].entries())
        assert.deepEqual(stamps(key), [c.times[[0,1,3,4][i]]]);
      assert.deepEqual(stamps('incoming'), [c.times[3]]);
      const steps = story('chart', c).split('\n').filter(line => /^\d\./.test(line));
      assert.deepEqual(steps.flatMap(line => {
        const name = ['feed','bleed'].find(s => line.includes(t(s.toUpperCase())));
        return Array(line.endsWith(t('twice')) ? 2 : 1).fill(name);
      }), c.valves);
      const wiring = story('wire', c);
      for (const [i,key] of ['MAST','MONITOR','EARTH'].entries()) {
        const line = wiring.split('\n').find(l => l.includes(t(key)));
        assert.ok(line.startsWith(t(c.routing[i] ? 'connect' : 'isolate')));
      }
    }
    assert.deepEqual(state.config, copy);
    for (const v of c.valves) state.valve(v);
    assert.ok(state.solved[1]);
  }
  assert.ok(midnight && codes.size > 380 && cycles.size >= 20);
  assert.equal(routes.size,6);
  for (const c of routes.values()) {
    let correct = 0;
    for (let n = 0; n < 8; n++) {
      const state = puzzles(c);
      for (let bit = 0; bit < 3; bit++) if (n & (1 << bit)) state.toggle(bit);
      if (state.test()) correct++;
    }
    assert.equal(correct, 1);
  }
});

test('repeat seed avoids duplicating the previous run and never changes it', () => {
  const previous = generate(11);
  const next = nextConfig(previous, 11);
  assert.notDeepEqual(previous, next);
  assert.deepEqual(previous, generate(11));
  assert.deepEqual(nextConfig(previous, 11), next);
});
