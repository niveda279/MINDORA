import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBaseline, RULES } from '../src/engine/baseline.js';
import { addDays, zonedToUtc, dayKey, weekStart } from '../src/engine/days.js';

const TODAY = '2026-12-12';
const usual = { mood: 4, stress: 2, sleep: 4, motivation: 4, energy: 4, pressures: [] };

function series({ baselineDays = 14, recent = [], baseline = usual }) {
  const rows = [];
  for (let i = 0; i < baselineDays; i++) rows.push({ day: addDays(TODAY, -(7 + i)), ...baseline });
  recent.forEach((r, i) => rows.push({ day: addDays(TODAY, -i), ...usual, ...r }));
  return rows;
}

test('builds a baseline before comparing', () => {
  const r = evaluateBaseline(series({ baselineDays: 3, recent: [{ stress: 5 }, { stress: 5 }, { stress: 5 }] }), TODAY);
  assert.equal(r.status, 'building-baseline');
  assert.equal(r.reasons.length, 0);
});

test('needs at least 3 recent check-ins; missing days are not distress', () => {
  const r = evaluateBaseline(series({ recent: [{ stress: 5, mood: 1 }, { stress: 5, mood: 1 }] }), TODAY);
  assert.equal(r.status, 'insufficient-recent');
  assert.match(r.dataNote, /not counted as a sign of distress/);
});

test('a single bad day does not trigger a signal', () => {
  const r = evaluateBaseline(series({ recent: [{ stress: 5, mood: 1, sleep: 1 }, {}, {}, {}] }), TODAY);
  assert.equal(r.status, 'no-signal');
});

test('a persistent change against the personal baseline triggers an explained signal', () => {
  const r = evaluateBaseline(
    series({ recent: [{ stress: 4, pressures: ['academic'] }, { stress: 4, pressures: ['exams'] }, { stress: 5, pressures: ['academic'] }] }),
    TODAY,
  );
  assert.equal(r.status, 'signal');
  assert.deepEqual(r.flagged, ['stress']);
  assert.ok(r.needs.includes('academic'));
  assert.equal(r.recommendedAction.type, 'mentor');
  assert.match(r.reasons[0], /Stress averaged 4\.3 .* up from your usual 2\.0/);
  assert.equal(r.comparison.recentCount, 3);
  assert.equal(r.comparison.baselineCount, 14);
});

test('compares students only with themselves: a usually-stressed student at their norm is fine', () => {
  const r = evaluateBaseline(series({ baseline: { ...usual, stress: 4 }, recent: [{ stress: 4 }, { stress: 4 }, { stress: 4 }] }), TODAY);
  assert.equal(r.status, 'no-signal');
});

test('mood and stress both worse -> distress need, counsellor recommended, elevated', () => {
  const bad = { mood: 2, stress: 4 };
  const r = evaluateBaseline(series({ recent: [bad, bad, bad, bad] }), TODAY);
  assert.equal(r.status, 'signal');
  assert.equal(r.level, 'elevated');
  assert.ok(r.needs.includes('distress'));
  assert.equal(r.recommendedAction.type, 'counsellor');
});

test('sustained very low mood with high stress is noticed even without a baseline', () => {
  const r = evaluateBaseline(series({ baselineDays: 0, recent: [{ mood: 1, stress: 5 }, { mood: 2, stress: 4 }, { mood: 1, stress: 5 }] }), TODAY);
  assert.equal(r.status, 'signal');
  assert.equal(r.sustainedDistress, true);
});

test('sleep and motivation needs map correctly', () => {
  const r = evaluateBaseline(series({ recent: [{ sleep: 2, motivation: 2 }, { sleep: 2, motivation: 3 }, { sleep: 2, motivation: 2 }] }), TODAY);
  assert.equal(r.status, 'signal');
  assert.ok(r.needs.includes('sleep'));
  assert.ok(r.needs.includes('motivation'));
  assert.equal(r.recommendedAction.type, 'self-help');
});

test('rules are exposed for transparency', () => {
  assert.equal(RULES.minBaseline, 5);
  assert.equal(RULES.recentDays, 7);
});

test('day helpers handle time zones', () => {
  assert.equal(zonedToUtc('2026-12-14', '11:00', 'Asia/Kolkata').toISOString(), '2026-12-14T05:30:00.000Z');
  assert.equal(dayKey(new Date('2026-12-11T20:00:00Z'), 'Asia/Kolkata'), '2026-12-12');
  assert.equal(weekStart('2026-12-12'), '2026-12-07');
});
