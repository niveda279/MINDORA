/**
 * Gemini, called from the backend only. Every function here has a template
 * fallback, so nothing in Mindora depends on the AI being available.
 *
 * The AI never sees private reflections, never diagnoses, and never decides
 * risk, escalation or case outcomes.
 */
import { config } from '../config.js';

const GUARDRAILS = `You support a university student wellbeing service.
Rules you must follow:
- Never diagnose, name, or suggest any medical or mental-health condition.
- Never mention medication or treatment.
- Do not speculate beyond the data given. Do not make risk or emergency judgements.
- Warm, plain, non-clinical language. Address the student as "you" unless told otherwise.
- Keep it short. No headings, no markdown, no lists unless asked.`;

// Outputs that drift into clinical territory are discarded and the template is used.
const UNSAFE = /\b(diagnos\w*|depress\w*|disorder\w*|bipolar|ptsd|adhd|ocd|psychosis|medicat\w*|antidepress\w*|suicid\w*|self[- ]harm\w*|clinical\w*|symptom\w*|therapy for)\b/i;

let provider = null; // injectable for tests

export function setAiProvider(fn) {
  provider = fn;
}

export function aiAvailable() {
  return Boolean(provider || config.gemini.apiKey);
}

async function callGemini(prompt, maxOutputTokens) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), config.gemini.timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: GUARDRAILS }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens,
          ...(/flash/.test(config.gemini.model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || null;
  } finally {
    clearTimeout(timer);
  }
}

/** Returns safe AI text, or null when AI is unavailable, fails, or the output is unsafe. */
export async function generateText(prompt, { maxOutputTokens = 300 } = {}) {
  if (!aiAvailable()) return null;
  try {
    const text = provider ? await provider(prompt) : await callGemini(prompt, maxOutputTokens);
    if (!text || text.length < 20) return null;
    if (UNSAFE.test(text)) {
      console.warn('[ai] output rejected by safety filter; using template');
      return null;
    }
    return text.replace(/\*\*/g, '').trim();
  } catch (err) {
    console.warn('[ai] unavailable, using template:', err.name === 'AbortError' ? 'timeout' : err.message);
    return null;
  }
}

// ---------- Weekly reflection (scores only, never reflection text) ----------

export function weeklyReflectionTemplate(stats) {
  if (stats.count === 0) {
    return 'No check-ins yet this week. Whenever you are ready, a 30-second check-in helps you see your own patterns.';
  }
  const best = stats.bestMetric ? `${stats.bestMetric.label.toLowerCase()} held up best` : '';
  const hardest = stats.hardestMetric
    ? `${stats.hardestMetric.label.toLowerCase()} was the hardest area`
    : '';
  const parts = [
    `You checked in ${stats.count} time${stats.count === 1 ? '' : 's'} this week.`,
    best && hardest ? `Your ${best}, while ${hardest}.` : '',
    stats.moodChange !== null
      ? stats.moodChange >= 0.3
        ? 'Your mood was a little brighter than the week before.'
        : stats.moodChange <= -0.3
          ? 'Your mood dipped compared with the week before, which is worth being gentle with yourself about.'
          : 'Your mood was steady compared with the week before.'
      : '',
    'One small, kind step for next week: protect one regular wind-down time each evening.',
  ];
  return parts.filter(Boolean).join(' ');
}

export async function weeklyReflection(stats) {
  const prompt = `Write a 3-sentence supportive weekly reflection for a student, based only on these self-reported check-in averages (1–5 scales; stress: 5 = very stressed, others: 5 = very good).
This week: ${JSON.stringify(stats.thisWeek)} from ${stats.count} check-ins.
Previous week: ${JSON.stringify(stats.lastWeek)}.
Note one thing that went well, one area to be gentle with, and one small practical step for next week.`;
  const text = await generateText(prompt, { maxOutputTokens: 220 });
  return text ? { text, source: 'ai' } : { text: weeklyReflectionTemplate(stats), source: 'template' };
}

// ---------- Recommendation personalisation ----------

export async function personaliseRecommendation(rec, context) {
  const prompt = `Rewrite this wellbeing suggestion for a student in 2 warm sentences, personalised to the context. Keep the same meaning and do not add new advice.
Suggestion: "${rec.title}: ${rec.description}"
Context (self-reported changes against the student's own usual pattern): ${context}`;
  return generateText(prompt, { maxOutputTokens: 160 });
}

// ---------- Staff case summary (consented fields only) ----------

export function caseSummaryTemplate(shared, type) {
  const lines = [];
  if (type === 'urgent') {
    lines.push('Urgent support request raised by the student through "I need help now". Contact the student directly.');
  }
  if (shared?.signal?.reasons?.length) {
    const thirdPerson = shared.signal.reasons.slice(0, 2).join(' ').replace(/\byour\b/g, 'their').replace(/\bYour\b/g, 'Their');
    lines.push(`Early-warning signal (${shared.signal.level}): ${thirdPerson}`);
  } else if (type !== 'urgent') {
    lines.push('The student requested support directly. No early-warning details were shared.');
  }
  if (shared?.pressures?.length) lines.push(`The student mentioned pressure from: ${shared.pressures.join(', ')}.`);
  if (shared?.message) lines.push('The student added a personal message (shown below).');
  lines.push('Self-reported check-ins only. This is not an assessment. Please follow up in person.');
  return lines.join(' ');
}

export async function caseSummary(shared, type) {
  if (type === 'urgent') return { text: caseSummaryTemplate(shared, type), source: 'template' }; // never wait on AI
  const prompt = `Write a 3-sentence handover note for a university ${type === 'counsellor' ? 'counsellor' : 'faculty mentor'} about a student who asked for support. Refer to "the student". Use only this information the student agreed to share:
${JSON.stringify({ signal: shared?.signal ? { level: shared.signal.level, reasons: shared.signal.reasons, needs: shared.signal.needs } : null, pressures: shared?.pressures, hasPersonalMessage: Boolean(shared?.message) })}
Describe what changed against the student's own usual pattern and suggest a gentle way to open the conversation. Do not quote the personal message.`;
  const text = await generateText(prompt, { maxOutputTokens: 220 });
  return text ? { text, source: 'ai' } : { text: caseSummaryTemplate(shared, type), source: 'template' };
}
