# MINDORA · Notice. Connect. Ensure.

**Track 02 – Early Warning System.** Identify signs that a student may need support and enable timely human follow-up.

Full requirements: [rebuild.md](rebuild.md) · Decisions: [context.md](context.md) · Status: [progress.md](progress.md)

## Run it

```bash
npm install
npm run seed          # demo institution (stop the server first if it is running)
npm run build && npm start      # one URL: http://localhost:4000
```

For development with hot reload: `npm run dev` (API on :4000, Vite on http://localhost:5173).

| Command | What it does |
|---|---|
| `npm test` | Engine, privacy-suppression and full API journey tests (in-memory MongoDB) |
| `npm run seed` | Resets the database to the demo institution |
| `npm run build` | Production build of the client, served by Express |

### Configuration (`server/.env`, see `server/.env.example`)

| Variable | Default | Notes |
|---|---|---|
| `MONGODB_URI` | empty | Empty starts an **embedded MongoDB** with data in `server/data/mongo` (kept between runs). Set an Atlas or local URI for real deployments. |
| `GEMINI_API_KEY` | empty | Backend only. Without it every AI feature uses its template fallback. |
| `GEMINI_MODEL` | `gemini-2.5-flash` | |
| `JWT_SECRET` | dev: generated into `server/data/` | **Required** when `NODE_ENV=production`. |
| `ALLOW_TIME_SIMULATION` | on in dev, off in prod | Enables the admin "simulate hours" option on the escalation check. |

## Demo accounts (seeded, fictional)

Password for every seeded account: `Mindora@2026`

| Role | Email | Notes |
|---|---|---|
| Student | `ananya.sharma@student.mindora.edu` | One check-in away from a signal |
| Student | `sneha.kulkarni@student.mindora.edu` | Counselling in progress, appointment booked |
| Faculty mentor | `meera.rao@mindora.edu` | Ananya's mentor |
| Faculty mentor | `arjun.iyer@mindora.edu` | Has Rahul's unanswered request (30 h old) |
| Counsellor | `priya.nair@mindora.edu`, `daniel.thomas@mindora.edu` | |
| Administrator | `admin@mindora.edu` | |

Students can also register themselves. Staff accounts are created only by an administrator.

## Demo script (Notice → Explain → Connect → Follow up → Measure)

1. **Home page.** Show the eight sections. Move the sliders in *Try the real engine*: a single bad day gives no signal; several days do.
2. **Ananya → Daily check-in.** Choose 😐 Okay, stress 4, sleep 2, motivation 2, energy 3, tag *Coursework*, save. The signal appears with its reasons, comparison period and suggestions.
3. **Support → Talk to my mentor.** In the consent screen choose what to share, tick *I agree*, and send.
4. **Meera.** Open Ananya's case: the explanation and summary come from consented data only. Record a meeting, schedule a follow-up, confirm the signal, and mark it resolved.
5. **Ananya → Support.** Answer *Did this support actually help?* ("Not yet" reopens the case.)
6. **I need help now** (any student page). It alerts every counsellor at once, with no AI involved. Sign in as Daniel or Priya: the case tops the queue.
7. **Admin → Support settings → Escalation check**, simulate 24 h: Rahul's unanswered request moves from Prof. Iyer to the counselling team.
8. **Admin → Institutional insights.** Aggregates only; *Design* (3 students) is hidden, and one more group is hidden by complementary suppression.

## Architecture

```
server/  Express 5 · Mongoose · JWT (httpOnly cookie) + bcrypt · zod validation · rate limits · helmet
  src/engine/     baseline.js (early-warning rules, pure) · privacy.js (suppression) · days.js
  src/services/   signals, recommendations, ai (Gemini + guardrails + fallbacks), cases, appointments,
                  trends, analytics, audit
  src/routes/     auth · public · student · staff (mentor + counsellor) · admin
  src/jobs/       escalation.js (runEscalation(now); node-cron every 15 min)
  seed/ test/
client/  React 19 · Vite · Tailwind 4 · React Router · Axios · Recharts · lucide-react
  src/home/       landing page + 8 interactive sections
  src/pages/      student/ · shared/ (staff cases + case workspace) · mentor/ · counsellor/ · admin/
```

The early-warning engine is **rule-based and statistical, not machine learning**. See `server/src/engine/baseline.js` and the "How Mindora decides" panel in the app.

The previous prototype is preserved on GitHub: branch `legacy-prototype` and tag `pre-rebuild-backup`.
