import { Router } from 'express';
import { z } from 'zod';
import {
  SupportCase,
  Interaction,
  Signal,
  ConfidentialNote,
  Appointment,
  User,
  CASE_STATUSES,
  getSettings,
} from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, assertId, HttpError } from '../middleware/validate.js';
import { audit } from '../services/audit.js';
import { caseSummary } from '../services/ai.js';
import {
  staffCanAccess,
  recordFirstContact,
  timelineEntry,
  interactionsFor,
  leastLoadedCounsellor,
} from '../services/cases.js';
import { assertNoOverlap, listSlots } from '../services/appointments.js';
import { formatWhen } from '../engine/days.js';

const router = Router();
router.use(requireAuth, requireRole('mentor', 'counsellor'));

const PRIORITY_RANK = { urgent: 0, high: 1, standard: 2 };

function scopeFor(user) {
  if (user.role === 'mentor') return { assignedRole: 'mentor', assignedTo: user._id };
  return { assignedRole: 'counsellor', $or: [{ assignedTo: user._id }, { assignedTo: null }] };
}

async function loadCase(req) {
  assertId(req.params.id);
  const c = await SupportCase.findById(req.params.id);
  if (!c || !staffCanAccess(req.user, c)) throw new HttpError(404, 'Case not found or not assigned to you.');
  return c;
}

// ---------------------------------------------------------------- case list

router.get('/cases', async (req, res) => {
  const settings = await getSettings();
  const filter = { ...scopeFor(req.user) };
  if (req.query.view === 'resolved') filter.status = 'Resolved';
  else if (req.query.view !== 'all') filter.status = { $ne: 'Resolved' };
  const list = await SupportCase.find(filter)
    .populate('student', 'name department year')
    .populate('signal', 'level needs status')
    .lean();
  const now = Date.now();
  const rows = list.map((c) => {
    const nextFollowUp = (c.followUps || [])
      .filter((f) => !f.completedAt)
      .sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt))[0];
    const escalationDueAt =
      c.priority !== 'urgent' && !c.contactedAt && !c.escalation?.escalated
        ? new Date(new Date(c.createdAt).getTime() + settings.escalationHours * 3600000)
        : null;
    return {
      id: c._id,
      student: c.student && { name: c.student.name, department: c.student.department, year: c.student.year },
      type: c.type,
      source: c.source,
      priority: c.priority,
      status: c.status,
      claimed: Boolean(c.assignedTo),
      createdAt: c.createdAt,
      contactedAt: c.contactedAt,
      escalated: Boolean(c.escalation?.escalated),
      escalationDueAt,
      signalLevel: c.shared?.signal?.level || null,
      needs: c.shared?.signal?.needs || [],
      nextFollowUp: nextFollowUp ? { dueAt: nextFollowUp.dueAt, overdue: new Date(nextFollowUp.dueAt) < now } : null,
      feedback: c.feedback?.helped || null,
    };
  });
  rows.sort(
    (a, b) =>
      (a.status === 'Resolved') - (b.status === 'Resolved') ||
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      new Date(a.createdAt) - new Date(b.createdAt),
  );
  const counts = {
    open: rows.filter((r) => r.status !== 'Resolved').length,
    urgent: rows.filter((r) => r.priority === 'urgent' && r.status !== 'Resolved').length,
    new: rows.filter((r) => r.status === 'New').length,
    overdueFollowUps: rows.filter((r) => r.nextFollowUp?.overdue).length,
  };
  res.json({ cases: rows, counts, escalationHours: settings.escalationHours });
});

// ---------------------------------------------------------------- case detail

