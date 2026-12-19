import test from 'node:test';
import assert from 'node:assert/strict';
import { path } from '../below/navigation.js';
import { clear, stations, visible } from '../below/route.js';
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
