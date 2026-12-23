import test from 'node:test';
import assert from 'node:assert/strict';
import { path, guidance, line } from '../below/navigation.js';
import { clear, stations, visible } from '../below/route.js';
test('guidance follows open passages and targets the front of equipment', () => {
  for (const [p, id, flags] of [
    [{ x: 0, z: 43 }, 4, {}],
    [{ x: 0, z: 4 }, 7, { drain: true }],
    [{ x: 0, z: 4 }, 7, { gate: true }],
    [{ x: 18, z: -32 }, 6, { gate: true }],
  ]) {
    const guide = guidance(p, id, flags);
    assert.ok(guide && !guide.near && line(p, guide, flags));
    const [x, , z] = stations[id];
    assert.ok(guidance({ x, z: z + 1.4 }, id, flags).near);
  }
  assert.equal(guidance({ x: 0, z: 4 }, 7, {}), null);
});
test('both entrances, sealed sectors and both archive exits', () => {
  const spawn = { x: 0, z: 43 };
  for (const [flags, ids] of [
    [{}, [0, 1, 2, 4, 5, 8, 9, 10]],
    [{ gate: true }, [6, 7, 11, 12]],
    [{ drain: true }, [6, 7, 11, 12]],
    [{ gate: true, access: true }, [3]],
    [{ drain: true, access: true }, [3]],
  ]) {
    for (const i of ids) {
      const [x, , z] = stations[i];
      assert.ok(path(spawn, { x, z: z + 1.4 }, flags).length, 'station ' + i);
    }
  }
  assert.equal(path(spawn, { x: 0, z: -16 }, {}).length, 0);
  assert.equal(path(spawn, { x: 0, z: -16 }, { gate: true }).length, 0);
  assert.ok(!visible({ x: 0, z: 2 }, { x: 0, z: -3 }, {}));
  assert.ok(!clear(6.5, 16, {}));
  assert.ok(clear(6.5, 24, {}));
});
