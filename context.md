# Mindora: Project Context (rebuild, 12 Dec 2026)

**Scope source:** [rebuild.md](rebuild.md). It replaces the earlier prototype spec, which is preserved with the old code on branch `legacy-prototype` (tag `pre-rebuild-backup`). The PDF brief still describes the event and the problem.

- **Event:** ServiceNow Co-Innovation Day, Track 02 (Early Warning System). Pitch on 14 or 15 Dec 2026.
- **Tagline:** Notice. Connect. Ensure.
- **Journey:** Notice a change → Explain the signal → Connect human support → Follow up → Measure impact.
- **Scope:** the eight home-page sections in rebuild.md, and nothing else.

## Implementation decisions

| Area | Decision |
|---|---|
| Stack | MERN: React 19 + Vite + Tailwind 4 + Recharts + lucide; Express 5 + Mongoose |
| Database | `MONGODB_URI` when set, otherwise embedded MongoDB (mongodb-memory-server) persisted to `server/data/mongo`. Tests use an in-memory instance. |
| Auth | JWT in an httpOnly, SameSite=Strict cookie (8 h). bcrypt (cost 12). Public sign-up creates students only; admins create staff. |
| Roles | student, mentor, counsellor, admin. Access checks live in route scopes plus `staffCanAccess()`. |
| Check-ins | One per day per student (resubmitting updates it). Scores 1–5: mood, stress (5 = worst), sleep, motivation, energy. Optional pressure tags. The reflection is `select:false`, served only to its author, and never shared or sent to AI. Voice input uses the browser Web Speech API, with a privacy note. |
| Engine | `engine/baseline.js`, pure. Baseline = the 28 days before the recent 7-day window, with at least 5 check-ins; at least 3 recent check-ins required. An indicator counts if its mean shifts ≥ 1.0 in the adverse direction, z ≥ 1 (SD floor 0.5), and ≥ 3 adverse days making up ≥ 60% of recent check-ins. Absolute rule: mood ≤ 2 with stress ≥ 4 on ≥ 3 recent days. Needs: distress, academic, motivation, sleep, stress. Level is elevated for distress or ≥ 4 indicators. Missing days are reported, never scored. |
| Signal lifecycle | Re-evaluated on every check-in. An open signal is updated; an unreviewed one is cleared when data returns to normal. A staff dismissal suppresses re-raising for 7 days unless the level rises. |
| Recommendations | Template library per need, with a pathway (self-help, mentor or counsellor). Gemini rewrites the wording in the background; the student accepts or declines. |
| Consent | Granular (signal explanation, 14-day scores, pressures, message), plus an escalation permission. The statement text is stored. Only a snapshot of consented fields is copied onto the case. Withdrawing revokes consent and wipes the snapshot. |
| Cases | Statuses New, Contacted, In Progress, Resolved. Priority urgent, high or standard. First real contact sets `contactedAt` (stops the clock). Only staff resolve. Feedback "no" reopens; "somewhat" or "no" on an open case adds a follow-up. |
| Escalation | `runEscalation(now)`: non-urgent, New, uncontacted, older than `settings.escalationHours` (48) → moved to the least-loaded counsellor. Runs every 15 min plus at startup. Urgent cases are excluded and go unassigned to every counsellor at once. |
| Urgent | `POST /student/urgent`: no AI, deduplicated within 15 min. Public `GET /public/support-info` gives contacts to anyone. |
| AI | Gemini REST from the backend, 8 s timeout, system guardrails, plus a regex filter rejecting clinical terms. Template fallback everywhere. Used for the weekly reflection (scores only), recommendation wording, and the staff handover summary (consented fields only). |
| Analytics | Server-side suppression: 1–4 hidden; complementary suppression when exactly one cell in a totalled set is hidden. Workload per staff member shows "<5". Impact = mood in the 7 days before a request vs days 7–21 after first contact. |
| Audit | `AuditLog` stores metadata only (no text bodies). The admin view hides student names. |

## Known limits (be honest in the pitch)
- Gemini has not been tested against the live API in this build (no key available); fallbacks are tested.
- Engine thresholds are reasoned defaults, not clinically validated.
- No email or SMS notifications: staff see new and urgent cases in their queue (30 s refresh).
