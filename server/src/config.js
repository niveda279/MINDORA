// Central configuration. Rules and routing live here as data, not buried in code.

export const MOODS = {
  Great: 1,
  Okay: 2,
  Stressed: 3,
  Overwhelmed: 4,
  'Not good': 5,
};
export const MOOD_NAMES = Object.keys(MOODS);

export const CATEGORIES = ['Academic', 'Emotional', 'Financial', 'Personal or social'];
export const URGENT_CATEGORY = 'Urgent';

// Category → who receives the case. Academic goes to the student's own mentor.
export const ROUTING = {
  Academic: { role: 'mentor', label: 'Faculty mentor', useStudentMentor: true },
  Emotional: { role: 'counsellor', label: 'Counsellor' },
  Financial: { role: 'welfare', label: 'Student welfare office' },
  'Personal or social': { role: 'support', label: 'Support staff' },
  [URGENT_CATEGORY]: { role: 'counsellor', label: 'On-call counsellor' },
};

// Operational priorities, not clinical ones.
export const PRIORITIES = {
  P1: 'Critical',
  P2: 'High',
  P3: 'Moderate',
  P4: 'Low',
};

export const CASE_STATUSES = ['open', 'assigned', 'resolved', 'reopened', 'escalated'];
export const ACTIVE_STATUSES = ['open', 'assigned', 'reopened', 'escalated'];

export const ESCALATION_HOURS = 48;
export const ESCALATION_CRON = '*/15 * * * *';
export const SMALL_GROUP_MIN = 5;

export const SUPPORT_PREFERENCES = [
  'Talk in person',
  'Talk online or by phone',
  'Message or email first',
  'Help with a study plan',
  'Send me resources to read',
];

// Fictional campus contacts for the demo; 112 and Tele-MANAS are real Indian helplines.
export const EMERGENCY_CONTACTS = [
  { name: 'Campus Security (24/7)', detail: 'Ext. 2100 · +91 00000 02100 (demo)', urgent: true },
  { name: 'Counselling Centre on-call', detail: 'Ext. 2150 · Block C, Room 104 (demo)', urgent: true },
  { name: 'Campus Health Centre', detail: 'Ext. 2120 · Open 8am–10pm (demo)' },
  { name: 'National emergency number', detail: '112' },
  { name: 'Tele-MANAS mental health helpline', detail: '14416 (free, 24/7)' },
];
