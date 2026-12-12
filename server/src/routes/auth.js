import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { User, DEPARTMENTS } from '../models/index.js';
import { issueSession, clearSession, requireAuth, COOKIE } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { audit } from '../services/audit.js';
import { pickMentor } from '../services/users.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
});

const password = z
  .string()
  .min(8, 'must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'must include a letter')
  .regex(/[0-9]/, 'must include a number');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(120),
  password,
  department: z.enum(DEPARTMENTS),
  year: z.coerce.number().int().min(1).max(6),
});

// Public registration creates student accounts only. Staff accounts are created by an administrator.
router.post('/register', authLimiter, validate(registerSchema), async (req, res) => {
  const { name, email, department, year } = req.body;
  if (await User.exists({ email: email.toLowerCase() })) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const user = await User.create({
    name,
    email,
    department,
    year,
    role: 'student',
    passwordHash: await bcrypt.hash(req.body.password, 12),
    mentor: await pickMentor(department),
  });
  issueSession(res, user);
  req.user = user;
  await audit(req, 'auth.register', { targetType: 'User', targetId: user._id });
  res.status(201).json({ user: user.toPublic() });
});

const loginSchema = z.object({ email: z.email(), password: z.string().min(1).max(128) });

router.post('/login', authLimiter, validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');
  const ok = user && user.active && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) {
    await audit(req, 'auth.login_failed', { meta: { reason: user && !user.active ? 'inactive' : 'credentials' } });
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  user.lastLoginAt = new Date();
  await user.save();
  issueSession(res, user);
  req.user = user;
  await audit(req, 'auth.login', { targetType: 'User', targetId: user._id });
  res.json({ user: user.toPublic() });
});

router.post('/logout', (req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

// Signed-out visitors get { user: null } rather than an error.
router.get('/me', (req, res, next) => {
  if (!req.cookies?.[COOKIE]) return res.json({ user: null });
  return requireAuth(req, res, () => res.json({ user: req.user.toPublic() }));
});

export default router;
