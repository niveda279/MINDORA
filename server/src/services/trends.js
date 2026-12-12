import { CheckIn, SupportCase, Recommendation } from '../models/index.js';
import { addDays, monthKey, weekStart, diffDays } from '../engine/days.js';
import { METRICS } from '../engine/baseline.js';

const KEYS = Object.keys(METRICS);
const r1 = (x) => Math.round(x * 10) / 10;

function average(rows) {
  if (!rows.length) return null;
  const out = { n: rows.length };
  for (const k of KEYS) out[k] = r1(rows.reduce((a, c) => a + c[k], 0) / rows.length);
  return out;
}

function groupBy(rows, keyFn) {
  const m = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}

/** A student's own trends. Callers must pass the authenticated student's id. */
export async function studentTrends(studentId, today) {
  const since = addDays(today, -182);
  const rows = await CheckIn.find({ student: studentId, day: { $gte: since } })
    .select('day mood stress sleep motivation energy')
    .sort({ day: 1 })
    .lean();

  const daily = [];
  for (let i = 29; i >= 0; i--) {
    const d = addDays(today, -i);
    const c = rows.find((r) => r.day === d);
    daily.push(c ? { day: d, ...pick(c) } : { day: d });
  }

  const weekly = [];
  const byWeek = groupBy(rows, (r) => weekStart(r.day));
  const thisWeek = weekStart(today);
  for (let i = 11; i >= 0; i--) {
    const w = addDays(thisWeek, -7 * i);
    weekly.push({ period: w, ...(average(byWeek.get(w) || []) || { n: 0 }) });
  }

  const monthly = [];
  const byMonth = groupBy(rows, (r) => monthKey(r.day));
  const months = [...new Set([...Array(6)].map((_, i) => monthKey(addDays(today, -30 * (5 - i)))))];
  for (const m of months) monthly.push({ period: m, ...(average(byMonth.get(m) || []) || { n: 0 }) });

  const calendar = [];
  for (let i = 34; i >= 0; i--) {
    const d = addDays(today, -i);
    const c = rows.find((r) => r.day === d);
    calendar.push({ day: d, mood: c?.mood ?? null });
  }

  const milestones = await computeMilestones(studentId, rows, today);
  const supportImpact = await computeSupportImpact(studentId, rows);

  return { today, daily, weekly, monthly, calendar, milestones, supportImpact, total: rows.length };
}

function pick(c) {
  return { mood: c.mood, stress: c.stress, sleep: c.sleep, motivation: c.motivation, energy: c.energy };
}

async function computeMilestones(studentId, rows, today) {
  const out = [];
  const total = await CheckIn.countDocuments({ student: studentId });
  for (const n of [5, 10, 25, 50, 100]) {
    if (total >= n) out.push({ key: `total-${n}`, kind: 'consistency', text: `${n} check-ins completed` });
  }

  // Longest run of consecutive days.
  let best = 0;
  let run = 0;
  let prev = null;
  for (const r of rows) {
    run = prev && diffDays(r.day, prev) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = r.day;
  }
  if (best >= 5) out.push({ key: 'streak', kind: 'consistency', text: `${best} days in a row checked in` });

  // Improvement: last 7 days against the 7 before, per indicator.
  const last = average(rows.filter((r) => r.day > addDays(today, -7)));
  const before = average(rows.filter((r) => r.day > addDays(today, -14) && r.day <= addDays(today, -7)));
  if (last && before && last.n >= 3 && before.n >= 3) {
    for (const k of KEYS) {
      const better = METRICS[k].higherIsBetter ? last[k] - before[k] : before[k] - last[k];
      if (better >= 0.5) {
        out.push({
          key: `improved-${k}`,
          kind: 'improvement',
          text: `${METRICS[k].label} ${METRICS[k].higherIsBetter ? 'up' : 'down'} from ${before[k]} to ${last[k]} this week`,
        });
      }
    }
  }

  const accepted = await Recommendation.countDocuments({ student: studentId, status: 'accepted' });
  if (accepted > 0) out.push({ key: 'accepted', kind: 'support', text: `Took up ${accepted} support suggestion${accepted > 1 ? 's' : ''}` });
  const helped = await SupportCase.countDocuments({ student: studentId, 'feedback.helped': { $in: ['yes', 'somewhat'] } });
  if (helped > 0) out.push({ key: 'helped', kind: 'support', text: `Support that helped: ${helped} conversation${helped > 1 ? 's' : ''}` });
  return out;
}

/** Mood and stress in the 7 days before a request against days 7–21 after first contact (time for support to work). */
async function computeSupportImpact(studentId, rows) {
  const cases = await SupportCase.find({ student: studentId, contactedAt: { $ne: null } })
    .select('type createdAt contactedAt feedback status')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();
  const iso = (d) => d.toISOString().slice(0, 10);
  return cases.map((c) => {
    const start = iso(c.createdAt);
    const contact = iso(c.contactedAt);
    const before = average(rows.filter((r) => r.day < start && r.day >= addDays(start, -7)));
    const after = average(rows.filter((r) => r.day >= addDays(contact, 7) && r.day < addDays(contact, 21)));
    const enough = before && after && before.n >= 2 && after.n >= 3;
    return {
      caseId: String(c._id),
      type: c.type,
      status: c.status,
      helped: c.feedback?.helped || null,
      before: enough ? before : null,
      after: enough ? after : null,
    };
  });
}

export { average };
