import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import {
  CheckIn,
  Signal,
  Recommendation,
  Consent,
  SupportCase,
  Appointment,
  User,
  WeeklyReflection,
  PRESSURES,
  getSettings,
} from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, assertId, HttpError } from '../middleware/validate.js';
import { evaluateBaseline, METRICS } from '../engine/baseline.js';
import { addDays, weekStart, formatWhen } from '../engine/days.js';
import { evaluateStudent, loadEngineInput, todayKey } from '../services/signals.js';
import { audit } from '../services/audit.js';
import { caseSummary, caseSummaryTemplate, weeklyReflection } from '../services/ai.js';
import { leastLoadedCounsellor, timelineEntry } from '../services/cases.js';
import { listSlots, assertBookable } from '../services/appointments.js';
import { studentTrends, average } from '../services/trends.js';
import { pickMentor } from '../services/users.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

const level = z.number().int().min(1).max(5);
const OPEN = { $ne: 'Resolved' };

// ---------------------------------------------------------------- check-ins

const checkInSchema = z.object({
  mood: level,
  stress: level,
  sleep: level,
  motivation: level,
  energy: level,
  pressures: z.array(z.enum(PRESSURES)).max(PRESSURES.length).default([]),
  reflection: z
    .object({ text: z.string().trim().max(2000), mode: z.enum(['text', 'voice']).default('text') })
    .optional(),
});

function publicEvaluation(result) {
  return {
    status: result.status,
    summary: result.summary,
    level: result.level,
    needs: result.needs,
    reasons: result.reasons,
    indicators: result.indicators,
    recommendedAction: result.recommendedAction,
    comparison: result.comparison,
    dataNote: result.dataNote,
    sustainedDistress: result.sustainedDistress,
    rules: result.rules,
  };
}

router.post('/checkins', validate(checkInSchema), async (req, res) => {
  const today = await todayKey();
  const { reflection, ...scores } = req.body;
  const update = { ...scores };
  if (reflection?.text) update.reflection = reflection;
  const checkIn = await CheckIn.findOneAndUpdate(
    { student: req.user._id, day: today },
    { $set: update, $setOnInsert: { student: req.user._id, day: today } },
    { upsert: true, new: true },
  );
  const { result, signal } = await evaluateStudent(req.user._id);
  const recommendations = signal
    ? await Recommendation.find({ signal: signal._id }).sort({ createdAt: 1 }).lean()
    : [];
  res.status(201).json({
    checkIn: { id: checkIn._id, day: checkIn.day, ...scores },
    evaluation: publicEvaluation(result),
    signal,
    recommendations,
  });
});

router.get('/checkins/today', async (req, res) => {
  const today = await todayKey();
  const c = await CheckIn.findOne({ student: req.user._id, day: today }).select('+reflection').lean();
  res.json({ today, checkIn: c });
});

router.get('/checkins', async (req, res) => {
  const days = Math.min(Number(req.query.days) || 35, 180);
  const today = await todayKey();
  const list = await CheckIn.find({ student: req.user._id, day: { $gte: addDays(today, -(days - 1)) } })
    .sort({ day: 1 })
    .lean();
  res.json({ today, checkIns: list });
});

// Private reflections: only ever returned to their author.
router.get('/journal', async (req, res) => {
  const list = await CheckIn.find({ student: req.user._id, 'reflection.text': { $exists: true, $ne: '' } })
    .select('+reflection day mood')
    .sort({ day: -1 })
    .limit(60)
    .lean();
  res.json({ entries: list.map((c) => ({ id: c._id, day: c.day, mood: c.mood, ...c.reflection })) });
});

router.delete('/journal/:id', async (req, res) => {
  assertId(req.params.id);
  const r = await CheckIn.updateOne({ _id: req.params.id, student: req.user._id }, { $unset: { reflection: 1 } });
  if (!r.matchedCount) throw new HttpError(404, 'Not found.');
  res.json({ ok: true });
});

// ---------------------------------------------------------------- early warning

