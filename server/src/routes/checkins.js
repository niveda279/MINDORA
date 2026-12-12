import { Router } from 'express';
import { ACTIVE_STATUSES, CATEGORIES, MOODS } from '../config.js';
import { evaluateWarning } from '../rules/warning.js';
import { newId } from '../store/jsonStore.js';
import { HttpError, nowIso, requireStudent } from './helpers.js';

const clean = (s, max = 1000) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

export function warningFor(store, studentId) {
  const warning = evaluateWarning(store.listCheckins(studentId));
  const active = store
    .listCases({ studentId })
    .find((c) => ACTIVE_STATUSES.includes(c.status) && c.priority !== 'P1');
  return { ...warning, activeCaseId: active?.id ?? null };
}

export function checkinRoutes(store) {
  const r = Router();

  r.post('/checkins', (req, res) => {
    const { studentId, mood, note, category, messageToSelf, plan } = req.body ?? {};
    requireStudent(store, studentId);
    if (!MOODS[mood]) throw new HttpError(400, 'Please choose a mood');
    if (category && !CATEGORIES.includes(category)) throw new HttpError(400, 'Unknown category');

    const checkin = store.addCheckin({
      id: newId('ck'),
      studentId,
      mood,
      score: MOODS[mood],
      note: clean(note),
      category: category || null,
      messageToSelf: clean(messageToSelf),
      plan: clean(plan),
      createdAt: nowIso(),
    });
    res.status(201).json({ checkin, warning: warningFor(store, studentId) });
  });

  r.get('/checkins/:studentId', (req, res) => {
    requireStudent(store, req.params.studentId);
    const list = store
      .listCheckins(req.params.studentId)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    res.json(list);
  });

  r.get('/warning/:studentId', (req, res) => {
    requireStudent(store, req.params.studentId);
    res.json(warningFor(store, req.params.studentId));
  });

  return r;
}