router.get('/cases/:id', async (req, res) => {
  const c = await loadCase(req);
  await c.populate([
    { path: 'student', select: 'name email department year' },
    { path: 'assignedTo', select: 'name title role' },
    { path: 'consent' },
    { path: 'signal', select: 'status review level createdAt' },
    { path: 'escalation.from', select: 'name role' },
  ]);
  const settings = await getSettings();
  const interactions = await interactionsFor(c._id);
  const appointments =
    req.user.role === 'counsellor'
      ? await Appointment.find({ supportCase: c._id }).sort({ start: -1 }).lean()
      : [];
  await audit(req, 'case.view', { targetType: 'SupportCase', targetId: c._id });
  const obj = c.toObject();
  res.json({
    case: {
      id: obj._id,
      type: obj.type,
      source: obj.source,
      priority: obj.priority,
      status: obj.status,
      student: obj.student,
      assignedTo: obj.assignedTo,
      createdAt: obj.createdAt,
      contactedAt: obj.contactedAt,
      resolvedAt: obj.resolvedAt,
      resolutionNote: obj.resolutionNote,
      studentResponse: obj.studentResponse,
      shared: obj.shared,
      aiSummary: obj.aiSummary,
      urgent: obj.urgent,
      escalation: obj.escalation,
      escalationDueAt:
        obj.priority !== 'urgent' && !obj.contactedAt && !obj.escalation?.escalated
          ? new Date(new Date(obj.createdAt).getTime() + settings.escalationHours * 3600000)
          : null,
      followUps: obj.followUps,
      feedback: obj.feedback,
      timeline: obj.timeline,
      consent: obj.consent && {
        fields: obj.consent.fields,
        statement: obj.consent.statement,
        allowEscalation: obj.consent.allowEscalation,
        grantedAt: obj.consent.grantedAt,
        revokedAt: obj.consent.revokedAt,
      },
      signal: obj.signal && { id: obj.signal._id, status: obj.signal.status, review: obj.signal.review },
    },
    interactions,
    appointments,
    canWriteNotes: req.user.role === 'counsellor',
  });
});

// ---------------------------------------------------------------- status, interactions, response

router.patch(
  '/cases/:id/status',
  validate(z.object({ status: z.enum(CASE_STATUSES.filter((s) => s !== 'New')), note: z.string().trim().max(500).optional() })),
  async (req, res) => {
    const c = await loadCase(req);
    const { status, note } = req.body;
    if (c.status === status) return res.json({ ok: true });
    await recordFirstContact(c, req.user);
    const from = c.status;
    c.status = status;
    if (status === 'Resolved') {
      c.resolvedAt = new Date();
      c.resolutionNote = note;
      c.timeline.push(timelineEntry(req.user, 'resolved', `${req.user.name} marked this request as resolved. Let us know if it helped.`));
    } else {
      c.resolvedAt = undefined;
      c.timeline.push(timelineEntry(req.user, 'status', `Status changed from ${from} to ${status}.`));
    }
    await c.save();
    await audit(req, 'case.status', { targetType: 'SupportCase', targetId: c._id, meta: { from, to: status } });
    res.json({ ok: true });
  },
);

router.post(
  '/cases/:id/interactions',
  validate(
    z.object({
      kind: z.enum(['message', 'call', 'meeting', 'email', 'attempt']),
      summary: z.string().trim().min(3).max(1000),
      occurredAt: z.iso.datetime().optional(),
    }),
  ),
  async (req, res) => {
    const c = await loadCase(req);
    const occurredAt = req.body.occurredAt ? new Date(req.body.occurredAt) : new Date();
    if (occurredAt > new Date(Date.now() + 5 * 60000)) throw new HttpError(400, 'Interactions cannot be in the future.');
    const i = await Interaction.create({
      supportCase: c._id,
      staff: req.user._id,
      staffRole: req.user.role,
      kind: req.body.kind,
      summary: req.body.summary,
      occurredAt,
    });
    const labels = { message: 'sent you a message', call: 'called you', meeting: 'met with you', email: 'emailed you', attempt: 'tried to reach you' };
    if (req.body.kind !== 'attempt') await recordFirstContact(c, req.user);
    else if (!c.assignedTo) c.assignedTo = req.user._id;
    c.timeline.push(timelineEntry(req.user, 'interaction', `${req.user.name} ${labels[req.body.kind]}.`));
    if (c.status === 'Contacted' && req.body.kind === 'meeting') c.status = 'In Progress';
    await c.save();
    await audit(req, 'interaction.create', { targetType: 'SupportCase', targetId: c._id, meta: { kind: req.body.kind } });
    res.status(201).json({ interaction: i });
  },
);

