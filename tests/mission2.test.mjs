import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, act, goal, checkpoint, saves, valid } from '../below/mission.js';
for (const level of ['easy', 'hardcore'])
  for (const feed of ['drain', 'lift'])
    for (const reverse of [false, true])
      test([level, feed, reverse].join(' '), () => {
        const s = fresh(level);
        assert.equal(act(s, 8), 'silent');
        assert.equal(act(s, 2), 'feed');
        assert.equal(act(s, 1, feed), 'blocked');
        const steps = [
          () => {
            for (const d of '312') act(s, 4, d);
          },
          () => {
            for (const c of '++++!') act(s, 5, c);
          },
        ];
        if (reverse) steps.reverse();
        steps.forEach((f) => f());
        assert.equal(goal(s), 'feed');
        act(s, 1, feed);
        if (feed === 'lift') act(s, 2);
        assert.equal(goal(s), 'record');
        act(s, 7);
        for (const d of '0517') act(s, 6, d);
        assert.equal(goal(s), 'archive');
        assert.equal(checkpoint(s, 'security'), 'G');
        for (const d of '+++++!') act(s, 3, d);
        assert.equal(goal(s), 'exit');
        assert.equal(act(s, 8), 'end');
      });
test('slots survive corruption, missing storage and cross-mode reads', () => {
  const store = new Map(),
    db = saves({ getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) });
  const s = fresh();
  assert.ok(db.write(s, 'A'));
  s.mill = true;
  assert.ok(db.write(s, 'C'));
  assert.equal(db.read('easy').point, 'C');
  assert.ok(!db.read('hardcore'));
  store.set('relay.below.v2.easy.0', '{');
  assert.equal(db.read('easy').point, 'A');
  assert.ok(!saves(null).write(s, 'C'));
  assert.ok(!valid({}, 'easy'));
});
test('mistakes have different cost', () => {
  for (const mode of ['easy', 'hardcore']) {
    const s = fresh(mode);
    act(s, 4, '3');
    assert.equal(act(s, 4, '2'), 'fault');
    assert.equal(s.circuit, mode === 'easy' ? '3' : '');
    assert.equal(checkpoint(s, 'pump'), mode === 'easy' ? 'D' : null);
  }
});