router.get('/insights', async (req, res) => {
  const today = await todayKey();
  const input = await loadEngineInput(req.user._id, today);
  const result = evaluateBaseline(input, today);
  const signals = await Signal.find({ student: req.user._id }).sort({ createdAt: -1 }).limit(10).lean();
  const current = signals.find((s) => ['active', 'confirmed'].includes(s.status)) || null;
  res.json({
    today,
    evaluation: publicEvaluation(result),
    current,
    history: signals,
    series: input.map((c) => ({
      day: c.day,
      mood: c.mood,
      stress: c.stress,
      sleep: c.sleep,
      motivation: c.motivation,
      energy: c.energy,
    })),
    metrics: METRICS,
  });
});

router.get('/recommendations', async (req, res) => {
  const list = await Recommendation.find({ student: req.user._id }).sort({ createdAt: -1 }).limit(20).lean();
  res.json({ recommendations: list });
});

router.post(
  '/recommendations/:id/respond',
  validate(z.object({ decision: z.enum(['accepted', 'declined']) })),
  async (req, res) => {
    assertId(req.params.id);
    const rec = await Recommendation.findOne({ _id: req.params.id, student: req.user._id });
    if (!rec) throw new HttpError(404, 'Not found.');
    rec.status = req.body.decision;
    rec.respondedAt = new Date();
    await rec.save();
    await audit(req, `recommendation.${req.body.decision}`, { targetType: 'Recommendation', targetId: rec._id });
    res.json({ recommendation: rec });
  },
);

// ---------------------------------------------------------------- support overview

router.get('/support', async (req, res) => {
  const settings = await getSettings();
  let mentor = req.user.mentor ? await User.findById(req.user.mentor).select('name title department email active') : null;
  if (mentor && !mentor.active) mentor = null;
  const counsellors = await User.find({ role: 'counsellor', active: true }).select('name title').lean();
  res.json({
    mentor: mentor && { id: mentor._id, name: mentor.name, title: mentor.title, department: mentor.department, email: mentor.email },
    counsellors: counsellors.map((c) => ({ id: c._id, name: c.name, title: c.title })),
    escalationHours: settings.escalationHours,
    supportHoursText: settings.supportHoursText,
  });
});

// ---------------------------------------------------------------- consent + support request

const shareSchema = z.object({
  signalSummary: z.boolean().default(false),
  scoreTrend: z.boolean().default(false),
  pressures: z.boolean().default(false),
  message: z.boolean().default(false),
});

const requestSchema = z.object({
  type: z.enum(['mentor', 'counsellor']),
  recommendationId: z.string().optional(),
  share: shareSchema,
  message: z.string().trim().max(1000).optional(),
  allowEscalation: z.boolean().default(true),
  consentConfirmed: z.literal(true, { message: 'please confirm what will be shared' }),
  appointment: z
    .object({ counsellorId: z.string(), start: z.iso.datetime(), mode: z.enum(['in-person', 'video', 'phone']) })
    .optional(),
});

const FIELD_LABELS = {
  signalSummary: 'the early-warning explanation',
  scoreTrend: 'your check-in scores from the last 14 days',
  pressures: 'what you said was weighing on you',
  message: 'your personal message',
};

export function consentStatement(recipientName, share, allowEscalation, hours) {
  const shared = Object.keys(FIELD_LABELS).filter((k) => share[k]).map((k) => FIELD_LABELS[k]);
  return (
    `I agree to share ${shared.length ? shared.join(', ') : 'only my name and that I asked for support'} with ${recipientName}. ` +
    'My private reflections and journal entries are not shared. ' +
    (allowEscalation
      ? `If nobody has contacted me within ${hours} hours, my request may be passed to the counselling team.`
      : 'My request will not be passed to anyone else without asking me first.')
  );
}

