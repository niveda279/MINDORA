export const MOODS = [
  { value: 1, emoji: '😞', label: 'Very low', color: '#F97373' },
  { value: 2, emoji: '😕', label: 'Low', color: '#FDBA74' },
  { value: 3, emoji: '😐', label: 'Okay', color: '#FCD34D' },
  { value: 4, emoji: '🙂', label: 'Good', color: '#5EEAD4' },
  { value: 5, emoji: '😄', label: 'Great', color: '#22C55E' },
];

export const SCALES = {
  stress: { label: 'Stress', low: 'Calm', high: 'Very stressed', icon: 'Gauge', inverted: true },
  sleep: { label: 'Sleep quality', low: 'Poor', high: 'Restful', icon: 'Moon' },
  motivation: { label: 'Motivation', low: 'None', high: 'High', icon: 'Target' },
  energy: { label: 'Energy', low: 'Drained', high: 'Energised', icon: 'Zap' },
};

export const METRIC_COLORS = {
  mood: '#2563EB',
  stress: '#F59E0B',
  sleep: '#8B5CF6',
  motivation: '#14B8A6',
  energy: '#0B1F3A',
};

export const METRIC_LABELS = { mood: 'Mood', stress: 'Stress', sleep: 'Sleep', motivation: 'Motivation', energy: 'Energy' };

export const PRESSURES = [
  { value: 'academic', label: 'Coursework' },
  { value: 'exams', label: 'Exams' },
  { value: 'personal', label: 'Personal' },
  { value: 'health', label: 'Health' },
  { value: 'financial', label: 'Money' },
  { value: 'other', label: 'Something else' },
];

export const NEED_LABELS = {
  academic: 'Academic pressure',
  motivation: 'Low motivation',
  sleep: 'Sleep and energy',
  stress: 'Rising stress',
  distress: 'Several hard days',
};

export const SHARE_OPTIONS = [
  { key: 'signalSummary', label: 'The early-warning explanation', hint: 'Which check-ins changed, by how much, and over which days' },
  { key: 'scoreTrend', label: 'My check-in scores from the last 14 days', hint: 'Numbers only: mood, stress, sleep, motivation, energy' },
  { key: 'pressures', label: 'What has been weighing on me', hint: 'The topics you tagged, such as coursework or exams' },
  { key: 'message', label: 'A personal message', hint: 'Anything you would like them to know before they contact you' },
];

export const DRAFT_KEY = 'mindora:checkin-draft';
