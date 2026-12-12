// Early-warning rule engine. Pure and transparent, with no AI.
// The student is compared only with their own history, never with other students.
import { MOODS } from '../config.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const HEAVY_SCORE = MOODS.Overwhelmed; // Overwhelmed (4) or Not good (5)

export function moodScore(mood) {
  const score = MOODS[mood];
  if (!score) throw new Error(`Unknown mood: ${mood}`);
  return score;
}

/** Closest mood name for an average score, e.g. 2.67 → "Stressed". */
export function moodLabel(avg) {
  if (avg == null) return null;
  const rounded = Math.min(5, Math.max(1, Math.round(avg)));
  return Object.keys(MOODS).find((m) => MOODS[m] === rounded);
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const round1 = (x) => Math.round(x * 10) / 10;

/**
 * @param {Array<{mood:string, createdAt:string, messageToSelf?:string, plan?:string}>} checkins
 * @param {{now?: number}} [opts]
 */
export function evaluateWarning(checkins, { now = Date.now() } = {}) {
  const sorted = [...checkins].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const scores = sorted.map((c) => moodScore(c.mood));

  const result = {
    triggered: false,
    reasons: [],
    baseline: null,
    recentAvg: null,
    baselineLabel: null,
    recentLabel: null,
    checkinCount: sorted.length,
    suggestedPriority: null,
    messageToSelf: null,
    plan: null,
  };

  // Rule A: the last 3 check-ins average at least 1 point above the baseline (the first 3).
  // Compare integer sums, not float averages: 8/3 - 5/3 is 0.9999999999999998 in JS.
  if (sorted.length >= 3) {
    const baseSum = sum(scores.slice(0, 3));
    const recentSum = sum(scores.slice(-3));
    result.baseline = round1(baseSum / 3);
    result.recentAvg = round1(recentSum / 3);
    result.baselineLabel = moodLabel(baseSum / 3);
    result.recentLabel = moodLabel(recentSum / 3);
    if (recentSum - baseSum >= 3) {
      result.reasons.push({
        code: 'ABOVE_BASELINE',
        text: `Your last 3 check-ins average ${result.recentAvg}, compared with your usual ${result.baseline} (1 = Great, 5 = Not good).`,
      });
    }
  }

  // Rule B: Overwhelmed or Not good at least twice within the last 7 days.
  const heavyRecent = sorted.filter(
    (c) => moodScore(c.mood) >= HEAVY_SCORE && now - new Date(c.createdAt).getTime() <= 7 * DAY_MS,
  );
  if (heavyRecent.length >= 2) {
    result.reasons.push({
      code: 'HEAVY_TWICE_7D',
      text: `You chose "Overwhelmed" or "Not good" ${heavyRecent.length} times in the last 7 days.`,
    });
  }

  result.triggered = result.reasons.length > 0;
  if (result.triggered) {
    result.suggestedPriority = result.reasons.some((r) => r.code === 'HEAVY_TWICE_7D') ? 'P2' : 'P3';
  }

  // Bring back the student's own most recent words to themselves.
  const latestWith = (field) => [...sorted].reverse().find((c) => c[field]?.trim())?.[field] ?? null;
  result.messageToSelf = latestWith('messageToSelf');
  result.plan = latestWith('plan');

  return result;
}