router.post('/cases', validate(requestSchema), async (req, res) => {
  const { type, share, message, allowEscalation, appointment, recommendationId } = req.body;
  const settings = await getSettings();
  const student = req.user;

  const existing = await SupportCase.findOne({ student: student._id, type, status: OPEN });
  if (existing) {
    return res.status(409).json({ error: 'You already have an open request of this kind.', caseId: existing._id });
  }

  let recipient;
  let apptEnd;
  if (type === 'mentor') {
    let mentor = student.mentor ? await User.findOne({ _id: student.mentor, active: true }) : null;
    if (!mentor) {
      const id = await pickMentor(student.department);
      if (id) {
        student.mentor = id;
        await student.save();
        mentor = await User.findById(id);
      }
    }
    if (!mentor) throw new HttpError(400, 'No faculty mentor is available yet. Please request counsellor support instead.');
    recipient = mentor;
  } else if (appointment) {
    const ok = await assertBookable(assertId(appointment.counsellorId), appointment.start, { timeZone: settings.timezone });
    recipient = ok.counsellor;
    apptEnd = ok.end;
  } else {
    recipient = await leastLoadedCounsellor();
    if (!recipient) throw new HttpError(400, 'No counsellor is available right now. Please use "I need help now" if it is urgent.');
  }

  const today = await todayKey();
  const signal = await Signal.findOne({ student: student._id, status: { $in: ['active', 'confirmed'] } }).sort({ createdAt: -1 });
  const shared = {};
  if (share.signalSummary && signal) {
    shared.signal = {
      level: signal.level,
      reasons: signal.reasons,
      needs: signal.needs,
      recommendedAction: signal.recommendedAction?.text,
      comparison: signal.comparison,
      indicators: signal.indicators.filter((i) => i.flagged),
    };
  }
  if (share.scoreTrend) {
    shared.trend = await CheckIn.find({ student: student._id, day: { $gte: addDays(today, -13) } })
      .select('-_id day mood stress sleep motivation energy')
      .sort({ day: 1 })
      .lean();
  }
  if (share.pressures) {
    const recent = await CheckIn.find({ student: student._id, day: { $gte: addDays(today, -6) } }).select('pressures').lean();
    shared.pressures = [...new Set(recent.flatMap((c) => c.pressures))];
  }
  if (share.message && message) shared.message = message;

  const consent = await Consent.create({
    student: student._id,
    recipientRole: type,
    recipient: recipient._id,
    fields: share,
    allowEscalation,
    statement: consentStatement(recipient.name, share, allowEscalation, settings.escalationHours),
  });

  const priority = signal?.level === 'elevated' || signal?.sustainedDistress ? 'high' : 'standard';
  const sharedList = Object.keys(FIELD_LABELS).filter((k) => share[k]).map((k) => FIELD_LABELS[k]);
  const supportCase = await SupportCase.create({
    student: student._id,
    type,
    source: signal ? 'signal' : appointment ? 'appointment' : 'self',
    priority,
    assignedTo: recipient._id,
    assignedRole: type,
    signal: signal?._id,
    consent: consent._id,
    shared,
    aiSummary: { text: caseSummaryTemplate(shared, type), source: 'template', generatedAt: new Date() },
    timeline: [
      timelineEntry(
        student,
        'requested',
        `You asked ${recipient.name} for support and shared ${sharedList.length ? sharedList.join(', ') : 'only your name'}.`,
      ),
    ],
  });
  consent.supportCase = supportCase._id;
  await consent.save();

  if (appointment) {
    const appt = await Appointment.create({
      student: student._id,
      counsellor: recipient._id,
      supportCase: supportCase._id,
      start: new Date(appointment.start),
      end: apptEnd,
      mode: appointment.mode,
      status: 'requested',
    });
    supportCase.timeline.push(timelineEntry(student, 'appointment', `Appointment requested for ${formatWhen(appt.start, settings.timezone)}.`));
    await supportCase.save();
  }

  if (recommendationId) {
    await Recommendation.updateOne(
      { _id: assertId(recommendationId), student: student._id },
      { status: 'accepted', respondedAt: new Date() },
    );
  }

  await audit(req, 'consent.grant', {
    targetType: 'Consent',
    targetId: consent._id,
    meta: { recipientRole: type, fields: Object.keys(share).filter((k) => share[k]), allowEscalation },
  });
  await audit(req, 'case.create', { targetType: 'SupportCase', targetId: supportCase._id, meta: { type, priority } });

  // The AI summary is prepared in the background; the template is already stored.
  caseSummary(shared, type)
    .then((s) => (s.source === 'ai' ? SupportCase.updateOne({ _id: supportCase._id }, { aiSummary: { ...s, generatedAt: new Date() } }) : null))
    .catch(() => {});

  res.status(201).json({ caseId: supportCase._id, assignedTo: { name: recipient.name, title: recipient.title } });
});

