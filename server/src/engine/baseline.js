/**
 * Mindora personal-baseline early-warning engine.
 *
 * Rule-based and statistical, not machine learning. Each student is compared
 * only with their own earlier check-ins. A signal needs enough data in both the
 * baseline and the recent window AND a change that persists across several days,
 * so a single bad day never triggers it. Missing days are reported, never scored.
 *
 * Pure function: no database, no AI, no clock (today is passed in).
 */
import { addDays } from './days.js';

export const METRICS = {
  mood: { label: 'Mood', higherIsBetter: true },
  stress: { label: 'Stress', higherIsBetter: false },
  sleep: { label: 'Sleep quality', higherIsBetter: true },
  motivation: { label: 'Motivation', higherIsBetter: true },
  energy: { label: 'Energy', higherIsBetter: true },
};

export const RULES = {
  recentDays: 7, // recent window: today and the 6 days before it
  baselineDays: 28, // baseline window: the 28 days before the recent window
  minBaseline: 5, // check-ins needed to form a personal baseline
  minRecent: 3, // recent check-ins needed before any comparison
  minChange: 1.0, // average shift, in scale points, in the worrying direction
  minAdverseDays: 3, // recent days that each differ from baseline by >= minChange
  minAdverseShare: 0.6, // ... and at least this share of the recent check-ins
  sdFloor: 0.5, // stops tiny baseline variance from inflating z-scores
  minZ: 1.0, // shift must also be at least 1 baseline SD
  distressDays: 3, // recent days with mood <= 2 AND stress >= 4 (absolute check)
};

const r2 = (x) => Math.round(x * 100) / 100;
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};

/** How far `value` is from `base` in the worrying direction (positive = worse). */
function adverse(metric, value, base) {
  return METRICS[metric].higherIsBetter ? base - value : value - base;
}

function fmt(n) {
  return n.toFixed(1);
}

function describeIndicator(ind) {
  const dir = METRICS[ind.metric].higherIsBetter ? 'down' : 'up';
  return (
    `${ind.label} averaged ${fmt(ind.recentMean)} over the last ${RULES.recentDays} days ` +
    `(${ind.recentCount} check-ins), ${dir} from your usual ${fmt(ind.baselineMean)}. ` +
    `It was ${dir === 'up' ? 'higher' : 'lower'} than usual on ${ind.adverseDays} of ${ind.recentCount} days.`
  );
}

/**
 * @param {Array<{day:string,mood:number,stress:number,sleep:number,motivation:number,energy:number,pressures?:string[]}>} checkIns
 * @param {string} today  'YYYY-MM-DD'
 */
