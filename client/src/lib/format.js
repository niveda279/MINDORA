export const MOODS = [
  { name: 'Great', score: 1, emoji: '😄' },
  { name: 'Okay', score: 2, emoji: '🙂' },
  { name: 'Stressed', score: 3, emoji: '😣' },
  { name: 'Overwhelmed', score: 4, emoji: '😵‍💫' },
  { name: 'Not good', score: 5, emoji: '😞' },
];
export const moodEmoji = (name) => MOODS.find((m) => m.name === name)?.emoji ?? '';

export function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso)) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export const shortDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export const dateTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();

export const STATUS_TEXT = {
  open: 'Waiting to be assigned',
  assigned: 'With your support contact',
  reopened: 'Reopened, back in the queue',
  escalated: 'Escalated to a supervisor',
  resolved: 'Resolved',
};

export const FEEDBACK_TEXT = {
  helped: 'Yes, it helped',
  'a-little': 'It helped a little',
  no: 'No, I still need support',
};
