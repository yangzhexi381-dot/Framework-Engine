import test from 'node:test';
import assert from 'node:assert/strict';
import { guide, sequence, step, track, passages } from '../site/between/endless/narrative.js';
test('Journey preserves local punctuation, line breaks and text without cutting out passages', () => {
  const text = '\n' + '甲。\n乙？\n“丙！”\n'.repeat(50) + '甲'.repeat(93) + '\n';
  assert.equal(passages(text).join(''), text);
  assert.deepEqual(sequence(1, text), passages(text));
  assert.equal(sequence(1, ''), guide[0]);
});
test('Every chapter and beat is reachable in order and reversible, including interlude', () => {
  assert.equal(guide.length, 12);
  const all = guide.flatMap((rows, i) => rows.map((_, j) => [i + 1, j]));
  for (const dir of [-1, 1]) {
    all.forEach(([n, i], k) => {
      const [next, j] = step(n, i, guide[n - 1].length, dir);
      assert.deepEqual([next, j === -1 ? guide[next - 1].length - 1 : j], all[k + dir] ?? all[k]);
    });
  }
});
test('Shared theatre and alley tracks join without a camera jump', () => {
  for (const n of [1, 2, 3, 4, 5, 7]) assert.equal(track(n, 1), track(n + 1, 0));
  assert.equal(track(7, 0), track(12, 0));
  assert.ok(track(12, 1) < -27);
});
