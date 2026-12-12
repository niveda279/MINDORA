import { SupportCase, User, Interaction } from '../models/index.js';

export function timelineEntry(user, type, text, visibleToStudent = true) {
  return {
    at: new Date(),
    type,
    actorRole: user?.role || 'system',
    actorName: user?.name || 'Mindora',
    text,
    visibleToStudent,
  };
}

/** Active counsellor with the fewest open cases. */
export async function leastLoadedCounsellor(excludeId) {
  const counsellors = await User.find({ role: 'counsellor', active: true }).select('_id name');
  const pool = counsellors.filter((c) => String(c._id) !== String(excludeId || ''));
  const list = pool.length ? pool : counsellors;
  if (!list.length) return null;
  const loads = await Promise.all(
    list.map(async (c) => ({
      c,
      n: await SupportCase.countDocuments({ assignedTo: c._id, status: { $ne: 'Resolved' } }),
    })),
  );
  loads.sort((a, b) => a.n - b.n);
  return loads[0].c;
}

/** Can this staff member work on this case? */
export function staffCanAccess(user, supportCase) {
  if (!supportCase) return false;
  const assigned = String(supportCase.assignedTo?._id || supportCase.assignedTo || '') === String(user._id);
  if (user.role === 'mentor') return assigned && supportCase.assignedRole === 'mentor';
  if (user.role === 'counsellor') {
    if (supportCase.assignedRole !== 'counsellor') return false;
    // Unassigned urgent requests go to the whole counselling team.
    return assigned || !supportCase.assignedTo;
  }
  return false;
}

/** Marks first contact: stops the escalation clock. */
export async function recordFirstContact(supportCase, user) {
  if (!supportCase.contactedAt) {
    supportCase.contactedAt = new Date();
    if (supportCase.status === 'New') supportCase.status = 'Contacted';
    if (!supportCase.assignedTo) supportCase.assignedTo = user._id; // claiming an urgent request
    supportCase.timeline.push(timelineEntry(user, 'contacted', `${user.name} made first contact.`));
  }
}

export async function interactionsFor(caseId) {
  return Interaction.find({ supportCase: caseId }).populate('staff', 'name role').sort({ occurredAt: -1 }).lean();
}
