import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { connectDb, disconnectDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { setAiProvider } from '../src/services/ai.js';
import { seedDatabase, DEMO_PASSWORD } from '../seed/buildSeed.js';
import { SupportCase, CheckIn } from '../src/models/index.js';

let server;
let base;

function client() {
  let cookie = '';
  const call = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    return { status: res.status, body: json, raw: text };
  };
  return {
    get: (p) => call('GET', p),
    post: (p, b = {}) => call('POST', p, b),
    patch: (p, b = {}) => call('PATCH', p, b),
    put: (p, b = {}) => call('PUT', p, b),
    async login(email) {
      const r = await call('POST', '/api/auth/login', { email, password: DEMO_PASSWORD });
      assert.equal(r.status, 200, `login ${email}: ${r.raw}`);
      return r.body.user;
    },
  };
}

before(async () => {
  process.env.AUTH_RATE_LIMIT = '1000';
  await connectDb({ inMemory: true });
  setAiProvider(async () => null);
  await seedDatabase({ now: new Date() });
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await disconnectDb();
});

const ANANYA = 'ananya.sharma@student.mindora.edu';
const MEERA = 'meera.rao@mindora.edu';
const ARJUN = 'arjun.iyer@mindora.edu';
const PRIYA = 'priya.nair@mindora.edu';
const DANIEL = 'daniel.thomas@mindora.edu';
const ADMIN = 'admin@mindora.edu';

const state = {};

test('public: support info and engine preview need no login', async () => {
  const c = client();
  const info = await c.get('/api/public/support-info');
  assert.equal(info.status, 200);
  assert.ok(info.body.urgentContacts.length >= 1);
  const prev = await c.post('/api/public/engine-preview', {
    usual: { mood: 4, stress: 2, sleep: 4, motivation: 4, energy: 4 },
    recent: { mood: 4, stress: 5, sleep: 4, motivation: 4, energy: 4 },
    recentDays: 4,
    academic: true,
  });
  assert.equal(prev.status, 200);
  assert.equal(prev.body.status, 'signal');
  const one = await c.post('/api/public/engine-preview', {
    usual: { mood: 4, stress: 2, sleep: 4, motivation: 4, energy: 4 },
    recent: { mood: 4, stress: 5, sleep: 4, motivation: 4, energy: 4 },
    recentDays: 1,
  });
  assert.equal(one.body.status, 'insufficient-recent');
});

test('registration creates students only, with a mentor; weak passwords rejected', async () => {
  const c = client();
  const weak = await c.post('/api/auth/register', { name: 'Test', email: 't1@x.edu', password: 'short', department: 'Design', year: 1 });
  assert.equal(weak.status, 400);
  const r = await c.post('/api/auth/register', { name: 'New Student', email: 'new@x.edu', password: 'goodpass123', department: 'Design', year: 1, role: 'admin' });
  assert.equal(r.status, 201, r.raw);
  assert.equal(r.body.user.role, 'student');
  const me = await c.get('/api/auth/me');
  assert.equal(me.body.user.email, 'new@x.edu');
  const support = await c.get('/api/student/support');
  assert.ok(support.body.mentor, 'mentor auto-assigned');
  const ins = await c.get('/api/student/insights');
  assert.equal(ins.body.evaluation.status, 'insufficient-recent');
  const dup = await c.post('/api/auth/register', { name: 'Again', email: 'new@x.edu', password: 'goodpass123', department: 'Design', year: 1 });
  assert.equal(dup.status, 409);
  const bad = await client().post('/api/auth/login', { email: 'new@x.edu', password: 'wrongpass1' });
  assert.equal(bad.status, 401);
});

test('unauthenticated and wrong-role requests are refused', async () => {
  const anon = client();
  assert.equal((await anon.get('/api/student/checkins')).status, 401);
  const s = client();
  await s.login(ANANYA);
  assert.equal((await s.get('/api/staff/cases')).status, 403);
  assert.equal((await s.get('/api/admin/analytics')).status, 403);
  const m = client();
  await m.login(MEERA);
  assert.equal((await m.get('/api/student/checkins')).status, 403);
  assert.equal((await m.get('/api/admin/staff')).status, 403);
  const a = client();
  await a.login(ADMIN);
  assert.equal((await a.get('/api/staff/cases')).status, 403);
});

