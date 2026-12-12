import { User } from '../models/index.js';

/** Mentor in the same department with the fewest mentees, else any active mentor. */
export async function pickMentor(department) {
  const mentors = await User.find({ role: 'mentor', active: true }).select('_id department');
  if (!mentors.length) return null;
  const pool = mentors.filter((m) => m.department === department);
  const list = pool.length ? pool : mentors;
  const loads = await Promise.all(
    list.map(async (m) => ({ m, n: await User.countDocuments({ role: 'student', mentor: m._id }) })),
  );
  loads.sort((a, b) => a.n - b.n);
  return loads[0].m._id;
}