function studentCaseView(c) {
  return {
    id: c._id,
    type: c.type,
    source: c.source,
    priority: c.priority,
    status: c.status,
    createdAt: c.createdAt,
    contactedAt: c.contactedAt,
    resolvedAt: c.resolvedAt,
    studentResponse: c.studentResponse,
    assignedTo: c.assignedTo ? { id: c.assignedTo._id, name: c.assignedTo.name, title: c.assignedTo.title, role: c.assignedTo.role } : null,
    escalated: Boolean(c.escalation?.escalated),
    followUps: (c.followUps || []).map((f) => ({ id: f._id, dueAt: f.dueAt, completedAt: f.completedAt })),
    feedback: c.feedback?.helped ? c.feedback : null,
    consent: c.consent
      ? { fields: c.consent.fields, statement: c.consent.statement, grantedAt: c.consent.grantedAt, revokedAt: c.consent.revokedAt }
      : null,
    timeline: (c.timeline || []).filter((t) => t.visibleToStudent),
  };
}

router.get('/cases', async (req, res) => {
  const list = await SupportCase.find({ student: req.user._id })
    .populate('assignedTo', 'name title role')
    .populate('consent')
    .sort({ createdAt: -1 })
    .lean();
  const appts = await Appointment.find({ student: req.user._id }).populate('counsellor', 'name title').sort({ start: -1 }).lean();
  res.json({
    cases: list.map((c) => ({
      ...studentCaseView(c),
      appointments: appts
        .filter((a) => String(a.supportCase) === String(c._id))
        .map((a) => ({ id: a._id, start: a.start, end: a.end, mode: a.mode, status: a.status, counsellor: a.counsellor?.name })),
    })),
  });
});

router.post(
  '/cases/:id/feedback',
  validate(z.object({ helped: z.enum(['yes', 'somewhat', 'no']), comment: z.string().trim().max(500).optional() })),
  async (req, res) => {
    assertId(req.params.id);
    const c = await SupportCase.findOne({ _id: req.params.id, student: req.user._id });
    if (!c) throw new HttpError(404, 'Not found.');
    if (!c.contactedAt && c.status !== 'Resolved') {
      throw new HttpError(400, 'You can give feedback once someone has been in touch.');
    }
    c.feedback = { helped: req.body.helped, comment: req.body.comment, at: new Date() };
    const label = { yes: 'it helped', somewhat: 'it helped a little', no: 'it did not help yet' }[req.body.helped];
    c.timeline.push(timelineEntry(req.user, 'feedback', `You said ${label}.`));
    if (req.body.helped === 'no' && c.status === 'Resolved') {
      c.status = 'In Progress';
      c.resolvedAt = undefined;
      c.timeline.push(timelineEntry(req.user, 'reopened', 'Your request was reopened so your supporter can follow up.'));
    } else if (req.body.helped !== 'yes' && c.status !== 'Resolved') {
      c.followUps.push({ dueAt: new Date(Date.now() + 3 * 86400000), note: 'Student feedback: still needs some support.' });
      c.timeline.push(timelineEntry(null, 'followup', 'A follow-up was added for the next few days.'));
    }
    await c.save();
    await audit(req, 'case.feedback', { targetType: 'SupportCase', targetId: c._id, meta: { helped: req.body.helped } });
    res.json({ ok: true });
  },
);