test('journey: check-in -> explained signal -> recommendations', async () => {
  const s = client();
  await s.login(ANANYA);
  const before = await s.get('/api/student/insights');
  assert.equal(before.body.evaluation.status, 'no-signal', 'two harder days alongside a normal one: not yet persistent');

  const r = await s.post('/api/student/checkins', {
    mood: 3, stress: 4, sleep: 2, motivation: 2, energy: 3,
    pressures: ['academic'],
    reflection: { text: 'PRIVATE-REFLECTION-MARKER worried about the DBMS project', mode: 'text' },
  });
  assert.equal(r.status, 201, r.raw);
  assert.equal(r.body.evaluation.status, 'signal');
  assert.ok(r.body.evaluation.reasons.length >= 1);
  assert.ok(r.body.evaluation.needs.includes('academic'));
  assert.ok(r.body.signal);
  assert.ok(r.body.recommendations.length >= 1);
  assert.ok(!r.raw.includes('PRIVATE-REFLECTION-MARKER'), 'reflection not echoed in evaluation');

  // One check-in per day: resubmitting updates today's entry.
  const again = await s.post('/api/student/checkins', { mood: 3, stress: 4, sleep: 2, motivation: 2, energy: 3, pressures: ['academic'] });
  assert.equal(again.status, 201);
  const today = await s.get('/api/student/checkins/today');
  assert.match(today.body.checkIn.reflection.text, /PRIVATE-REFLECTION-MARKER/, 'reflection kept when not resubmitted');

  const journal = await s.get('/api/student/journal');
  assert.ok(journal.body.entries.some((e) => e.text.includes('PRIVATE-REFLECTION-MARKER')));

  const recs = await s.get('/api/student/recommendations');
  const sleep = recs.body.recommendations.find((x) => x.need === 'sleep');
  assert.ok(sleep);
  const resp = await s.post(`/api/student/recommendations/${sleep._id}/respond`, { decision: 'accepted' });
  assert.equal(resp.body.recommendation.status, 'accepted');
  state.academicRec = recs.body.recommendations.find((x) => x.need === 'academic');
});

test('journey: consent -> mentor case; reflections never reach staff', async () => {
  const s = client();
  await s.login(ANANYA);
  const noConsent = await s.post('/api/student/cases', { type: 'mentor', share: {}, consentConfirmed: false });
  assert.equal(noConsent.status, 400);
  const r = await s.post('/api/student/cases', {
    type: 'mentor',
    recommendationId: state.academicRec?._id,
    share: { signalSummary: true, scoreTrend: false, pressures: true, message: true },
    message: 'Could we talk about my project deadlines?',
    allowEscalation: true,
    consentConfirmed: true,
  });
  assert.equal(r.status, 201, r.raw);
  assert.equal(r.body.assignedTo.name, 'Dr. Meera Rao');
  state.caseId = r.body.caseId;
  const dup = await s.post('/api/student/cases', { type: 'mentor', share: {}, consentConfirmed: true });
  assert.equal(dup.status, 409);

  const m = client();
  await m.login(MEERA);
  const list = await m.get('/api/staff/cases');
  assert.ok(list.body.cases.some((c) => c.id === state.caseId));
  const detail = await m.get(`/api/staff/cases/${state.caseId}`);
  assert.equal(detail.status, 200);
  assert.ok(detail.body.case.shared.signal.reasons.length >= 1);
  assert.equal(detail.body.case.shared.trend.length, 0, 'score trend was not consented');
  assert.ok(!detail.raw.includes('PRIVATE-REFLECTION-MARKER'), 'mentor never sees reflections');
  assert.ok(detail.body.case.aiSummary.text);
  assert.equal((await m.get(`/api/staff/cases/${state.caseId}/notes`)).status, 403, 'mentors cannot read counsellor notes');

  const other = client();
  await other.login(ARJUN);
  assert.equal((await other.get(`/api/staff/cases/${state.caseId}`)).status, 404, 'other mentors cannot open it');
});

test('journey: intervention, follow-up, resolution and "did it help?"', async () => {
  const m = client();
  await m.login(MEERA);
  const i = await m.post(`/api/staff/cases/${state.caseId}/interactions`, { kind: 'meeting', summary: 'Met and planned the week.' });
  assert.equal(i.status, 201);
  const fu = await m.post(`/api/staff/cases/${state.caseId}/followups`, { dueAt: new Date(Date.now() + 2 * 86400000).toISOString(), note: 'Check plan' });
  assert.equal(fu.status, 201);
  const resp = await m.post(`/api/staff/cases/${state.caseId}/response`, { studentResponse: 'accepted' });
  assert.equal(resp.status, 200);
  const review = await m.post(`/api/staff/cases/${state.caseId}/signal-review`, { decision: 'confirmed', note: 'Matches conversation' });
  assert.equal(review.status, 200);
  let d = await m.get(`/api/staff/cases/${state.caseId}`);
  assert.equal(d.body.case.status, 'In Progress');
  assert.ok(d.body.case.contactedAt);
  const fid = d.body.case.followUps[0]._id;
  assert.equal((await m.patch(`/api/staff/cases/${state.caseId}/followups/${fid}`, { outcome: 'Plan is working' })).status, 200);
  assert.equal((await m.patch(`/api/staff/cases/${state.caseId}/status`, { status: 'Resolved', note: 'Feeling more in control' })).status, 200);

  const s = client();
  await s.login(ANANYA);
  const fb = await s.post(`/api/student/cases/${state.caseId}/feedback`, { helped: 'no' });
  assert.equal(fb.status, 200);
  const cases = await s.get('/api/student/cases');
  const mine = cases.body.cases.find((c) => c.id === state.caseId);
  assert.equal(mine.status, 'In Progress', '"No" reopens the case');
  assert.ok(mine.timeline.length >= 5);
  assert.ok(!JSON.stringify(mine).includes('Met and planned the week'), 'staff interaction notes stay with staff');

  await m.patch(`/api/staff/cases/${state.caseId}/status`, { status: 'Resolved' });
  await s.post(`/api/student/cases/${state.caseId}/feedback`, { helped: 'yes' });
  const after = await s.get('/api/student/cases');
  assert.equal(after.body.cases.find((c) => c.id === state.caseId).status, 'Resolved');

  const trends = await s.get('/api/student/trends');
  assert.equal(trends.status, 200);
  assert.equal(trends.body.daily.length, 30);
  assert.ok(trends.body.milestones.length >= 1);
});

