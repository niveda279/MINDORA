import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { getSettings, DEPARTMENTS } from '../models/index.js';
import { evaluateBaseline, RULES } from '../engine/baseline.js';
import { addDays } from '../engine/days.js';
import { validate } from '../middleware/validate.js';
import { LIBRARY } from '../services/recommendations.js';

const router = Router();

// Urgent contacts are public so anyone can reach a human, signed in or not.
router.get('/support-info', async (req, res) => {
  const s = await getSettings();
  res.json({
    institutionName: s.institutionName,
    supportHoursText: s.supportHoursText,
    emergencyNumber: s.emergencyNumber,
    urgentContacts: s.urgentContacts.map((c) => ({ name: c.name, role: c.role, phone: c.phone, hours: c.hours })),
    escalationHours: s.escalationHours,
    departments: DEPARTMENTS,
  });
});

const previewLimiter = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false });
const level = z.number().int().min(1).max(5);
const previewSchema = z.object({
  usual: z.object({ mood: level, stress: level, sleep: level, motivation: level, energy: level }),
  recent: z.object({ mood: level, stress: level, sleep: level, motivation: level, energy: level }),
  recentDays: z.number().int().min(1).max(7),
  academic: z.boolean().optional(),
});

/**
 * Home-page explainer: runs the real engine on a synthetic, anonymous series
 * built from the visitor's sliders. Nothing is stored.
 */
router.post('/engine-preview', previewLimiter, validate(previewSchema), (req, res) => {
  const { usual, recent, recentDays, academic } = req.body;
  const today = '2026-01-31';
  const rows = [];
  // 14 baseline days with a little natural variation around the "usual" values.
  const wobble = [0, 1, 0, -1, 0, 0, 1, 0, -1, 0, 0, 1, 0, -1];
  for (let i = 0; i < 14; i++) {
    const day = addDays(today, -(RULES.recentDays + i));
    const row = { day, pressures: [] };
    for (const k of Object.keys(usual)) row[k] = Math.min(5, Math.max(1, usual[k] + (i % 2 ? 0 : wobble[i])));
    rows.push(row);
  }
  for (let i = 0; i < recentDays; i++) {
    rows.push({ day: addDays(today, -i), ...recent, pressures: academic ? ['academic'] : [] });
  }
  const result = evaluateBaseline(rows, today);
  res.json({
    status: result.status,
    level: result.level,
    needs: result.needs,
    reasons: result.reasons,
    summary: result.summary,
    recommendedAction: result.recommendedAction,
    dataNote: result.dataNote,
    indicators: result.indicators,
  });
});

// The same suggestion library the engine draws on, for the home page.
router.get('/recommendation-library', (req, res) => {
  res.json({ library: LIBRARY });
});

export default router;