// Withdrawing a request also revokes the consent and removes the shared details from the case.
router.post('/cases/:id/withdraw', async (req, res) => {
  assertId(req.params.id);
  const c = await SupportCase.findOne({ _id: req.params.id, student: req.user._id });
  if (!c) throw new HttpError(404, 'Not found.');
  if (c.type === 'urgent') throw new HttpError(400, 'Urgent requests are handled by the counselling team directly. Please tell them if you no longer need help.');
  if (c.status === 'Resolved') throw new HttpError(400, 'This request is already closed.');
  c.status = 'Resolved';
  c.resolvedAt = new Date();
  c.studentResponse = 'declined';
  c.resolutionNote = 'Withdrawn by the student.';
  c.shared = {};
  c.aiSummary = { text: 'The student withdrew this request and their consent. Shared details were removed.', source: 'template', generatedAt: new Date() };
  c.timeline.push(timelineEntry(req.user, 'withdrawn', 'You withdrew this request. Your shared details were removed.'));
  await c.save();
  await Consent.updateOne({ _id: c.consent, student: req.user._id }, { revokedAt: new Date() });
  await Appointment.updateMany(
    { supportCase: c._id, status: { $in: ['requested', 'confirmed'] } },
    { status: 'cancelled', cancelledBy: 'student' },
  );
  await audit(req, 'consent.revoke', { targetType: 'SupportCase', targetId: c._id });
  res.json({ ok: true });
});

router.get('/consents', async (req, res) => {
  const list = await Consent.find({ student: req.user._id }).populate('recipient', 'name title').sort({ grantedAt: -1 }).lean();
  res.json({
    consents: list.map((c) => ({
      id: c._id,
      recipientRole: c.recipientRole,
      recipient: c.recipient?.name,
      fields: c.fields,
      statement: c.statement,
      grantedAt: c.grantedAt,
      revokedAt: c.revokedAt,
      caseId: c.supportCase,
    })),
  });
});

// ---------------------------------------------------------------- appointments

router.get('/appointments/slots', async (req, res) => {
  const settings = await getSettings();
  const counsellor = await User.findOne({ _id: assertId(req.query.counsellorId), role: 'counsellor', active: true });
  if (!counsellor) throw new HttpError(404, 'Counsellor not found.');
  res.json(await listSlots(counsellor, { timeZone: settings.timezone }));
});

router.get('/appointments', async (req, res) => {
  const list = await Appointment.find({ student: req.user._id }).populate('counsellor', 'name title').sort({ start: -1 }).lean();
  res.json({
    appointments: list.map((a) => ({
      id: a._id,
      start: a.start,
      end: a.end,
      mode: a.mode,
      status: a.status,
      counsellor: a.counsellor?.name,
      caseId: a.supportCase,
    })),
  });
});

// Booking when a counselling request is already open (otherwise the client goes through POST /cases with consent).
router.post(
  '/appointments',
  validate(z.object({ start: z.iso.datetime(), mode: z.enum(['in-person', 'video', 'phone']), counsellorId: z.string().optional() })),
  async (req, res) => {
    const settings = await getSettings();
    const c = await SupportCase.findOne({ student: req.user._id, assignedRole: 'counsellor', status: OPEN }).sort({ createdAt: -1 });
    if (!c) throw new HttpError(400, 'Please request counsellor support first, so you can choose what to share.');
    const counsellorId = c.assignedTo || assertId(req.body.counsellorId);
    const { end } = await assertBookable(counsellorId, req.body.start, { timeZone: settings.timezone });
    const appt = await Appointment.create({
      student: req.user._id,
      counsellor: counsellorId,
      supportCase: c._id,
      start: new Date(req.body.start),
      end,
      mode: req.body.mode,
    });
    if (!c.assignedTo) c.assignedTo = counsellorId;
    c.timeline.push(timelineEntry(req.user, 'appointment', `Appointment requested for ${formatWhen(appt.start, settings.timezone)}.`));
    await c.save();
    await audit(req, 'appointment.request', { targetType: 'Appointment', targetId: appt._id });
    res.status(201).json({ appointment: appt });
  },
);