test('urgent help works with the AI failing, and reaches every counsellor at once', async () => {
  setAiProvider(async () => {
    throw new Error('AI down');
  });
  const s = client();
  await s.login(ANANYA);
  const r = await s.post('/api/student/urgent', { message: 'I need to talk to someone today', phone: '+91 90000 00000', canTalkNow: true });
  assert.equal(r.status, 201, r.raw);
  assert.ok(r.body.urgentContacts.length >= 1);
  assert.ok(r.body.emergencyNumber);
  const dup = await s.post('/api/student/urgent', {});
  assert.equal(dup.body.duplicate, true);
  state.urgentId = r.body.caseId;

  for (const email of [PRIYA, DANIEL]) {
    const c = client();
    await c.login(email);
    const list = await c.get('/api/staff/cases');
    const u = list.body.cases.find((x) => x.id === state.urgentId);
    assert.ok(u, `${email} sees the urgent case`);
    assert.equal(u.priority, 'urgent');
    assert.equal(list.body.cases[0].priority, 'urgent', 'urgent cases sort first');
  }
  const m = client();
  await m.login(MEERA);
  assert.equal((await m.get(`/api/staff/cases/${state.urgentId}`)).status, 404);

  const p = client();
  await p.login(PRIYA);
  const claim = await p.post(`/api/staff/cases/${state.urgentId}/interactions`, { kind: 'call', summary: 'Called the student straight away.' });
  assert.equal(claim.status, 201);
  const note = await p.post(`/api/staff/cases/${state.urgentId}/notes`, { body: 'CONFIDENTIAL-NOTE-MARKER spoke at length' });
  assert.equal(note.status, 201);
  const notes = await p.get(`/api/staff/cases/${state.urgentId}/notes`);
  assert.equal(notes.body.notes.length, 1);
  const d = client();
  await d.login(DANIEL);
  assert.equal((await d.get(`/api/staff/cases/${state.urgentId}`)).status, 404, 'once claimed, only the claiming counsellor has it');
  const sc = await s.get('/api/student/cases');
  assert.ok(!sc.raw.includes('CONFIDENTIAL-NOTE-MARKER'), 'students never see counsellor notes');
  setAiProvider(async () => null);
});

test('48-hour escalation: ordinary cases escalate, urgent ones never wait', async () => {
  const a = client();
  await a.login(ADMIN);
  const arjun = client();
  await arjun.login(ARJUN);
  const beforeList = await arjun.get('/api/staff/cases');
  const rahulCase = beforeList.body.cases.find((c) => c.student.name === 'Rahul Verma');
  assert.ok(rahulCase && rahulCase.status === 'New' && rahulCase.escalationDueAt);

  const none = await a.post('/api/admin/escalation/run', { simulateHours: 0 });
  assert.equal(none.body.escalated.length, 0);
  const r = await a.post('/api/admin/escalation/run', { simulateHours: 24 });
  assert.equal(r.status, 200);
  assert.ok(r.body.escalated.some((e) => e.id === rahulCase.id));

  const afterList = await arjun.get('/api/staff/cases');
  assert.ok(!afterList.body.cases.some((c) => c.id === rahulCase.id), 'moved away from the unresponsive mentor');
  const doc = await SupportCase.findById(rahulCase.id);
  assert.equal(doc.assignedRole, 'counsellor');
  assert.equal(doc.escalation.escalated, true);
  const urgent = await SupportCase.find({ priority: 'urgent' });
  assert.ok(urgent.every((c) => !c.escalation?.auto), 'urgent cases are excluded from the 48 h rule');
});

