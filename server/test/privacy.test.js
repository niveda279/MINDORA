import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suppressGroups, safeCount } from '../src/engine/privacy.js';

test('groups of 1-4 are hidden; 0 and 5+ are shown', () => {
  assert.equal(safeCount(0), 0);
  assert.equal(safeCount(3), null);
  assert.equal(safeCount(5), 5);
});

test('primary suppression hides small groups and their values', () => {
  const out = suppressGroups(
    [{ d: 'A', n: 12, mood: 3.4 }, { d: 'B', n: 3, mood: 2.1 }, { d: 'C', n: 4, mood: 4.0 }],
    { valueKeys: ['mood'] },
  );
  assert.deepEqual(out.map((g) => g.suppressed), [false, true, true]);
  assert.equal(out[1].mood, null);
  assert.equal(out[1].n, null);
});

test('complementary suppression: a single hidden cell cannot be recovered from the total', () => {
  const out = suppressGroups([{ d: 'A', n: 20 }, { d: 'B', n: 8 }, { d: 'C', n: 3 }]);
  const hidden = out.filter((g) => g.suppressed).map((g) => g.d);
  assert.deepEqual(hidden.sort(), ['B', 'C']);
  assert.equal(out.find((g) => g.d === 'B').suppressionReason, 'complementary');
});

test('zero-count cells never trigger complementary suppression', () => {
  const out = suppressGroups([{ d: 'A', n: 9 }, { d: 'B', n: 0 }]);
  assert.equal(out.filter((g) => g.suppressed).length, 0);
});
