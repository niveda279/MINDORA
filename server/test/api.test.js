// End-to-end run of the demo path against the real Express app (in-memory store).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createStore } from '../src/store/jsonStore.js';
import { buildSeed } from '../seed/buildSeed.js';

let server, base;
before(async () => {
  const store = createStore({ initial: buildSeed() });
  server = createApp(store).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const call = async (method, path, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

test('full demo journey', async () => {
  // 1-3. Check-in → nudge with own message
  const ci = await call('POST', '/checkins', { studentId: 'ananya', mood: 'Stressed', category: 'Academic', note: 'Behind on DSA and the quiz is Monday.' });
  assert.equal(ci.status, 201);
  assert.equal(ci.body.warning.triggered, true);
  assert.equal(ci.body.warning.activeCaseId, null);
  assert.ok(ci.body.warning.messageToSelf);

  // consent required
  const noConsent = await call('POST', '/cases', { studentId: 'ananya', category: 'Academic', source: 'nudge' });
  assert.equal(noConsent.status, 400);

  // 4. Consent → case routed to mentor
  const created = await call('POST', '/cases', {
    studentId: 'ananya', category: 'Academic', source: 'nudge', consent: true,
    share: { moodTrend: true, note: true, messageToSelf: false }, preferences: ['Talk in person'],
  });
  assert.equal(created.status, 201);
  const c = created.body;
  assert.equal(c.assignedTo, 'mentor-rao');
  assert.equal(c.priority, 'P3');
  assert.equal(c.summary.source, 'template');
  assert.equal(c.summary.text.split('\n').length, 3);
  assert.equal(c.sharedData.messageToSelf, undefined, 'unshared field must not reach staff');
  assert.match(c.summary.text, /Behind on DSA/);
  assert.match(c.summary.text, /with an academic concern/);

  // nudge is not shown again while a case is active
  const w = await call('GET', '/warning/ananya');
  assert.equal(w.body.activeCaseId, c.id);

  // 5. Mentor sees it
  const list = await call('GET', '/cases?assignedTo=mentor-rao');
  assert.ok(list.body.some((x) => x.id === c.id));

  // 6. Meeting arranged → feedback "a little" keeps it open
  const acted = await call('PATCH', `/cases/${c.id}`, { action: 'schedule' });
  assert.equal(acted.body.feedbackRequested, true);
  assert.ok(acted.body.respondedAt);
  const fb = await call('PATCH', `/cases/${c.id}`, { feedback: 'a-little' });
  assert.equal(fb.body.status, 'assigned');
  assert.equal(fb.body.followUp, true);

  // 7. Simulate 48h → only Rahul's unanswered case escalates
  const sim = await call('POST', '/cases/simulate-escalation');
  assert.deepEqual(sim.body.escalated.map((x) => x.id), ['case_rahul']);

  // 8. Admin totals
  const a = await call('GET', '/analytics');
  assert.equal(a.body.totalRequests, 29);
});

test('"No, I still need support" reopens the case', async () => {
  const created = await call('POST', '/cases', { studentId: 'rahul', category: 'Financial', consent: true, share: {} });
  await call('PATCH', `/cases/${created.body.id}`, { action: 'resolve' });
  const fb = await call('PATCH', `/cases/${created.body.id}`, { feedback: 'no' });
  assert.equal(fb.body.status, 'reopened');
  assert.equal(fb.body.respondedAt, null);
  assert.equal(created.body.assignedRole, 'welfare');
});

test('Help Now creates one P1 case and returns contacts', async () => {
  const first = await call('POST', '/help-now', { studentId: 'ananya' });
  assert.equal(first.status, 201);
  assert.equal(first.body.case.priority, 'P1');
  assert.ok(first.body.contacts.length > 0);
  const again = await call('POST', '/help-now', { studentId: 'ananya' });
  assert.equal(again.body.case.id, first.body.case.id, 'no duplicate within 10 minutes');
});

test('validation', async () => {
  assert.equal((await call('POST', '/checkins', { studentId: 'ananya', mood: 'Meh' })).status, 400);
  assert.equal((await call('POST', '/checkins', { studentId: 'nobody', mood: 'Okay' })).status, 404);
  assert.equal((await call('POST', '/login', { userId: 'rahul' })).status, 401);
  assert.equal((await call('GET', '/cases')).status, 400);
});