router.post('/appointments/:id/cancel', async (req, res) => {
  assertId(req.params.id);
  const a = await Appointment.findOne({ _id: req.params.id, student: req.user._id, status: { $in: ['requested', 'confirmed'] } });
  if (!a) throw new HttpError(404, 'Not found.');
  a.status = 'cancelled';
  a.cancelledBy = 'student';
  await a.save();
  if (a.supportCase) {
    await SupportCase.updateOne(
      { _id: a.supportCase },
      { $push: { timeline: timelineEntry(req.user, 'appointment', 'You cancelled an appointment.') } },
    );
  }
  await audit(req, 'appointment.cancel', { targetType: 'Appointment', targetId: a._id });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- urgent help (no AI, no waiting)

const urgentLimiter = rateLimit({ windowMs: 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false });

router.post(
  '/urgent',
  urgentLimiter,
  validate(
    z.object({
      message: z.string().trim().max(1000).optional(),
      phone: z.string().trim().max(40).optional(),
      location: z.string().trim().max(120).optional(),
      canTalkNow: z.boolean().default(true),
    }),
  ),
  async (req, res) => {
    const settings = await getSettings();
    const contacts = {
      emergencyNumber: settings.emergencyNumber,
      supportHoursText: settings.supportHoursText,
      urgentContacts: settings.urgentContacts,
    };
    const recent = await SupportCase.findOne({
      student: req.user._id,
      type: 'urgent',
      status: OPEN,
      createdAt: { $gte: new Date(Date.now() - 15 * 60000) },
    });
    if (recent) return res.json({ caseId: recent._id, duplicate: true, ...contacts });

    const shared = req.body.message ? { message: req.body.message } : {};
    const c = await SupportCase.create({
      student: req.user._id,
      type: 'urgent',
      source: 'urgent',
      priority: 'urgent',
      assignedRole: 'counsellor',
      assignedTo: null, // visible to the whole counselling team at once
      shared,
      urgent: { phone: req.body.phone, location: req.body.location, canTalkNow: req.body.canTalkNow },
      aiSummary: { text: caseSummaryTemplate(shared, 'urgent'), source: 'template', generatedAt: new Date() },
      timeline: [timelineEntry(req.user, 'urgent', 'You asked for help now. The counselling team has been alerted.')],
    });
    await audit(req, 'urgent.create', { targetType: 'SupportCase', targetId: c._id });
    res.status(201).json({ caseId: c._id, ...contacts });
  },
);

// ---------------------------------------------------------------- trends and weekly reflection

router.get('/trends', async (req, res) => {
  const today = await todayKey();
  res.json(await studentTrends(req.user._id, today));
});

async function weekStats(studentId, today) {
  const ws = weekStart(today);
  const rows = await CheckIn.find({ student: studentId, day: { $gte: addDays(ws, -7), $lte: today } }).lean();
  const thisWeek = average(rows.filter((r) => r.day >= ws));
  const lastWeek = average(rows.filter((r) => r.day < ws));
  let best = null;
  let hardest = null;
  if (thisWeek) {
    const good = (k) => (METRICS[k].higherIsBetter ? thisWeek[k] : 6 - thisWeek[k]);
    const keys = Object.keys(METRICS).sort((a, b) => good(b) - good(a));
    best = { key: keys[0], label: METRICS[keys[0]].label };
    hardest = { key: keys.at(-1), label: METRICS[keys.at(-1)].label };
  }
  return {
    weekStart: ws,
    count: thisWeek?.n || 0,
    thisWeek,
    lastWeek,
    bestMetric: best,
    hardestMetric: hardest,
    moodChange: thisWeek && lastWeek ? Math.round((thisWeek.mood - lastWeek.mood) * 10) / 10 : null,
  };
}

router.get('/reflection/weekly', async (req, res) => {
  const list = await WeeklyReflection.find({ student: req.user._id }).sort({ weekStart: -1 }).limit(6).lean();
  res.json({ reflections: list });
});

const reflectLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false });

router.post('/reflection/weekly', reflectLimiter, async (req, res) => {
  const today = await todayKey();
  const stats = await weekStats(req.user._id, today);
  const { text, source } = await weeklyReflection(stats);
  const doc = await WeeklyReflection.findOneAndUpdate(
    { student: req.user._id, weekStart: stats.weekStart },
    { text, source, checkInCount: stats.count },
    { upsert: true, new: true },
  );
  res.json({ reflection: doc });
});

export default router;
