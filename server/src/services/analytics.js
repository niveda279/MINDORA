/**
 * Institutional analytics. Aggregates only: no names, no ids, no reflections,
 * no notes. Every breakdown passes through small-group suppression on the server.
 */
import { CheckIn, Signal, SupportCase, User, Interaction } from '../models/index.js';
import { suppressGroups, safeCount, MIN_GROUP } from '../engine/privacy.js';
import { addDays, weekStart } from '../engine/days.js';

const r1 = (x) => (x === null || x === undefined || Number.isNaN(x) ? null : Math.round(x * 10) / 10);
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export async function institutionAnalytics(today, { rangeDays = 30, now = new Date() } = {}) {
  const from = addDays(today, -(rangeDays - 1));
  const fromDate = new Date(`${from}T00:00:00Z`);

  const students = await User.find({ role: 'student' }).select('_id department').lean();
  const deptOf = new Map(students.map((s) => [String(s._id), s.department || 'Unspecified']));

  // ---------- participation and departments ----------
  const checkins = await CheckIn.find({ day: { $gte: from, $lte: today } })
    .select('student day mood stress sleep motivation energy')
    .lean();
  const participants = new Set(checkins.map((c) => String(c.student)));
  const signals = await Signal.find({ createdAt: { $gte: fromDate } }).select('student').lean();
  const signalled = new Set(signals.map((s) => String(s.student)));

  const deptMap = new Map();
  for (const c of checkins) {
    const d = deptOf.get(String(c.student)) || 'Unspecified';
    if (!deptMap.has(d)) deptMap.set(d, { rows: [], students: new Set() });
    deptMap.get(d).rows.push(c);
    deptMap.get(d).students.add(String(c.student));
  }
  const deptGroups = [...deptMap.entries()].map(([department, g]) => {
    const avg = (k) => r1(g.rows.reduce((a, c) => a + c[k], 0) / g.rows.length);
    const withSignal = [...g.students].filter((s) => signalled.has(s)).length;
    return {
      department,
      n: g.students.size,
      mood: avg('mood'),
      stress: avg('stress'),
      sleep: avg('sleep'),
      motivation: avg('motivation'),
      energy: avg('energy'),
      signalRate: r1((withSignal / g.students.size) * 100),
    };
  });
  const departments = suppressGroups(deptGroups, {
    valueKeys: ['mood', 'stress', 'sleep', 'motivation', 'energy', 'signalRate'],
  }).sort((a, b) => a.department.localeCompare(b.department));

  // ---------- academic stress periods (12 weeks) ----------
  const since12 = addDays(weekStart(today), -77);
  const longRows = await CheckIn.find({ day: { $gte: since12, $lte: today } })
    .select('student day stress mood')
    .lean();
  const weeks = [];
  for (let i = 11; i >= 0; i--) {
    const w = addDays(weekStart(today), -7 * i);
    const rows = longRows.filter((r) => r.day >= w && r.day < addDays(w, 7));
    const n = new Set(rows.map((r) => String(r.student))).size;
    const ok = n >= MIN_GROUP;
    weeks.push({
      week: w,
      n: ok ? n : n === 0 ? 0 : null,
      stress: ok ? r1(rows.reduce((a, r) => a + r.stress, 0) / rows.length) : null,
      mood: ok ? r1(rows.reduce((a, r) => a + r.mood, 0) / rows.length) : null,
      suppressed: !ok && n > 0,
    });
  }
  const visible = weeks.filter((w) => w.stress !== null);
  const meanStress = visible.length ? visible.reduce((a, w) => a + w.stress, 0) / visible.length : null;
  for (const w of weeks) w.peak = w.stress !== null && meanStress !== null && w.stress >= meanStress + 0.3;

  // ---------- support cases ----------
  const cases = await SupportCase.find({ createdAt: { $gte: fromDate } })
    .select('student type status priority createdAt contactedAt resolvedAt escalation feedback followUps assignedTo assignedRole')
    .lean();
  const allOpen = await SupportCase.find({ status: { $ne: 'Resolved' } })
    .select('status createdAt escalation followUps assignedTo assignedRole priority')
    .lean();

  const byType = ['mentor', 'counsellor', 'urgent'].map((type) => ({
    type,
    n: cases.filter((c) => c.type === type).length,
  }));
  const volumesByType = suppressGroups(byType);

  const volumeWeeks = [];
  for (let i = 7; i >= 0; i--) {
    const w = addDays(weekStart(today), -7 * i);
    const n = cases.filter((c) => {
      const d = c.createdAt.toISOString().slice(0, 10);
      return d >= w && d < addDays(w, 7);
    }).length;
    volumeWeeks.push({ week: w, requests: safeCount(n), suppressed: safeCount(n) === null });
  }

  const resolved = cases.filter((c) => c.status === 'Resolved');
  const contactHours = cases
    .filter((c) => c.contactedAt)
    .map((c) => (new Date(c.contactedAt) - new Date(c.createdAt)) / 3600000);
  const resolveDays = resolved
    .filter((c) => c.resolvedAt)
    .map((c) => (new Date(c.resolvedAt) - new Date(c.createdAt)) / 86400000);
  const resolution = {
    total: safeCount(cases.length),
    resolved: safeCount(resolved.length),
    rate: cases.length >= MIN_GROUP ? r1((resolved.length / cases.length) * 100) : null,
    medianHoursToContact: contactHours.length >= MIN_GROUP ? r1(median(contactHours)) : null,
    medianDaysToResolve: resolveDays.length >= MIN_GROUP ? r1(median(resolveDays)) : null,
    byType: suppressGroups(
      ['mentor', 'counsellor', 'urgent'].map((type) => {
        const t = cases.filter((c) => c.type === type);
        const res = t.filter((c) => c.status === 'Resolved').length;
        return { type, n: t.length, rate: t.length ? r1((res / t.length) * 100) : null };
      }),
      { valueKeys: ['rate'] },
    ),
  };

  // ---------- workload ----------
  const staff = await User.find({ role: { $in: ['mentor', 'counsellor'] }, active: true })
    .select('name role title')
    .lean();
  const workload = staff.map((s) => {
    const mine = allOpen.filter((c) => String(c.assignedTo) === String(s._id));
    const dueFollowUps = mine.reduce(
      (a, c) => a + (c.followUps || []).filter((f) => !f.completedAt && new Date(f.dueAt) <= now).length,
      0,
    );
    return {
      name: s.name,
      role: s.role,
      title: s.title,
      openCases: safeCount(mine.length),
      dueFollowUps: safeCount(dueFollowUps),
    };
  });
  const roleTotals = ['mentor', 'counsellor'].map((role) => ({
    role,
    openCases: safeCount(allOpen.filter((c) => c.assignedRole === role && c.assignedTo).length),
  }));
  const unassignedUrgent = allOpen.filter((c) => c.priority === 'urgent' && !c.assignedTo).length;

  // ---------- effectiveness ----------
  const withFeedback = await SupportCase.find({ 'feedback.helped': { $ne: null }, 'feedback.at': { $gte: fromDate } })
    .select('feedback')
    .lean();
  const fb = ['yes', 'somewhat', 'no'].map((answer) => ({
    answer,
    n: withFeedback.filter((c) => c.feedback.helped === answer).length,
  }));
  const feedback = suppressGroups(fb);
  const helpedTotal = withFeedback.length;
  const helpedRate =
    helpedTotal >= MIN_GROUP
      ? r1((withFeedback.filter((c) => c.feedback.helped !== 'no').length / helpedTotal) * 100)
      : null;

  const moodShift = await averageMoodShift(cases.filter((c) => c.contactedAt));

  // ---------- unresolved ----------
  const ageDays = allOpen.map((c) => (now - new Date(c.createdAt)) / 86400000);
  const overdueFollowUps = allOpen.reduce(
    (a, c) => a + (c.followUps || []).filter((f) => !f.completedAt && new Date(f.dueAt) < now).length,
    0,
  );
  const unresolved = {
    total: safeCount(allOpen.length),
    byStatus: suppressGroups(
      ['New', 'Contacted', 'In Progress'].map((status) => ({
        status,
        n: allOpen.filter((c) => c.status === status).length,
      })),
    ),
    escalated: safeCount(allOpen.filter((c) => c.escalation?.escalated).length),
    overdueFollowUps: safeCount(overdueFollowUps),
    unassignedUrgent, // operational: must be visible even when small, carries no student detail
    medianAgeDays: allOpen.length >= MIN_GROUP ? r1(median(ageDays)) : null,
  };

  const interactions = await Interaction.countDocuments({ occurredAt: { $gte: fromDate } });

  return {
    range: { from, to: today, days: rangeDays },
    minGroupSize: MIN_GROUP,
    overview: {
      participants: safeCount(participants.size),
      checkIns: safeCount(checkins.length),
      studentsRegistered: safeCount(students.length),
      studentsWithSignal: safeCount([...participants].filter((s) => signalled.has(s)).length),
      interactions: safeCount(interactions),
    },
    departments,
    stressPeriods: weeks,
    support: { byType: volumesByType, weekly: volumeWeeks, total: safeCount(cases.length) },
    resolution,
    workload: { staff: workload, roleTotals },
    effectiveness: { feedback, responses: safeCount(helpedTotal), helpedRate, moodShift },
    unresolved,
  };
}

async function averageMoodShift(cases) {
  const shifts = [];
  for (const c of cases) {
    const iso = (d) => new Date(d).toISOString().slice(0, 10);
    const start = iso(c.createdAt);
    const contact = iso(c.contactedAt);
    const rows = await CheckIn.find({
      student: c.student,
      day: { $gte: addDays(start, -7), $lt: addDays(contact, 21) },
    })
      .select('day mood')
      .lean();
    const before = rows.filter((r) => r.day < start);
    const after = rows.filter((r) => r.day >= addDays(contact, 7));
    if (before.length >= 2 && after.length >= 3) {
      const avg = (xs) => xs.reduce((a, r) => a + r.mood, 0) / xs.length;
      shifts.push(avg(after) - avg(before));
    }
  }
  return {
    cases: safeCount(shifts.length),
    averageChange: shifts.length >= MIN_GROUP ? r1(shifts.reduce((a, b) => a + b, 0) / shifts.length) : null,
  };
}
