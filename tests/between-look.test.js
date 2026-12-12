import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lookAngles } from '../site/between/look.js';

test('drag follows first-person look direction without flipping', () => {
  assert.ok(lookAngles(0, 0, 0, -50).pitch > 0);
  assert.ok(lookAngles(0, 0, 0, 50).pitch < 0);
  assert.ok(lookAngles(0, 0, 50, 0).heading > 0);
  assert.ok(lookAngles(0, 0, -50, 0).heading < 0);
  assert.equal(lookAngles(0, 0, 0, -10000).pitch, .78);
  assert.equal(lookAngles(0, 0, 0, 10000).pitch, -.78);
  assert.deepEqual(lookAngles(1, .2, 0, 0), { heading: 1, pitch: .2 });
  assert.deepEqual(lookAngles(0, 0, 50, -50), { heading: .25, pitch: .2 });
  assert.ok(lookAngles(0, .78, 0, 10).pitch < .78);
});
