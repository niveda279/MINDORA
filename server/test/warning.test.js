import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateWarning } from '../src/rules/warning.js';
import { buildSeed } from '../seed/buildSeed.js';

const DAY = 86400000;
const NOW = Date.UTC(2026, 11, 12, 10);
const ck = (mood, daysAgo, extra = {}) => ({ mood, createdAt: new Date(NOW - daysAgo * DAY).toISOString(), ...extra });

test('fewer than 3 check-ins: no baseline, no trigger', () => {
  const w = evaluateWarning([ck('Not good', 1), ck('Stressed', 0)], { now: NOW });
  assert.equal(w.triggered, false);
  assert.equal(w.baseline, null);
});

test('demo seed alone does not trigger; a live "Stressed" check-in does (float-safe)', () => {
  const seed = buildSeed(NOW).checkins.filter((c) => c.studentId === 'ananya');
  const before = evaluateWarning(seed, { now: NOW });
  assert.equal(before.triggered, false);

  const after = evaluateWarning([...seed, ck('Stressed', 0)], { now: NOW });
  assert.equal(after.triggered, true);
  assert.equal(after.reasons[0].code, 'ABOVE_BASELINE');
  assert.equal(after.suggestedPriority, 'P3');
  assert.equal(after.baselineLabel, 'Okay');
  assert.equal(after.recentLabel, 'Stressed');
  assert.match(after.messageToSelf, /first year/);
});

test('rise of less than 1 point does not trigger', () => {
  const w = evaluateWarning([ck('Okay', 6), ck('Okay', 5), ck('Okay', 4), ck('Stressed', 1), ck('Okay', 0)], { now: NOW });
  assert.equal(w.triggered, false);
});

test('Overwhelmed/Not good twice within 7 days triggers P2', () => {
  const w = evaluateWarning([ck('Overwhelmed', 5), ck('Okay', 3), ck('Not good', 0)], { now: NOW });
  assert.equal(w.triggered, true);
  assert.ok(w.reasons.some((r) => r.code === 'HEAVY_TWICE_7D'));
  assert.equal(w.suggestedPriority, 'P2');
});

test('heavy moods more than 7 days apart do not trigger rule B', () => {
  const w = evaluateWarning([ck('Overwhelmed', 9), ck('Not good', 0)], { now: NOW });
  assert.equal(w.triggered, false);
});

test('unknown mood throws', () => {
  assert.throws(() => evaluateWarning([ck('Meh', 0)]));
});
