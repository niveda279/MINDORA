import cron from 'node-cron';
import { ESCALATION_CRON, ESCALATION_HOURS } from '../config.js';

const HOUR_MS = 60 * 60 * 1000;
const WAITING_STATUSES = ['open', 'assigned', 'reopened'];

/** An ordinary (non-P1) case nobody has responded to within 48h. */
export function isOverdue(c, now) {
  if (c.priority === 'P1') return false; // emergencies have their own immediate human path
  if (!WAITING_STATUSES.includes(c.status)) return false;
  if (c.respondedAt) return false;
  const clockStart = new Date(c.reopenedAt ?? c.createdAt).getTime();
  return now - clockStart >= ESCALATION_HOURS * HOUR_MS;
}

/**
 * The single escalation rule. The cron job calls it with the real time; the
 * "Simulate 48 hours" button calls it with now + 48h. Both run the same logic.
 */
export function runEscalation(store, now = Date.now(), { simulated = false } = {}) {
  const supervisor = store.users().find((u) => u.role === 'supervisor');
  const overdue = store.listCases().filter((c) => isOverdue(c, now));
  const at = new Date().toISOString();

  return overdue.map((c) =>
    store.updateCase(c.id, {
      status: 'escalated',
      escalated: true,
      escalatedAt: at,
      escalatedTo: supervisor?.id ?? null,
      history: [
        ...(c.history ?? []),
        {
          at,
          type: 'escalated',
          by: 'system',
          text: `No response within ${ESCALATION_HOURS} hours. Escalated to ${supervisor?.name ?? 'supervisor'}${simulated ? ' (simulated)' : ''}.`,
        },
      ],
    }),
  );
}

export function startEscalationCron(store) {
  return cron.schedule(ESCALATION_CRON, () => {
    const escalated = runEscalation(store);
    if (escalated.length) console.log(`[escalation] escalated ${escalated.length} case(s)`);
  });
}

export const SIMULATED_JUMP_MS = ESCALATION_HOURS * HOUR_MS;