router.post(
  '/cases/:id/response',
  validate(z.object({ studentResponse: z.enum(['accepted', 'declined']) })),
  async (req, res) => {
    const c = await loadCase(req);
    c.studentResponse = req.body.studentResponse;
    c.timeline.push(
      timelineEntry(
        req.user,
        'response',
        req.body.studentResponse === 'accepted' ? 'You accepted the support offered.' : 'You decided not to take up support for now.',
      ),
    );
    await c.save();
    await audit(req, 'case.student_response', { targetType: 'SupportCase', targetId: c._id, meta: req.body });
    res.json({ ok: true });
  },
);

// ---------------------------------------------------------------- follow-ups

router.post(
  '/cases/:id/followups',
  validate(z.object({ dueAt: z.iso.datetime(), note: z.string().trim().max(500).optional() })),
  async (req, res) => {
    const c = await loadCase(req);
    const { timezone } = await getSettings();
    const dueAt = new Date(req.body.dueAt);
    if (dueAt < new Date(Date.now() - 60000)) throw new HttpError(400, 'Choose a follow-up time in the future.');
    c.followUps.push({ dueAt, note: req.body.note, createdBy: req.user._id });
    if (c.status === 'Contacted') c.status = 'In Progress';
    if (c.status === 'New') await recordFirstContact(c, req.user);
    c.timeline.push(timelineEntry(req.user, 'followup', `${req.user.name} scheduled a follow-up for ${formatWhen(dueAt, timezone)}.`));
    await c.save();
    await audit(req, 'followup.create', { targetType: 'SupportCase', targetId: c._id });
    res.status(201).json({ ok: true });
  },
);

router.patch(
  '/cases/:id/followups/:fid',
  validate(z.object({ outcome: z.string().trim().min(2).max(500) })),
  async (req, res) => {
    const c = await loadCase(req);
    const f = c.followUps.id(req.params.fid);
    if (!f) throw new HttpError(404, 'Follow-up not found.');
    f.completedAt = new Date();
    f.outcome = req.body.outcome;
    c.timeline.push(timelineEntry(req.user, 'followup', `${req.user.name} completed a follow-up.`));
    await c.save();
    await audit(req, 'followup.complete', { targetType: 'SupportCase', targetId: c._id });
    res.json({ ok: true });
  },
);

// ---------------------------------------------------------------- escalation

