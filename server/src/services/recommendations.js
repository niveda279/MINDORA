import { Recommendation } from '../models/index.js';
import { personaliseRecommendation } from './ai.js';

export const LIBRARY = {
  academic: {
    title: 'Make a calmer study plan with your mentor',
    description:
      'Academic pressure seems to be building. A short planning conversation with your faculty mentor can help you sort deadlines and decide what matters most this week.',
    steps: [
      'List every deadline in the next two weeks',
      'Split the biggest task into 45-minute blocks',
      'Book 15 minutes with your mentor to agree priorities',
    ],
    pathway: 'mentor',
  },
  motivation: {
    title: 'Set three small, achievable goals',
    description:
      'Motivation has dipped lately. Small wins are easier to start than big plans, and finishing one rebuilds momentum.',
    steps: [
      'Pick three tasks you can finish in under 20 minutes each',
      'Do the easiest one first',
      'Note what you finished in tomorrow’s check-in',
    ],
    pathway: 'self-help',
  },
  sleep: {
    title: 'Build a steadier sleep routine',
    description:
      'Your sleep and energy have been lower than usual. A consistent wind-down time often helps more than extra hours.',
    steps: [
      'Choose a fixed wind-down time for the next five nights',
      'Put screens away 30 minutes before bed',
      'Keep wake-up time within an hour, even on weekends',
    ],
    pathway: 'self-help',
  },
  stress: {
    title: 'Take short reset breaks',
    description:
      'Stress has been higher than your usual for several days. Short planned breaks can lower the pressure during busy stretches.',
    steps: [
      'Plan a 5-minute break every 90 minutes of work',
      'Step outside or walk once a day',
      'Write down the one thing worrying you most, then the next small step',
    ],
    pathway: 'self-help',
  },
  distress: {
    title: 'Talk confidentially with a counsellor',
    description:
      'Several hard days in a row deserve real support. A counsellor can listen and help you work out next steps, in confidence.',
    steps: [
      'Book a confidential appointment at a time that suits you',
      'Bring anything you want to talk about; nothing needs preparing',
      'If you need someone right now, use "I need help now"',
    ],
    pathway: 'counsellor',
  },
};

function contextFor(signal) {
  return (signal.indicators || [])
    .filter((i) => i.flagged)
    .map((i) => `${i.label} ${i.baselineMean}→${i.recentMean}`)
    .join('; ');
}

/** Creates template recommendations for any of the signal's needs not yet suggested, then personalises them in the background. */
export async function createRecommendationsForSignal(signal) {
  const existing = await Recommendation.find({ signal: signal._id }).select('need');
  const have = new Set(existing.map((r) => r.need));
  const created = [];
  for (const need of signal.needs) {
    if (have.has(need) || !LIBRARY[need]) continue;
    created.push(
      await Recommendation.create({ student: signal.student, signal: signal._id, need, ...LIBRARY[need] }),
    );
  }
  if (created.length) {
    const context = contextFor(signal);
    Promise.all(
      created.map(async (rec) => {
        const text = await personaliseRecommendation(rec, context);
        if (text) await Recommendation.updateOne({ _id: rec._id }, { description: text, source: 'ai' });
      }),
    ).catch(() => {});
  }
  return created;
}
