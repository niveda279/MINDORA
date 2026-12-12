/**
 * Deterministic demo data for Mindora. All people and numbers are fictional.
 *
 * - 45 students across 5 departments (Design has 3 on purpose, so the admin
 *   view shows small-group suppression working).
 * - About twelve weeks of check-ins with an exam-stress period 3–4 weeks ago.
 * - Historical support cases, created at the time a student's check-ins dipped,
 *   with signals produced by the real engine where the data allowed it.
 * - Demo students: Ananya (one check-in away from a signal), Rahul (an ordinary
 *   request close to the 48 h escalation), Sneha (counselling in progress),
 *   Karthik (mentor follow-up due).
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import {
  User,
  CheckIn,
  Signal,
  Recommendation,
  Consent,
  SupportCase,
  Interaction,
  Appointment,
  ConfidentialNote,
  Settings,
  AuditLog,
  WeeklyReflection,
} from '../src/models/index.js';
import { evaluateBaseline } from '../src/engine/baseline.js';
import { addDays, dayKey, zonedToUtc } from '../src/engine/days.js';
import { LIBRARY } from '../src/services/recommendations.js';
import { caseSummaryTemplate } from '../src/services/ai.js';

export const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'Mindora@2026';
const TZ = 'Asia/Kolkata';

function mulberry32(a) {
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (x) => Math.max(1, Math.min(5, Math.round(x)));

const STUDENT_NAMES = [
  'Aarav Shah', 'Diya Patel', 'Ishaan Reddy', 'Meera Pillai', 'Vivaan Kapoor', 'Anika Joshi', 'Kabir Malhotra',
  'Saanvi Rao', 'Arjun Nair', 'Tara Fernandes', 'Rohan Das', 'Nisha Kulkarni', 'Aditya Bose', 'Priya Menon',
  'Yash Agarwal', 'Zara Khan', 'Dev Chatterjee', 'Riya Sinha', 'Neel Banerjee', 'Kavya Iyer', 'Omar Siddiqui',
  'Leela Krishnan', 'Varun Hegde', 'Pooja Mishra', 'Siddharth Jain', 'Aisha Qureshi', 'Manav Desai',
  'Ira Mukherjee', 'Kiran Thomas', 'Farhan Ali', 'Naina Bhatt', 'Rehan Saxena', 'Tanvi Ghosh', 'Aryan Pandey',
  'Mira Dutta', 'Nikhil Varma', 'Sara George', 'Harsh Tiwari', 'Ananya Sharma', 'Rahul Verma', 'Sneha Kulkarni',
  'Karthik Raman', 'Lakshmi Prasad', 'Ravi Shankar', 'Gauri Naik',
];

const DEPT_PLAN = [
  ['Computer Science', 14],
  ['Electronics', 11],
  ['Mechanical', 9],
  ['Business Studies', 8],
  ['Design', 3],
];

const NOTE_TEXT = [
  'Talked through the week ahead and what feels most urgent. Agreed on two priorities.',
  'Checked in after the meeting. Student is using the study plan and feels more in control.',
  'Short call. Student prefers to meet in person next time.',
  'Discussed workload across modules. Shared the department’s extension process.',
];

function iso(day, hhmm) {
  return zonedToUtc(day, hhmm, TZ);
}

async function saveAt(Model, data, createdAt) {
  const doc = new Model({ ...data, createdAt, updatedAt: createdAt });
  await doc.save({ timestamps: false });
  return doc;
}

export async function seedDatabase({ now = new Date(), log = () => {} } = {}) {
  const rand = mulberry32(2026);
  const today = dayKey(now, TZ);
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await Promise.all(
    [User, CheckIn, Signal, Recommendation, Consent, SupportCase, Interaction, Appointment, ConfidentialNote, Settings, AuditLog, WeeklyReflection].map(
      (M) => M.deleteMany({}),
    ),
  );

  await Settings.create({
    key: 'institution',
    institutionName: 'Mindora University (demo)',
    timezone: TZ,
    escalationHours: 48,
    supportHoursText: 'Counselling Centre staffed Monday to Friday, 9:00 to 17:00. Outside these hours, use the campus duty line or emergency services.',
    emergencyNumber: '112',
    urgentContacts: [
      { name: 'Counselling Centre duty counsellor', role: 'Counselling team', phone: '+91 80 4000 1100', hours: 'Mon–Fri, 9:00–17:00' },
      { name: 'Campus security and duty warden', role: 'Out of hours', phone: '+91 80 4000 1199', hours: 'Every day, 17:00–9:00' },
      { name: 'Tele-MANAS national helpline', role: 'Government helpline', phone: '14416', hours: 'Check current hours' },
    ],
  });

  // ---------- staff ----------
  const mk = (data) => User.create({ ...data, passwordHash: hash });
  const mentors = {
    'Computer Science': await mk({ name: 'Dr. Meera Rao', email: 'meera.rao@mindora.edu', role: 'mentor', department: 'Computer Science', title: 'Faculty Mentor, Computer Science' }),
    Electronics: await mk({ name: 'Prof. Arjun Iyer', email: 'arjun.iyer@mindora.edu', role: 'mentor', department: 'Electronics', title: 'Faculty Mentor, Electronics' }),
    Mechanical: await mk({ name: 'Dr. Kavya Menon', email: 'kavya.menon@mindora.edu', role: 'mentor', department: 'Mechanical', title: 'Faculty Mentor, Mechanical' }),
    'Business Studies': await mk({ name: 'Prof. Sanjay Gupta', email: 'sanjay.gupta@mindora.edu', role: 'mentor', department: 'Business Studies', title: 'Faculty Mentor, Business Studies' }),
  };
  mentors.Design = mentors['Computer Science'];
  const counsellors = [
    await mk({ name: 'Ms. Priya Nair', email: 'priya.nair@mindora.edu', role: 'counsellor', title: 'Lead Counsellor', availability: { days: [1, 2, 3, 4, 5], start: '10:00', end: '16:00', slotMinutes: 45 } }),
    await mk({ name: 'Mr. Daniel Thomas', email: 'daniel.thomas@mindora.edu', role: 'counsellor', title: 'Student Counsellor', availability: { days: [1, 2, 3, 4, 5], start: '09:30', end: '15:30', slotMinutes: 45 } }),
  ];
  await mk({ name: 'Campus Administrator', email: 'admin@mindora.edu', role: 'admin', title: 'Student Wellbeing Office' });

  // ---------- students ----------
  const SPECIAL = { 'Ananya Sharma': 'Computer Science', 'Rahul Verma': 'Electronics', 'Sneha Kulkarni': 'Mechanical', 'Karthik Raman': 'Computer Science' };
  const pool = STUDENT_NAMES.filter((n) => !SPECIAL[n]);
  const students = [];
  for (const [department, count] of DEPT_PLAN) {
    const specials = Object.entries(SPECIAL).filter(([, d]) => d === department).map(([n]) => n);
    const names = [...specials, ...pool.splice(0, count - specials.length)];
    for (const name of names) {
      const email = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@student.mindora.edu`;
      const user = await mk({
        name,
        email,
        role: 'student',
        department,
        year: 1 + Math.floor(rand() * 4),
        mentor: mentors[department]._id,
      });
      students.push(user);
    }
  }
  const byName = (n) => students.find((s) => s.name === n);
  const ananya = byName('Ananya Sharma');
  ananya.year = 2;
  await ananya.save();

  // ---------- check-ins ----------
  const noise = () => (rand() < 0.7 ? 0 : rand() < 0.5 ? -1 : 1);
  const examBump = (offset) => (offset <= -21 && offset >= -30 ? 1 : 0); // 3–4 weeks ago
  const plans = new Map();
  let i = 0;
  for (const s of students) {
    if (SPECIAL[s.name]) continue;
    i += 1;
    const base = {
      mood: 3 + (rand() < 0.6 ? 1 : 0),
      stress: 2 + (rand() < 0.4 ? 1 : 0),
      sleep: 3 + (rand() < 0.6 ? 1 : 0),
      motivation: 3 + (rand() < 0.6 ? 1 : 0),
      energy: 3 + (rand() < 0.5 ? 1 : 0),
    };
    let profile = 'steady';
    if (i % 3 === 0 || i % 5 === 0) profile = 'dip';
    if (i % 13 === 4) profile = 'current';
    const dipStart = -(18 + Math.floor(rand() * 40)); // between 18 and 57 days ago
    plans.set(String(s._id), { base, profile, dipStart, participation: 0.62 + rand() * 0.3 });
  }

  const allRows = new Map();
  for (const s of students) {
    const plan = plans.get(String(s._id));
    if (!plan) continue;
    const rows = [];
    for (let off = -84; off <= -1; off++) {
      if (rand() > plan.participation) continue;
      const day = addDays(today, off);
      let d = { mood: 0, stress: 0, sleep: 0, motivation: 0, energy: 0 };
      if (plan.profile === 'dip' && off >= plan.dipStart && off < plan.dipStart + 8) {
        d = { mood: -1.6, stress: 1.8, sleep: -1.3, motivation: -1.4, energy: -1 };
      }
      if (plan.profile === 'dip' && off >= plan.dipStart + 8) d = { mood: 0.3, stress: -0.2, sleep: 0, motivation: 0.2, energy: 0 };
      if (plan.profile === 'current' && off >= -6) d = { mood: -1.5, stress: 1.8, sleep: -1.4, motivation: -1.5, energy: -1.2 };
      const pressures = [];
      if (examBump(off)) pressures.push('exams');
      if (d.stress > 1 || rand() < 0.15) pressures.push('academic');
      if (rand() < 0.06) pressures.push('personal');
      rows.push({
        student: s._id,
        day,
        mood: clamp(plan.base.mood + d.mood - examBump(off) * 0.5 + noise()),
        stress: clamp(plan.base.stress + d.stress + examBump(off) + noise()),
        sleep: clamp(plan.base.sleep + d.sleep - examBump(off) * 0.5 + noise()),
        motivation: clamp(plan.base.motivation + d.motivation + noise()),
        energy: clamp(plan.base.energy + d.energy + noise()),
        pressures: [...new Set(pressures)],
      });
      // dip students check in more reliably while things are hard
    }
    allRows.set(String(s._id), rows);
  }

  // Ananya: steady baseline, then two harder days with academic pressure. Today's check-in tips it.
  {
    const rows = [];
    const skip = new Set([-33, -29, -26, -24, -19, -16, -12, -9, -5, -4, -2]);
    for (let off = -34; off <= -1; off++) {
      if (skip.has(off)) continue;
      const day = addDays(today, off);
      if (off === -3) {
        rows.push({ student: ananya._id, day, mood: 3, stress: 4, sleep: 2, motivation: 2, energy: 3, pressures: ['academic', 'exams'], reflection: { text: 'Three deadlines in one week. I keep putting off the DBMS project and then lying awake.', mode: 'text' } });
      } else if (off === -1) {
        rows.push({ student: ananya._id, day, mood: 3, stress: 4, sleep: 2, motivation: 2, energy: 4, pressures: ['academic'], reflection: { text: 'Skipped lunch to study. Not sure I am getting anywhere.', mode: 'text' } });
      } else {
        const exam = examBump(off);
        rows.push({
          student: ananya._id,
          day,
          mood: off % 4 === 0 ? 5 : 4,
          stress: 2 + (exam && off % 2 === 0 ? 1 : 0),
          sleep: off % 5 === 0 ? 3 : 4,
          motivation: 4,
          energy: off % 6 === 0 ? 3 : 4,
          pressures: exam ? ['exams'] : [],
        });
      }
    }
    allRows.set(String(ananya._id), rows);
  }

  // Rahul, Sneha, Karthik: steady with a recent dip (their cases are open).
  for (const [name, dipFrom] of [['Rahul Verma', -6], ['Sneha Kulkarni', -12], ['Karthik Raman', -14]]) {
    const s = byName(name);
    const rows = [];
    for (let off = -40; off <= -1; off++) {
      if (off % 3 === 1) continue;
      const day = addDays(today, off);
      const dip = off >= dipFrom;
      rows.push({
        student: s._id,
        day,
        mood: clamp(4 - (dip ? 1.6 : 0) + noise()),
        stress: clamp(2 + (dip ? 2 : 0) + examBump(off)),
        sleep: clamp(4 - (dip ? 1.5 : 0) + noise()),
        motivation: clamp(4 - (dip ? 1.5 : 0)),
        energy: clamp(4 - (dip ? 1 : 0) + noise()),
        pressures: dip ? ['academic'] : [],
      });
    }
    allRows.set(String(s._id), rows);
  }

  for (const rows of allRows.values()) {
    await CheckIn.insertMany(rows.map((r) => ({ ...r, createdAt: iso(r.day, '20:30'), updatedAt: iso(r.day, '20:30') })), { timestamps: false });
  }
  log(`check-ins: ${[...allRows.values()].reduce((a, r) => a + r.length, 0)}`);

  // ---------- historical cases ----------
  const dipStudents = students.filter((s) => plans.get(String(s._id))?.profile === 'dip');
  const outcomes = ['yes', 'yes', 'somewhat', 'yes', 'no', 'yes', 'somewhat', 'yes', 'yes', 'somewhat', 'yes', 'no', 'yes', 'yes', 'somewhat', 'yes', 'yes', 'no', 'yes', 'somewhat'];
  let k = 0;
  for (const s of dipStudents) {
    const plan = plans.get(String(s._id));
    const caseDay = addDays(today, plan.dipStart + 3);
    const type = k % 6 === 5 ? 'urgent' : k % 5 === 1 || k % 5 === 3 ? 'counsellor' : 'mentor';
    const createdAt = iso(caseDay, `${10 + (k % 8)}:15`);
    const rows = allRows.get(String(s._id)).filter((r) => r.day <= caseDay);
    const evaln = evaluateBaseline(rows, caseDay);
    let signal = null;
    if (evaln.status === 'signal' && type !== 'urgent') {
      signal = await saveAt(
        Signal,
        {
          student: s._id,
          status: k % 4 === 0 ? 'confirmed' : 'cleared',
          level: evaln.level,
          needs: evaln.needs,
          indicators: evaln.indicators,
          reasons: evaln.reasons,
          sustainedDistress: evaln.sustainedDistress,
          recommendedAction: evaln.recommendedAction,
          comparison: evaln.comparison,
          dataNote: evaln.dataNote,
          lastEvaluatedAt: createdAt,
        },
        new Date(createdAt.getTime() - 3600000),
      );
    }
    const assignee = type === 'mentor' ? mentors[s.department] : counsellors[k % 2];
    const shared = signal
      ? { signal: { level: signal.level, reasons: signal.reasons, needs: signal.needs, recommendedAction: signal.recommendedAction?.text, comparison: signal.comparison, indicators: signal.indicators.filter((x) => x.flagged) }, pressures: ['academic'] }
      : {};
    const consent =
      type === 'urgent'
        ? null
        : await saveAt(Consent, { student: s._id, recipientRole: type, recipient: assignee._id, fields: { signalSummary: Boolean(signal), scoreTrend: false, pressures: Boolean(signal), message: false }, allowEscalation: true, statement: `I agree to share the early-warning explanation with ${assignee.name}.`, grantedAt: createdAt }, createdAt);

    const contactedAt = new Date(createdAt.getTime() + (type === 'urgent' ? 0.5 : 6 + (k % 5) * 7) * 3600000);
    const resolvedAt = new Date(createdAt.getTime() + (4 + (k % 6)) * 86400000);
    const stillOpen = k % 9 === 7;
    const fb = outcomes[k % outcomes.length];
    const c = await saveAt(
      SupportCase,
      {
        student: s._id,
        type,
        source: type === 'urgent' ? 'urgent' : signal ? 'signal' : 'self',
        priority: type === 'urgent' ? 'urgent' : signal?.level === 'elevated' ? 'high' : 'standard',
        status: stillOpen ? 'In Progress' : 'Resolved',
        assignedTo: assignee._id,
        assignedRole: type === 'mentor' ? 'mentor' : 'counsellor',
        signal: signal?._id,
        consent: consent?._id,
        shared,
        aiSummary: { text: caseSummaryTemplate(shared, type), source: 'template', generatedAt: createdAt },
        contactedAt,
        studentResponse: 'accepted',
        resolvedAt: stillOpen ? undefined : resolvedAt,
        resolutionNote: stillOpen ? undefined : 'Student feels supported; agreed to check in again if things change.',
        feedback: stillOpen ? undefined : { helped: fb, at: new Date(resolvedAt.getTime() + 86400000) },
        followUps: [
          stillOpen
            ? { dueAt: new Date(now.getTime() - 86400000), note: 'Check how the revised plan is going.', createdBy: assignee._id }
            : { dueAt: new Date(contactedAt.getTime() + 3 * 86400000), note: 'Check in after the first week.', createdBy: assignee._id, completedAt: new Date(contactedAt.getTime() + 3 * 86400000), outcome: 'Student reports things are steadier.' },
        ],
        timeline: [
          { at: createdAt, type: type === 'urgent' ? 'urgent' : 'requested', actorRole: 'student', actorName: s.name, text: type === 'urgent' ? 'You asked for help now. The counselling team has been alerted.' : `You asked ${assignee.name} for support.`, visibleToStudent: true },
          { at: contactedAt, type: 'contacted', actorRole: assignee.role, actorName: assignee.name, text: `${assignee.name} made first contact.`, visibleToStudent: true },
          ...(stillOpen ? [] : [{ at: resolvedAt, type: 'resolved', actorRole: assignee.role, actorName: assignee.name, text: `${assignee.name} marked this request as resolved.`, visibleToStudent: true }]),
        ],
      },
      createdAt,
    );
    if (consent) {
      consent.supportCase = c._id;
      await consent.save({ timestamps: false });
    }
    await saveAt(Interaction, { supportCase: c._id, staff: assignee._id, staffRole: assignee.role, kind: type === 'mentor' ? 'meeting' : 'call', summary: NOTE_TEXT[k % NOTE_TEXT.length], occurredAt: contactedAt }, contactedAt);
    if (type !== 'mentor') {
      const apptStart = new Date(contactedAt.getTime() + 86400000);
      await saveAt(Appointment, { student: s._id, counsellor: assignee._id, supportCase: c._id, start: apptStart, end: new Date(apptStart.getTime() + 45 * 60000), mode: 'in-person', status: 'completed' }, contactedAt);
      await saveAt(ConfidentialNote, { supportCase: c._id, student: s._id, counsellor: assignee._id, body: 'Session focused on coping with workload and sleep routine. Agreed on small steps; review next week.' }, apptStart);
    }
    k += 1;
  }
  log(`historical cases: ${k}`);

  // ---------- open demo cases ----------
  const rahul = byName('Rahul Verma');
  const sneha = byName('Sneha Kulkarni');
  const karthik = byName('Karthik Raman');

  // Rahul: ordinary mentor request, 30 h old, nobody has responded (escalates at 48 h).
  {
    const createdAt = new Date(now.getTime() - 30 * 3600000);
    const mentor = mentors.Electronics;
    const consent = await saveAt(Consent, { student: rahul._id, recipientRole: 'mentor', recipient: mentor._id, fields: { signalSummary: false, scoreTrend: true, pressures: true, message: true }, allowEscalation: true, statement: `I agree to share my check-in scores from the last 14 days, what you said was weighing on you, your personal message with ${mentor.name}. If nobody has contacted me within 48 hours, my request may be passed to the counselling team.`, grantedAt: createdAt }, createdAt);
    const trend = allRows.get(String(rahul._id)).filter((r) => r.day >= addDays(today, -13)).map(({ day, mood, stress, sleep, motivation, energy }) => ({ day, mood, stress, sleep, motivation, energy }));
    const shared = { trend, pressures: ['academic'], message: 'Lab reports are piling up and I do not know where to start.' };
    const c = await saveAt(SupportCase, { student: rahul._id, type: 'mentor', source: 'self', priority: 'standard', status: 'New', assignedTo: mentor._id, assignedRole: 'mentor', consent: consent._id, shared, aiSummary: { text: caseSummaryTemplate(shared, 'mentor'), source: 'template', generatedAt: createdAt }, timeline: [{ at: createdAt, type: 'requested', actorRole: 'student', actorName: rahul.name, text: `You asked ${mentor.name} for support and shared your check-in scores from the last 14 days, what you said was weighing on you, your personal message.`, visibleToStudent: true }] }, createdAt);
    consent.supportCase = c._id;
    await consent.save({ timestamps: false });
  }

  // Sneha: counselling in progress, appointment tomorrow.
  {
    const createdAt = new Date(now.getTime() - 5 * 86400000);
    const counsellor = counsellors[0];
    const rows = allRows.get(String(sneha._id)).filter((r) => r.day <= dayKey(createdAt, TZ));
    const ev = evaluateBaseline(rows, dayKey(createdAt, TZ));
    const signal = ev.status === 'signal'
      ? await saveAt(Signal, { student: sneha._id, status: 'active', level: ev.level, needs: ev.needs, indicators: ev.indicators, reasons: ev.reasons, sustainedDistress: ev.sustainedDistress, recommendedAction: ev.recommendedAction, comparison: ev.comparison, dataNote: ev.dataNote, lastEvaluatedAt: createdAt }, createdAt)
      : null;
    const consent = await saveAt(Consent, { student: sneha._id, recipientRole: 'counsellor', recipient: counsellor._id, fields: { signalSummary: Boolean(signal), scoreTrend: false, pressures: true, message: false }, allowEscalation: true, statement: `I agree to share the early-warning explanation, what you said was weighing on you with ${counsellor.name}.`, grantedAt: createdAt }, createdAt);
    const shared = { ...(signal ? { signal: { level: signal.level, reasons: signal.reasons, needs: signal.needs, recommendedAction: signal.recommendedAction?.text, comparison: signal.comparison, indicators: signal.indicators.filter((x) => x.flagged) } } : {}), pressures: ['academic'] };
    const contactedAt = new Date(createdAt.getTime() + 20 * 3600000);
    const c = await saveAt(SupportCase, { student: sneha._id, type: 'counsellor', source: signal ? 'signal' : 'self', priority: signal?.level === 'elevated' ? 'high' : 'standard', status: 'In Progress', assignedTo: counsellor._id, assignedRole: 'counsellor', signal: signal?._id, consent: consent._id, shared, aiSummary: { text: caseSummaryTemplate(shared, 'counsellor'), source: 'template', generatedAt: createdAt }, contactedAt, studentResponse: 'accepted', followUps: [{ dueAt: new Date(now.getTime() + 2 * 86400000), note: 'Review sleep routine after the appointment.', createdBy: counsellor._id }], timeline: [{ at: createdAt, type: 'requested', actorRole: 'student', actorName: sneha.name, text: `You asked ${counsellor.name} for support.`, visibleToStudent: true }, { at: contactedAt, type: 'contacted', actorRole: 'counsellor', actorName: counsellor.name, text: `${counsellor.name} made first contact.`, visibleToStudent: true }] }, createdAt);
    consent.supportCase = c._id;
    await consent.save({ timestamps: false });
    await saveAt(Interaction, { supportCase: c._id, staff: counsellor._id, staffRole: 'counsellor', kind: 'call', summary: 'Introductory call. Student would like an in-person session this week.', occurredAt: contactedAt }, contactedAt);
    await saveAt(ConfidentialNote, { supportCase: c._id, student: sneha._id, counsellor: counsellor._id, body: 'Initial call: student describes difficulty switching off at night during project deadlines. Plan: in-person session, sleep routine and workload pacing.' }, contactedAt);
    let tomorrow = addDays(today, 1);
    while ([0, 6].includes(new Date(`${tomorrow}T00:00:00Z`).getUTCDay())) tomorrow = addDays(tomorrow, 1);
    const start = iso(tomorrow, '11:00');
    await saveAt(Appointment, { student: sneha._id, counsellor: counsellor._id, supportCase: c._id, start, end: new Date(start.getTime() + 45 * 60000), mode: 'in-person', status: 'confirmed' }, contactedAt);
  }

  // Karthik: mentor case in progress with Dr. Meera Rao, follow-up due tomorrow.
  {
    const createdAt = new Date(now.getTime() - 9 * 86400000);
    const mentor = mentors['Computer Science'];
    const consent = await saveAt(Consent, { student: karthik._id, recipientRole: 'mentor', recipient: mentor._id, fields: { signalSummary: false, scoreTrend: true, pressures: true, message: false }, allowEscalation: true, statement: `I agree to share my check-in scores from the last 14 days, what you said was weighing on you with ${mentor.name}.`, grantedAt: createdAt }, createdAt);
    const trend = allRows.get(String(karthik._id)).filter((r) => r.day >= dayKey(new Date(createdAt.getTime() - 13 * 86400000), TZ) && r.day <= dayKey(createdAt, TZ)).map(({ day, mood, stress, sleep, motivation, energy }) => ({ day, mood, stress, sleep, motivation, energy }));
    const shared = { trend, pressures: ['academic'] };
    const contactedAt = new Date(createdAt.getTime() + 26 * 3600000);
    const c = await saveAt(SupportCase, { student: karthik._id, type: 'mentor', source: 'self', priority: 'standard', status: 'In Progress', assignedTo: mentor._id, assignedRole: 'mentor', consent: consent._id, shared, aiSummary: { text: caseSummaryTemplate(shared, 'mentor'), source: 'template', generatedAt: createdAt }, contactedAt, studentResponse: 'accepted', followUps: [{ dueAt: new Date(now.getTime() + 86400000), note: 'Check progress on the revised project timeline.', createdBy: mentor._id }], timeline: [{ at: createdAt, type: 'requested', actorRole: 'student', actorName: karthik.name, text: `You asked ${mentor.name} for support.`, visibleToStudent: true }, { at: contactedAt, type: 'contacted', actorRole: 'mentor', actorName: mentor.name, text: `${mentor.name} made first contact.`, visibleToStudent: true }, { at: new Date(contactedAt.getTime() + 86400000), type: 'interaction', actorRole: 'mentor', actorName: mentor.name, text: `${mentor.name} met with you.`, visibleToStudent: true }] }, createdAt);
    consent.supportCase = c._id;
    await consent.save({ timestamps: false });
    await saveAt(Interaction, { supportCase: c._id, staff: mentor._id, staffRole: 'mentor', kind: 'meeting', summary: 'Met for 20 minutes. Agreed a revised timeline for the capstone milestones and weekly 10-minute check-ins.', occurredAt: new Date(contactedAt.getTime() + 86400000) }, new Date(contactedAt.getTime() + 86400000));
  }

  // ---------- current signals for everyone (real engine, real "now") ----------
  const { evaluateStudent } = await import('../src/services/signals.js');
  let current = 0;
  for (const s of students) {
    const { signal } = await evaluateStudent(s._id, now);
    if (signal) current += 1;
  }
  log(`current signals: ${current}`);

  return {
    students: students.length,
    ananya: ananya._id,
    counsellors: counsellors.map((c) => c._id),
    mentors: Object.values(mentors).map((m) => m._id),
  };
}

export async function dropAll() {
  await mongoose.connection.db.dropDatabase();
}