export function evaluateBaseline(checkIns, today) {
  const recentStart = addDays(today, -(RULES.recentDays - 1));
  const baselineEnd = addDays(recentStart, -1);
  const baselineStart = addDays(baselineEnd, -(RULES.baselineDays - 1));

  const sorted = [...checkIns].sort((a, b) => (a.day < b.day ? -1 : 1));
  const recent = sorted.filter((c) => c.day >= recentStart && c.day <= today);
  const baseline = sorted.filter((c) => c.day >= baselineStart && c.day <= baselineEnd);

  const comparison = {
    baselineStart,
    baselineEnd,
    baselineCount: baseline.length,
    recentStart,
    recentEnd: today,
    recentCount: recent.length,
  };
  const missingRecent = RULES.recentDays - recent.length;
  const dataNote =
    missingRecent > 0
      ? `${missingRecent} of the last ${RULES.recentDays} days have no check-in. Missing days are not counted as a sign of distress.`
      : `Check-ins on all of the last ${RULES.recentDays} days.`;

  const base = {
    comparison,
    dataNote,
    indicators: [],
    flagged: [],
    needs: [],
    reasons: [],
    level: null,
    sustainedDistress: false,
    recommendedAction: null,
    rules: RULES,
  };

  if (recent.length < RULES.minRecent) {
    return {
      ...base,
      status: 'insufficient-recent',
      summary: `Not enough recent check-ins to compare (${recent.length} of ${RULES.minRecent} needed in the last ${RULES.recentDays} days).`,
    };
  }

  // Absolute safety check: several very hard days in a row matter even without a baseline.
  const distressDays = recent.filter((c) => c.mood <= 2 && c.stress >= 4).length;
  const sustainedDistress = distressDays >= RULES.distressDays;

  const hasBaseline = baseline.length >= RULES.minBaseline;
  const indicators = [];
  if (hasBaseline) {
    for (const metric of Object.keys(METRICS)) {
      const bVals = baseline.map((c) => c[metric]);
      const rVals = recent.map((c) => c[metric]);
      const bMean = mean(bVals);
      const rMean = mean(rVals);
      const change = r2(adverse(metric, rMean, bMean));
      const spread = Math.max(sd(bVals), RULES.sdFloor);
      const z = r2(change / spread);
      const adverseDays = rVals.filter((v) => r2(adverse(metric, v, bMean)) >= RULES.minChange).length;
      const flagged =
        change >= RULES.minChange &&
        z >= RULES.minZ &&
        adverseDays >= RULES.minAdverseDays &&
        adverseDays / rVals.length >= RULES.minAdverseShare;
      indicators.push({
        metric,
        label: METRICS[metric].label,
        baselineMean: r2(bMean),
        baselineSd: r2(spread),
        recentMean: r2(rMean),
        change,
        z,
        adverseDays,
        recentCount: rVals.length,
        flagged,
      });
    }
  }

  const flagged = indicators.filter((i) => i.flagged);
  const reasons = flagged.map(describeIndicator);
  if (sustainedDistress) {
    reasons.push(
      `On ${distressDays} of your last ${recent.length} check-ins, mood was very low while stress was very high.`,
    );
  }

  if (!hasBaseline && !sustainedDistress) {
    return {
      ...base,
      status: 'building-baseline',
      summary: `Building your personal baseline: ${baseline.length} of ${RULES.minBaseline} earlier check-ins needed.`,
    };
  }

  if (flagged.length === 0 && !sustainedDistress) {
    return {
      ...base,
      indicators,
      status: 'no-signal',
      summary: 'Your recent check-ins are within your usual range.',
    };
  }

  const is = (m) => flagged.some((f) => f.metric === m);
  const academicDays = recent.filter((c) =>
    (c.pressures || []).some((p) => p === 'academic' || p === 'exams'),
  ).length;
  const academicContext = academicDays / recent.length >= 0.5;

  const needs = [];
  const distress = sustainedDistress || (is('mood') && is('stress'));
  if (distress) needs.push('distress');
  if ((is('stress') || is('motivation')) && academicContext) needs.push('academic');
  if (is('motivation')) needs.push('motivation');
  if (is('sleep') || is('energy')) needs.push('sleep');
  if (is('stress') && !needs.includes('academic') && !distress) needs.push('stress');
  if (needs.length === 0) needs.push('stress'); // e.g. mood alone

  const level = distress || flagged.length >= 4 ? 'elevated' : 'attention';

  let recommendedAction;
  if (distress) {
    recommendedAction = {
      type: 'counsellor',
      text: 'Offer a confidential conversation with a counsellor.',
    };
  } else if (needs.includes('academic')) {
    recommendedAction = {
      type: 'mentor',
      text: 'Offer a conversation with the faculty mentor about academic planning.',
    };
  } else if (level === 'elevated') {
    recommendedAction = { type: 'mentor', text: 'Offer a check-in conversation with the faculty mentor.' };
  } else {
    recommendedAction = {
      type: 'self-help',
      text: 'Suggest self-help steps and keep human support one tap away.',
    };
  }

  return {
    ...base,
    status: 'signal',
    indicators,
    flagged: flagged.map((f) => f.metric),
    needs,
    reasons,
    level,
    sustainedDistress,
    recommendedAction,
    summary:
      level === 'elevated'
        ? 'Several of your check-ins have moved away from your usual pattern for a number of days.'
        : 'Some of your check-ins have moved away from your usual pattern for a number of days.',
  };
}
