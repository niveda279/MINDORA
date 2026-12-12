import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User, AuditLog, DEPARTMENTS, getSettings } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate, assertId, HttpError } from '../middleware/validate.js';
import { audit } from '../services/audit.js';
import { institutionAnalytics } from '../services/analytics.js';
import { runEscalation } from '../jobs/escalation.js';
import { todayKey } from '../services/signals.js';
import { config } from '../config.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/analytics', async (req, res) => {
  const rangeDays = [30, 90].includes(Number(req.query.range)) ? Number(req.query.range) : 30;
  const today = await todayKey();
  const data = await institutionAnalytics(today, { rangeDays });
  await audit(req, 'analytics.view', { meta: { rangeDays } });
  res.json(data);
});

// ---------------------------------------------------------------- staff accounts

const STAFF_ROLES = ['mentor', 'counsellor', 'admin'];
const password = z.string().min(10, 'must be at least 10 characters').max(128).regex(/[A-Za-z]/).regex(/[0-9]/, 'must include a number');

router.get('/staff', async (req, res) => {
  const staff = await User.find({ role: { $in: STAFF_ROLES } }).sort({ role: 1, name: 1 }).lean();
  const mentees = await User.aggregate([
    { $match: { role: 'student', mentor: { $ne: null } } },
    { $group: { _id: '$mentor', n: { $sum: 1 } } },
  ]);
  const menteeCount = new Map(mentees.map((m) => [String(m._id), m.n]));
  res.json({
    staff: staff.map((s) => ({
      id: s._id,
      name: s.name,
      email: s.email,
      role: s.role,
      title: s.title,
      department: s.department,
      active: s.active,
      lastLoginAt: s.lastLoginAt,
      mentees: s.role === 'mentor' ? menteeCount.get(String(s._id)) || 0 : undefined,
    })),
    departments: DEPARTMENTS,
  });
});

router.post(
  '/staff',
  validate(
    z.object({
      name: z.string().trim().min(2).max(80),
      email: z.email(),
      role: z.enum(STAFF_ROLES),
      title: z.string().trim().max(80).optional(),
      department: z.enum(DEPARTMENTS).optional(),
      password,
    }),
  ),
  async (req, res) => {
    if (await User.exists({ email: req.body.email.toLowerCase() })) throw new HttpError(409, 'That email is already in use.');
    const { password: pw, ...rest } = req.body;
    const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(pw, 12) });
    await audit(req, 'staff.create', { targetType: 'User', targetId: user._id, meta: { role: user.role } });
    res.status(201).json({ user: user.toPublic() });
  },
);

router.patch(
  '/staff/:id',
  validate(
    z.object({
      active: z.boolean().optional(),
      title: z.string().trim().max(80).optional(),
      department: z.enum(DEPARTMENTS).optional(),
    }),
  ),
  async (req, res) => {
    assertId(req.params.id);
    const user = await User.findOne({ _id: req.params.id, role: { $in: STAFF_ROLES } });
    if (!user) throw new HttpError(404, 'Staff member not found.');
    if (String(user._id) === String(req.user._id) && req.body.active === false) {
      throw new HttpError(400, 'You cannot deactivate your own account.');
    }
    Object.assign(user, req.body);
    await user.save();
    await audit(req, 'staff.update', { targetType: 'User', targetId: user._id, meta: { fields: Object.keys(req.body) } });
    res.json({ user: user.toPublic() });
  },
);

router.post('/staff/:id/reset-password', validate(z.object({ password })), async (req, res) => {
  assertId(req.params.id);
  const user = await User.findOne({ _id: req.params.id, role: { $in: STAFF_ROLES } });
  if (!user) throw new HttpError(404, 'Staff member not found.');
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  await user.save();
  await audit(req, 'staff.reset_password', { targetType: 'User', targetId: user._id });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- institutional settings

router.get('/settings', async (req, res) => {
  const s = await getSettings();
  res.json({ settings: s, allowTimeSimulation: config.allowTimeSimulation });
});

router.put(
  '/settings',
  validate(
    z.object({
      institutionName: z.string().trim().min(2).max(120),
      escalationHours: z.number().int().min(1).max(336),
      supportHoursText: z.string().trim().min(5).max(300),
      emergencyNumber: z.string().trim().min(2).max(40),
      urgentContacts: z
        .array(
          z.object({
            name: z.string().trim().min(2).max(80),
            role: z.string().trim().max(80).optional(),
            phone: z.string().trim().min(3).max(40),
            hours: z.string().trim().max(80).optional(),
          }),
        )
        .min(1, 'at least one urgent contact is required')
        .max(10),
    }),
  ),
  async (req, res) => {
    const s = await getSettings();
    Object.assign(s, req.body);
    await s.save();
    await audit(req, 'settings.update', { targetType: 'Settings', meta: { fields: Object.keys(req.body) } });
    res.json({ settings: s });
  },
);

router.post(
  '/escalation/run',
  validate(z.object({ simulateHours: z.number().int().min(0).max(336).default(0) })),
  async (req, res) => {
    if (req.body.simulateHours && !config.allowTimeSimulation) {
      throw new HttpError(400, 'Time simulation is turned off on this server.');
    }
    const now = new Date(Date.now() + req.body.simulateHours * 3600000);
    const result = await runEscalation(now);
    await audit(req, 'escalation.run', { meta: { simulateHours: req.body.simulateHours, escalated: result.escalated.length } });
    res.json(result);
  },
);

// ---------------------------------------------------------------- audit trail (metadata only)

router.get('/audit', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const filter = req.query.action ? { action: { $regex: `^${String(req.query.action).replace(/[^a-z._]/g, '')}` } } : {};
  const list = await AuditLog.find(filter).populate('actor', 'name role').sort({ at: -1 }).limit(limit).lean();
  res.json({
    entries: list.map((e) => ({
      id: e._id,
      at: e.at,
      action: e.action,
      actor: e.actor ? (e.actor.role === 'student' ? 'A student' : e.actor.name) : 'Anonymous',
      actorRole: e.actorRole || e.actor?.role || null,
      targetType: e.targetType,
      meta: e.meta,
    })),
  });
});

export default router;
