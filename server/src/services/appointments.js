import { Appointment, User } from '../models/index.js';
import { addDays, dayOfWeek, zonedToUtc, dayKey } from '../engine/days.js';
import { HttpError } from '../middleware/validate.js';

const DEFAULT_AVAILABILITY = { days: [1, 2, 3, 4, 5], start: '10:00', end: '16:00', slotMinutes: 45 };
const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const fromMin = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

export function availabilityOf(counsellor) {
  return counsellor.availability?.days ? counsellor.availability : DEFAULT_AVAILABILITY;
}

/** Bookable slots for the next `days` days, minus anything already booked. */
export async function listSlots(counsellor, { now = new Date(), days = 14, timeZone }) {
  const av = availabilityOf(counsellor);
  const today = dayKey(now, timeZone);
  const booked = await Appointment.find({
    counsellor: counsellor._id,
    status: { $in: ['requested', 'confirmed'] },
    start: { $gte: now },
  })
    .select('start')
    .lean();
  const taken = new Set(booked.map((b) => new Date(b.start).getTime()));
  const out = [];
  for (let i = 0; i < days; i++) {
    const day = addDays(today, i);
    if (!av.days.includes(dayOfWeek(day))) continue;
    const slots = [];
    for (let t = toMin(av.start); t + av.slotMinutes <= toMin(av.end); t += av.slotMinutes) {
      const start = zonedToUtc(day, fromMin(t), timeZone);
      if (start.getTime() <= now.getTime() + 60 * 60 * 1000) continue; // at least 1 h notice
      if (taken.has(start.getTime())) continue;
      slots.push({ start: start.toISOString(), end: new Date(start.getTime() + av.slotMinutes * 60000).toISOString(), time: fromMin(t) });
    }
    if (slots.length) out.push({ day, slots });
  }
  return { slotMinutes: av.slotMinutes, days: out };
}

/** Throws unless `start` is a free, published slot for this counsellor. */
export async function assertBookable(counsellorId, start, { timeZone, now = new Date() }) {
  const counsellor = await User.findOne({ _id: counsellorId, role: 'counsellor', active: true });
  if (!counsellor) throw new HttpError(400, 'That counsellor is not available.');
  const { days, slotMinutes } = await listSlots(counsellor, { now, timeZone, days: 21 });
  const iso = new Date(start).toISOString();
  const ok = days.some((d) => d.slots.some((s) => s.start === iso));
  if (!ok) throw new HttpError(409, 'That time is no longer available. Please pick another slot.');
  return { counsellor, end: new Date(new Date(start).getTime() + slotMinutes * 60000) };
}

/** For staff-scheduled appointments: just make sure the counsellor is not double-booked. */
export async function assertNoOverlap(counsellorId, start, end, excludeId) {
  const clash = await Appointment.findOne({
    counsellor: counsellorId,
    status: { $in: ['requested', 'confirmed'] },
    start: { $lt: end },
    end: { $gt: start },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
  if (clash) throw new HttpError(409, 'You already have an appointment at that time.');
}
