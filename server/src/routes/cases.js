import { Router } from 'express';
import { CATEGORIES, EMERGENCY_CONTACTS, SUPPORT_PREFERENCES, URGENT_CATEGORY } from '../config.js';
import { generateSummary } from '../ai/summary.js';
import { routeCase, priorityFor } from '../routing/route.js';
import { runEscalation, SIMULATED_JUMP_MS } from '../jobs/escalation.js';
import { newId } from '../store/jsonStore.js';
import { warningFor } from './checkins.js';
import { HttpError, enrichCase, nowIso, requireStudent } from './helpers.js';

const ACTIONS = {
  contact: { label: 'Contacted student', asksFeedback: false },
  schedule: { label: 'Meeting arranged', asksFeedback: true },
  'share-resources': { label: 'Shared resources', asksFeedback: false },
  resolve: { label: 'Marked resolved', asksFeedback: true },
};
const FEEDBACK = {
  helped: 'Yes, it helped',
  'a-little': 'It helped a little',
  no: 'No, I still need support',
};

/** Snapshot of exactly what the student consented to share. Staff only ever see this. */
function buildSharedData(store, studentId, shareFlags = {}) {
  const checkins = store
    .listCheckins(studentId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const latest = checkins.at(-1);
  const warning = warningFor(store, studentId);
  const shared = {};
  if (shareFlags.moodTrend) {
    shared.moodTrend = {
      baselineLabel: warning.baselineLabel,
      recentLabel: warning.recentLabel ?? latest?.mood ?? null,
      recentMoods: checkins.slice(-5).map((c) => ({ mood: c.mood, at: c.createdAt })),
    };
  }
  if (shareFlags.note && latest?.note) shared.note = latest.note;
  if (shareFlags.messageToSelf && warning.messageToSelf) shared.messageToSelf = warning.messageToSelf;
  if (shareFlags.plan && warning.plan) shared.plan = warning.plan;
  return { shared, warning };
}

export function caseRoutes(store) {
  const r = Router();

  r.get('/meta', (_req, res) => {
    res.json({ categories: CATEGORIES, preferences: SUPPORT_PREFERENCES, contacts: EMERGENCY_CONTACTS });
  });

  // Lets the consent screen say exactly who will receive the case before the student agrees.
  r.get('/routing-preview', (req, res) => {
    const student = requireStudent(store, req.query.studentId);
    const category = req.query.category;
    if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Unknown category');
    res.json(routeCase(category, student, store.users()));
  });

  r.post('/cases', async (req, res) => {
    const { studentId, category, source = 'self', consent, share, preferences = [] } = req.body ?? {};
    const student = requireStudent(store, studentId);
    if (consent !== true) throw new HttpError(400, 'Consent is required before anything is shared');
    if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Please choose a category');

    const { shared, warning } = buildSharedData(store, studentId, share);
    const route = routeCase(category, student, store.users());
    const prefs = preferences.filter((p) => SUPPORT_PREFERENCES.includes(p));
    const summary = await generateSummary({ studentName: student.name, category, source, shared, preferences: prefs });
    const createdAt = nowIso();

    const c = store.addCase({
      id: newId('case'),
      studentId,
      category,
      priority: priorityFor({ source, warning: source === 'nudge' ? warning : null }),
      status: route.status,
      source,
      assignedTo: route.assignedTo,
      assignedRole: route.assignedRole,
      assignedLabel: route.assignedLabel,
      consentGiven: true,
      sharedData: shared,
      preferences: prefs,
      summary,
      createdAt,
      respondedAt: null,
      firstRespondedAt: null,
      feedbackRequested: false,
      feedbackRequestedAt: null,
      feedback: null,
      feedbackHistory: [],
      followUp: false,
      escalated: false,
      history: [
        { at: createdAt, type: 'created', by: studentId, text: `Support requested (${category}). Routed to ${route.assignedLabel}.` },
      ],
    });
    res.status(201).json(enrichCase(c, store));
  });

  r.post('/help-now', (req, res) => {
    const { studentId } = req.body ?? {};
    const student = requireStudent(store, studentId);
    // Don't pile up duplicates if the button is pressed again within 10 minutes.
    const recent = store
      .listCases({ studentId, source: 'help-now' })
      .find((c) => c.status !== 'resolved' && Date.now() - new Date(c.createdAt) < 10 * 60 * 1000);
    if (recent) return res.json({ case: enrichCase(recent, store), contacts: EMERGENCY_CONTACTS });

    const route = routeCase(URGENT_CATEGORY, student, store.users());
    const createdAt = nowIso();
    const c = store.addCase({
      id: newId('case'),
      studentId,
      category: URGENT_CATEGORY,
      priority: 'P1',
      status: route.status,
      source: 'help-now',
      assignedTo: route.assignedTo,
      assignedRole: route.assignedRole,
      assignedLabel: route.assignedLabel,
      consentGiven: true,
      sharedData: {},
      preferences: [],
      summary: {
        text: 'Urgent help requested via "I Need Help Now". Immediate human follow-up required.',
        source: 'template',
        generatedAt: createdAt,
      },
      createdAt,
      respondedAt: null,
      firstRespondedAt: null,
      feedbackRequested: false,
      feedbackRequestedAt: null,
      feedback: null,
      feedbackHistory: [],
      followUp: false,
      escalated: false,
      history: [{ at: createdAt, type: 'created', by: studentId, text: `"I Need Help Now" pressed. P1 case sent to ${route.assignedLabel}.` }],
    });
    res.status(201).json({ case: enrichCase(c, store), contacts: EMERGENCY_CONTACTS });
  });

  r.get('/cases', (req, res) => {
    const { assignedTo, studentId } = req.query;
    if (!assignedTo && !studentId) throw new HttpError(400, 'Filter by assignedTo or studentId');
    const order = { P1: 1, P2: 2, P3: 3, P4: 4 };
    const list = store
      .listCases({ assignedTo, studentId })
      .sort((a, b) => order[a.priority] - order[b.priority] || new Date(a.createdAt) - new Date(b.createdAt))
      .map((c) => enrichCase(c, store));
    res.json(list);
  });

  r.get('/cases/:id', (req, res) => {
    const c = store.getCase(req.params.id);
    if (!c) throw new HttpError(404, 'Case not found');
    res.json(enrichCase(c, store));
  });

  r.patch('/cases/:id', (req, res) => {
    const c = store.getCase(req.params.id);
    if (!c) throw new HttpError(404, 'Case not found');
    const { action, feedback, by } = req.body ?? {};
    const at = nowIso();
    let patch;

    if (action) {
      const a = ACTIONS[action];
      if (!a) throw new HttpError(400, 'Unknown action');
      if (c.status === 'resolved' && action !== 'resolve') throw new HttpError(409, 'Case is already resolved');
      patch = {
        respondedAt: c.respondedAt ?? at,
        firstRespondedAt: c.firstRespondedAt ?? at,
        status: action === 'resolve' ? 'resolved' : 'assigned',
        history: [...c.history, { at, type: 'action', by: by ?? c.assignedTo, text: a.label }],
      };
      if (action === 'resolve') patch.resolvedAt = at;
      if (a.asksFeedback) {
        patch.feedbackRequested = true;
        patch.feedbackRequestedAt = at;
      }
    } else if (feedback) {
      if (!FEEDBACK[feedback]) throw new HttpError(400, 'Unknown feedback');
      if (!c.feedbackRequested) throw new HttpError(409, 'No feedback requested for this case');
      patch = {
        feedback,
        feedbackRequested: false,
        feedbackHistory: [...(c.feedbackHistory ?? []), { at, answer: feedback }],
        history: [...c.history, { at, type: 'feedback', by: c.studentId, text: `Student: "${FEEDBACK[feedback]}"` }],
      };
      if (feedback === 'helped') {
        Object.assign(patch, { status: 'resolved', resolvedAt: c.resolvedAt ?? at, followUp: false });
      } else if (feedback === 'a-little') {
        // Stays open so the mentor follows up.
        Object.assign(patch, { status: 'assigned', followUp: true, resolvedAt: null });
      } else {
        // Back in the queue; the 48-hour clock restarts.
        Object.assign(patch, { status: 'reopened', followUp: false, respondedAt: null, reopenedAt: at, resolvedAt: null });
        patch.history.push({ at, type: 'reopened', by: 'system', text: 'Case reopened and returned to the queue.' });
      }
    } else {
      throw new HttpError(400, 'Provide an action or feedback');
    }

    res.json(enrichCase(store.updateCase(c.id, patch), store));
  });

  r.post('/cases/simulate-escalation', (_req, res) => {
    const escalated = runEscalation(store, Date.now() + SIMULATED_JUMP_MS, { simulated: true });
    res.json({ escalated: escalated.map((c) => enrichCase(c, store)) });
  });

  return r;
}