router.post('/cases/:id/escalate', validate(z.object({ reason: z.string().trim().min(5).max(500) })), async (req, res) => {
  const c = await loadCase(req);
  if (c.status === 'Resolved') throw new HttpError(400, 'Reopen the case before escalating it.');
  await c.populate('consent');
  if (req.user.role === 'mentor') {
    if (c.consent && c.consent.allowEscalation === false) {
      throw new HttpError(409, 'The student did not agree to their request being passed on. Ask them first.');
    }
    const target = await leastLoadedCounsellor();
    if (!target) throw new HttpError(400, 'No counsellor is available to take this case.');
    c.escalation = { escalated: true, at: new Date(), reason: req.body.reason, auto: false, from: req.user._id, level: 'counselling-team' };
    c.assignedTo = target._id;
    c.assignedRole = 'counsellor';
    c.type = 'counsellor';
    if (c.priority === 'standard') c.priority = 'high';
    c.timeline.push(timelineEntry(req.user, 'escalated', `${req.user.name} asked ${target.name} from the counselling team to support you.`));
  } else {
    c.escalation = { escalated: true, at: new Date(), reason: req.body.reason, auto: false, from: req.user._id, level: 'external-referral' };
    c.timeline.push(timelineEntry(req.user, 'escalated', `${req.user.name} is arranging additional specialist support with you.`));
  }
  await c.save();
  await audit(req, 'case.escalate', { targetType: 'SupportCase', targetId: c._id, meta: { level: c.escalation.level } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- signal review (human correction)

router.post(
  '/cases/:id/signal-review',
  validate(z.object({ decision: z.enum(['confirmed', 'dismissed']), note: z.string().trim().max(500).optional() })),
  async (req, res) => {
    const c = await loadCase(req);
    if (!c.signal) throw new HttpError(400, 'This case was not raised from an early-warning signal.');
    const s = await Signal.findById(c.signal);
    if (!s) throw new HttpError(404, 'Signal not found.');
    s.status = req.body.decision;
    s.review = { by: req.user._id, byRole: req.user.role, at: new Date(), decision: req.body.decision, note: req.body.note };
    await s.save();
    c.timeline.push(
      timelineEntry(req.user, 'signal-review', `${req.user.name} ${req.body.decision === 'confirmed' ? 'confirmed' : 'marked as not accurate'} the early-warning signal.`, false),
    );
    await c.save();
    await audit(req, 'signal.review', { targetType: 'Signal', targetId: s._id, meta: { decision: req.body.decision } });
    res.json({ ok: true });
  },
);

router.post('/cases/:id/summary', async (req, res) => {
  const c = await loadCase(req);
  const s = await caseSummary(c.shared, c.type);
  c.aiSummary = { ...s, generatedAt: new Date() };
  await c.save();
  res.json({ aiSummary: c.aiSummary });
});

// ---------------------------------------------------------------- counsellor-only: confidential notes

router.get('/cases/:id/notes', requireRole('counsellor'), async (req, res) => {
  const c = await loadCase(req);
  const notes = await ConfidentialNote.find({ supportCase: c._id }).populate('counsellor', 'name').sort({ createdAt: -1 }).lean();
  await audit(req, 'note.view', { targetType: 'SupportCase', targetId: c._id, meta: { count: notes.length } });
  res.json({ notes: notes.map((n) => ({ id: n._id, body: n.body, author: n.counsellor?.name, createdAt: n.createdAt })) });
});

router.post(
  '/cases/:id/notes',
  requireRole('counsellor'),
  validate(z.object({ body: z.string().trim().min(2).max(4000) })),
  async (req, res) => {
    const c = await loadCase(req);
    const n = await ConfidentialNote.create({ supportCase: c._id, student: c.student, counsellor: req.user._id, body: req.body.body });
    await audit(req, 'note.create', { targetType: 'SupportCase', targetId: c._id });
    res.status(201).json({ note: { id: n._id, body: n.body, author: req.user.name, createdAt: n.createdAt } });
  },
);

// ---------------------------------------------------------------- mentor: mentees (no wellbeing data)

router.get('/mentees', requireRole('mentor'), async (req, res) => {
  const mentees = await User.find({ role: 'student', mentor: req.user._id, active: true }).select('name department year').sort({ name: 1 }).lean();
  const open = await SupportCase.find({ assignedTo: req.user._id, assignedRole: 'mentor', status: { $ne: 'Resolved' } }).select('student').lean();
  const openSet = new Set(open.map((c) => String(c.student)));
  res.json({
    mentees: mentees.map((m) => ({ id: m._id, name: m.name, department: m.department, year: m.year, openRequest: openSet.has(String(m._id)) })),
  });
});

// ---------------------------------------------------------------- counsellor: appointments + availability

router.get('/appointments', requireRole('counsellor'), async (req, res) => {
  const from = new Date(Date.now() - 14 * 86400000);
  const list = await Appointment.find({ counsellor: req.user._id, start: { $gte: from } })
    .populate('student', 'name department year')
    .sort({ start: 1 })
    .lean();
  res.json({
    appointments: list.map((a) => ({
      id: a._id,
      start: a.start,
      end: a.end,
      mode: a.mode,
      status: a.status,
      caseId: a.supportCase,
      student: a.student && { name: a.student.name, department: a.student.department, year: a.student.year },
    })),
  });
});

router.post(
  '/appointments',
  requireRole('counsellor'),
  validate(z.object({ caseId: z.string(), start: z.iso.datetime(), durationMinutes: z.number().int().min(15).max(120).default(45), mode: z.enum(['in-person', 'video', 'phone']) })),
  async (req, res) => {
    req.params.id = req.body.caseId;
    const c = await loadCase(req);
    const { timezone } = await getSettings();
    const start = new Date(req.body.start);
    if (start < new Date()) throw new HttpError(400, 'Choose a time in the future.');
    const end = new Date(start.getTime() + req.body.durationMinutes * 60000);
    await assertNoOverlap(req.user._id, start, end);
    const a = await Appointment.create({ student: c.student, counsellor: req.user._id, supportCase: c._id, start, end, mode: req.body.mode, status: 'confirmed' });
    await recordFirstContact(c, req.user);
    if (c.status === 'Contacted') c.status = 'In Progress';
    c.timeline.push(timelineEntry(req.user, 'appointment', `${req.user.name} booked an appointment with you for ${formatWhen(start, timezone)}.`));
    await c.save();
    await audit(req, 'appointment.schedule', { targetType: 'Appointment', targetId: a._id });
    res.status(201).json({ appointment: a });
  },
);

router.patch(
  '/appointments/:id',
  requireRole('counsellor'),
  validate(z.object({ status: z.enum(['confirmed', 'completed', 'cancelled', 'no-show']) })),
  async (req, res) => {
    assertId(req.params.id);
    const a = await Appointment.findOne({ _id: req.params.id, counsellor: req.user._id });
    if (!a) throw new HttpError(404, 'Appointment not found.');
    a.status = req.body.status;
    if (req.body.status === 'cancelled') a.cancelledBy = 'counsellor';
    await a.save();
    if (a.supportCase) {
      const c = await SupportCase.findById(a.supportCase);
      if (c) {
        const words = { confirmed: 'confirmed your appointment', completed: 'marked your appointment as completed', cancelled: 'cancelled your appointment; they will offer a new time', 'no-show': 'noted the appointment was missed and will check in with you' };
        if (['confirmed', 'completed'].includes(req.body.status)) await recordFirstContact(c, req.user);
        if (req.body.status === 'completed' && c.status === 'Contacted') c.status = 'In Progress';
        c.timeline.push(timelineEntry(req.user, 'appointment', `${req.user.name} ${words[req.body.status]}.`));
        await c.save();
      }
    }
    await audit(req, 'appointment.status', { targetType: 'Appointment', targetId: a._id, meta: { status: req.body.status } });
    res.json({ ok: true });
  },
);

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
router.get('/availability', requireRole('counsellor'), async (req, res) => {
  const settings = await getSettings();
  const slots = await listSlots(req.user, { timeZone: settings.timezone, days: 7 });
  res.json({ availability: req.user.availability || null, preview: slots, timezone: settings.timezone });
});

router.put(
  '/availability',
  requireRole('counsellor'),
  validate(z.object({ days: z.array(z.number().int().min(0).max(6)).max(7), start: hhmm, end: hhmm, slotMinutes: z.number().int().min(15).max(120) })),
  async (req, res) => {
    if (req.body.start >= req.body.end) throw new HttpError(400, 'End time must be after start time.');
    req.user.availability = req.body;
    await req.user.save();
    await audit(req, 'availability.update', { targetType: 'User', targetId: req.user._id });
    res.json({ availability: req.user.availability });
  },
);

export default router;
