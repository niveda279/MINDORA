# Mindora

A campus wellbeing early-support prototype that puts the student first. Spec: [context.md](context.md) · Plan: [progress.md](progress.md)

## Run it

```bash
npm install          # once, from the repo root
npm run dev          # API on :4000 + Vite on http://localhost:5173 (hot reload)
```

For a production-style run on one URL (this is how to demo it):

```bash
npm run build && npm start   # http://localhost:4000
```

| Command | What it does |
|---|---|
| `npm test` | Rule engine, routing, escalation, analytics and full API journey tests |
| `npm run seed` | Reset `server/data/db.json` to the demo scenario |
| Login page → **Reset demo data** | Same as above, from the UI (`POST /api/demo/reset`) |

## Demo logins
Hard-coded: **Ananya Sharma** (student), **Dr. Meera Rao** (mentor), **Campus Admin**. The "Demo:" switcher in the header changes role in one click.

## Demo script (about 4 minutes)
1. Reset the demo data and log in as Ananya. Her chart shows 4 seeded check-ins.
2. **Check in**: choose *Stressed*, *Academic*, type a short note, save.
3. The nudge appears with her own message to herself. Choose **Yes, I need support**.
4. Consent screen: it routes to Dr. Meera Rao. Tick "I agree" and click **Share and request support**.
5. Switch to **Mentor**. Open Ananya's case and show the handover summary and shared data. Click **Schedule meeting**.
6. Switch to **Student**. Under "Did it help?", choose **It helped a little**. The case stays open with a follow-up.
7. Switch to **Mentor**. Click **Simulate 48 hours**. Rahul's unanswered case escalates to Dr. K. Menon.
8. Switch to **Admin**: totals only, and *Urgent* stays hidden because it has fewer than 5 requests.

"I Need Help Now" (bottom right on every student screen) creates a P1 case and shows emergency contacts.

## Layout
```
server/  Express API · src/rules (nudge engine) · src/routing · src/ai (summary, template for now)
         src/jobs (48h escalation + node-cron) · src/store (JSON repository) · seed/ · test/
client/  React + Vite + Tailwind + Recharts · src/pages · src/components · src/lib
```

## Not wired up yet
- **LLM summary**: `server/src/ai/summary.js` exposes `setSummaryProvider()`. Until a provider is registered, summaries come from the template (labelled "Auto-generated from form").
- **ServiceNow**: covered only on the pitch slide (see context.md §9).
