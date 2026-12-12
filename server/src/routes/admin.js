import { Router } from 'express';
import { computeAnalytics } from '../analytics.js';
import { buildSeed } from '../../seed/buildSeed.js';

export function adminRoutes(store) {
  const r = Router();
  r.get('/analytics', (_req, res) => res.json(computeAnalytics(store.listCases())));
  // Demo only: restore the seeded state between rehearsals.
  r.post('/demo/reset', (_req, res) => {
    store.reset(buildSeed());
    res.json({ ok: true });
  });
  return r;
}
