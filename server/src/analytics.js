// Admin analytics: aggregate totals only. Any group smaller than SMALL_GROUP_MIN is
// replaced by null (shown as hidden), and no names or free text ever leave this function.
import { ACTIVE_STATUSES, CATEGORIES, SMALL_GROUP_MIN, URGENT_CATEGORY } from './config.js';

const HOUR_MS = 60 * 60 * 1000;

export function computeAnalytics(cases, { minGroup = SMALL_GROUP_MIN } = {}) {
  const mask = (n) => (n >= minGroup ? n : null);
  const count = (pred) => cases.filter(pred).length;

  const byCategory = [...CATEGORIES, URGENT_CATEGORY].map((category) => {
    const n = count((c) => c.category === category);
    return { category, count: mask(n), hidden: n < minGroup };
  });

  const pendingN = count((c) => ACTIVE_STATUSES.includes(c.status));
  const resolvedN = count((c) => c.status === 'resolved');
  const escalatedN = count((c) => c.escalated);

  const responded = cases.filter((c) => c.respondedAt || c.firstRespondedAt);
  const avgResponseHours =
    responded.length >= minGroup
      ? Math.round(
          (responded.reduce(
            (acc, c) => acc + (new Date(c.firstRespondedAt ?? c.respondedAt) - new Date(c.createdAt)),
            0,
          ) /
            responded.length /
            HOUR_MS) *
            10,
        ) / 10
      : null;

  // Follow-up completion: cases where staff acted and the student then answered "Did it help?".
  const eligible = cases.filter((c) => c.feedbackRequestedAt);
  const completed = eligible.filter((c) => (c.feedbackHistory ?? []).length > 0);
  const followUpRate =
    eligible.length >= minGroup ? Math.round((completed.length / eligible.length) * 100) : null;

  return {
    minGroupSize: minGroup,
    totalRequests: mask(cases.length),
    byCategory,
    pending: mask(pendingN),
    resolved: mask(resolvedN),
    escalated: mask(escalatedN),
    avgResponseHours,
    followUpRate,
    generatedAt: new Date().toISOString(),
  };
}
