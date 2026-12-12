import cron from 'node-cron';
import { SupportCase, User, getSettings } from '../models/index.js';
import { leastLoadedCounsellor, timelineEntry } from '../services/cases.js';

/**
 * Ordinary cases with no first contact after the configured period (default
 * 48 h) are escalated. Urgent cases are excluded: they go straight to the whole
 * counselling team and never wait for this clock.
 *
 * - Mentor case → reassigned to the least-loaded counsellor (the student agreed
 *   to this in the consent statement).
 * - Counsellor case → reassigned to another counsellor if one is free, and
 *   marked escalated so administrators see it in the unresolved figures.
 */
export async function runEscalation(now = new Date()) {
  const settings = await getSettings();
  const cutoff = new Date(now.getTime() - settings.escalationHours * 3600000);
  const due = await SupportCase.find({
    priority: { $ne: 'urgent' },
    status: 'New',
    contactedAt: null,
    'escalation.escalated': { $ne: true },
    createdAt: { $lte: cutoff },
  });

  const escalated = [];
  for (const c of due) {
    const from = c.assignedTo;
    const prev = from ? await User.findById(from).select('name role') : null;
    const target = await leastLoadedCounsellor(c.assignedRole === 'counsellor' ? from : null);
    const reason = `No first contact within ${settings.escalationHours} hours.`;
    c.escalation = { escalated: true, at: now, reason, auto: true, from, level: 'counselling-team' };
    c.priority = 'high';
    if (target) {
      c.assignedTo = target._id;
      c.assignedRole = 'counsellor';
      if (c.type === 'mentor') c.type = 'counsellor';
    }
    c.timeline.push(
      timelineEntry(
        null,
        'escalated',
        `${reason} ${prev ? `Moved from ${prev.name}` : 'Moved'} to ${target ? target.name : 'the counselling team'} so someone reaches you sooner.`,
      ),
    );
    await c.save();
    escalated.push({ id: String(c._id), to: target?.name || null });
  }
  return { checkedAt: now, escalationHours: settings.escalationHours, escalated };
}

export function scheduleEscalation() {
  const task = cron.schedule('*/15 * * * *', () => {
    runEscalation().catch((err) => console.error('[escalation] run failed', err.message));
  });
  runEscalation().catch((err) => console.error('[escalation] initial run failed', err.message));
  return task;
}