test('counsellor appointment booking through consent; slot is then taken', async () => {
  const s = client();
  await s.login('sara.george@student.mindora.edu').catch(() => null);
  const support = await s.get('/api/student/support');
  const counsellor = support.body.counsellors[0];
  const slots = await s.get(`/api/student/appointments/slots?counsellorId=${counsellor.id}`);
  assert.equal(slots.status, 200);
  const slot = slots.body.days[0].slots[0];
  const r = await s.post('/api/student/cases', {
    type: 'counsellor',
    share: { signalSummary: false, scoreTrend: false, pressures: false, message: false },
    consentConfirmed: true,
    appointment: { counsellorId: counsellor.id, start: slot.start, mode: 'video' },
  });
  assert.equal(r.status, 201, r.raw);
  const again = await s.get(`/api/student/appointments/slots?counsellorId=${counsellor.id}`);
  assert.ok(!again.body.days.flatMap((d) => d.slots).some((x) => x.start === slot.start));
  const appts = await s.get('/api/student/appointments');
  assert.equal(appts.body.appointments[0].status, 'requested');

  const w = await s.post(`/api/student/cases/${r.body.caseId}/withdraw`);
  assert.equal(w.status, 200);
  const doc = await SupportCase.findById(r.body.caseId).populate('consent');
  assert.ok(doc.consent.revokedAt, 'consent revoked');
  assert.equal(doc.status, 'Resolved');
});

test('admin analytics: aggregates only, small groups suppressed, nothing personal', async () => {
  const a = client();
  await a.login(ADMIN);
  const r = await a.get('/api/admin/analytics');
  assert.equal(r.status, 200);
  const design = r.body.departments.find((d) => d.department === 'Design');
  assert.equal(design.suppressed, true);
  assert.equal(design.mood, null);
  assert.equal(r.body.departments.filter((d) => d.suppressed).length >= 2, true, 'complementary suppression applied');
  for (const forbidden of ['Ananya', 'Rahul', '@student.mindora.edu', 'PRIVATE-REFLECTION-MARKER', 'CONFIDENTIAL-NOTE-MARKER', 'DBMS']) {
    assert.ok(!r.raw.includes(forbidden), `analytics must not contain ${forbidden}`);
  }
  const audit = await a.get('/api/admin/audit');
  assert.ok(audit.body.entries.some((e) => e.action === 'case.view'));
  assert.ok(!audit.raw.includes('Ananya'), 'audit hides student names');
  assert.ok(!audit.raw.includes('CONFIDENTIAL-NOTE-MARKER'));

  const settings = await a.get('/api/admin/settings');
  const upd = await a.put('/api/admin/settings', { ...pick(settings.body.settings), escalationHours: 24 });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.settings.escalationHours, 24);

  const staff = await a.post('/api/admin/staff', { name: 'New Mentor', email: 'nm@mindora.edu', role: 'mentor', department: 'Design', password: 'longpassword1' });
  assert.equal(staff.status, 201);
  const login = client();
  const lr = await login.post('/api/auth/login', { email: 'nm@mindora.edu', password: 'longpassword1' });
  assert.equal(lr.body.user.role, 'mentor');
  await a.patch(`/api/admin/staff/${staff.body.user.id}`, { active: false });
  const blocked = await client().post('/api/auth/login', { email: 'nm@mindora.edu', password: 'longpassword1' });
  assert.equal(blocked.status, 401);
});

function pick(s) {
  return {
    institutionName: s.institutionName,
    escalationHours: s.escalationHours,
    supportHoursText: s.supportHoursText,
    emergencyNumber: s.emergencyNumber,
    urgentContacts: s.urgentContacts.map(({ name, role, phone, hours }) => ({ name, role, phone, hours })),
  };
}

test('weekly reflection: AI text used when safe, template when unsafe or unavailable', async () => {
  const s = client();
  await s.login(ANANYA);
  setAiProvider(async () => 'You kept checking in this week, which is a real strength. Sleep was the hardest part. Try a fixed wind-down time.');
  let r = await s.post('/api/student/reflection/weekly');
  assert.equal(r.body.reflection.source, 'ai');
  setAiProvider(async () => 'These scores suggest depression and you should be diagnosed by a professional.');
  r = await s.post('/api/student/reflection/weekly');
  assert.equal(r.body.reflection.source, 'template', 'diagnostic language is rejected');
  setAiProvider(async () => null);
  r = await s.post('/api/student/reflection/weekly');
  assert.equal(r.body.reflection.source, 'template');
});

test('data persists in MongoDB', async () => {
  const n = await CheckIn.countDocuments();
  assert.ok(n > 1000);
  const s = client();
  await s.login(ANANYA);
  const c = await s.get('/api/student/cases');
  assert.ok(c.body.cases.length >= 2);
});
