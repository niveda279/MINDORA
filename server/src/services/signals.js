import { CheckIn, Signal, getSettings } from '../models/index.js';
import { evaluateBaseline, RULES } from '../engine/baseline.js';
import { addDays, dayKey } from '../engine/days.js';
import { createRecommendationsForSignal } from './recommendations.js';

const LEVEL_RANK = { attention: 1, elevated: 2 };

export async function todayKey(now = new Date()) {
  const s = await getSettings();
  return dayKey(now, s.timezone);
}

export async function loadEngineInput(studentId, today) {
  const from = addDays(today, -(RULES.recentDays + RULES.baselineDays));
  return CheckIn.find({ student: studentId, day: { $gte: from, $lte: today } })
    .select('day mood stress sleep motivation energy pressures')
    .sort({ day: 1 })
    .lean();
}

/**
 * Runs the engine for one student and keeps their Signal records in step:
 * creates a signal when evidence appears, updates an open one, and clears an
 * unreviewed one once check-ins return to the usual range.
 */
export async function evaluateStudent(studentId, now = new Date()) {
  const today = await todayKey(now);
  const input = await loadEngineInput(studentId, today);
  const result = evaluateBaseline(input, today);

  const open = await Signal.findOne({ student: studentId, status: { $in: ['active', 'confirmed'] } }).sort({
    createdAt: -1,
  });

  let signal = open;
  if (result.status === 'signal') {
    const fields = {
      level: result.level,
      needs: result.needs,
      indicators: result.indicators,
      reasons: result.reasons,
      sustainedDistress: result.sustainedDistress,
      recommendedAction: result.recommendedAction,
      comparison: result.comparison,
      dataNote: result.dataNote,
      lastEvaluatedAt: now,
    };
    if (open) {
      Object.assign(open, fields);
      await open.save();
    } else {
      // Respect a recent staff dismissal unless things have clearly got worse.
      const dismissed = await Signal.findOne({
        student: studentId,
        status: 'dismissed',
        'review.at': { $gte: new Date(now.getTime() - 7 * 86400000) },
      }).sort({ 'review.at': -1 });
      if (!dismissed || LEVEL_RANK[result.level] > LEVEL_RANK[dismissed.level]) {
        signal = await Signal.create({ student: studentId, ...fields });
      } else {
        signal = null;
      }
    }
    if (signal) await createRecommendationsForSignal(signal);
  } else if (result.status === 'no-signal' && open && open.status === 'active') {
    open.status = 'cleared';
    open.clearedAt = now;
    await open.save();
    signal = null;
  }

  return { result, signal };
}
