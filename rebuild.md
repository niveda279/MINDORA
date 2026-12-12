MINDORA – COMPLETE PROJECT REBUILD

Track 02: Early Warning System

Act as a senior full-stack developer, AI product architect, UI/UX designer and software tester.

I want you to completely rebuild my existing project MINDORA specifically for:

TRACK 02 – EARLY WARNING SYSTEM

"Identify signs that a student may need support and enable timely human follow-up."

IMPORTANT:

- Do not extend the old application.
- Do not preserve unrelated old features, pages, components, workflows or dashboards.
- Replace the existing implementation with the new focused Mindora application.
- Remove obsolete code and unused dependencies after safely backing up the existing project.
- Do not merely redesign the frontend. Implement working frontend, backend, database and AI functionality.
- Do not add features outside the scope described below.
- Do not leave dummy buttons, nonfunctional sections or decorative-only dashboards.
- Reuse existing working integrations and credentials securely where appropriate, but never expose API keys in frontend code.
- First inspect the existing project structure, then rebuild it cleanly.

1. CORE PRODUCT VISION

MINDORA is an AI-powered student early-warning and human-support platform.

Its purpose is to:

1. Collect student wellbeing signals.
2. Understand changes in an individual's normal wellbeing pattern.
3. Detect early warning signals.
4. Explain why a signal was generated.
5. Recommend appropriate support.
6. Connect students to faculty mentors or counsellors.
7. Track human intervention and follow-up.
8. Measure whether the support actually helped.
9. Give colleges privacy-protected institutional insights.

The platform must never diagnose students or replace professional human support.

2. HOME PAGE – MOST IMPORTANT

Create a visually impressive, modern, premium landing page.

The home page must prominently display these sections as large, interactive, visually distinct sections/cards. They must be immediately visible and understandable.

Section 1: Daily Wellbeing Check-in

- Interactive emoji-based mood selection.
- Stress, sleep quality, motivation and energy indicators.
- Optional text or voice reflection.
- Quick daily check-in.
- Weekly wellbeing calendar.
- Private student reflections.
- Save check-ins to the database.

Section 2: Personal Early Warning Intelligence

- Analyse changes in each student's personal baseline.
- Identify increasing stress, declining motivation, poor sleep and energy changes.
- Detect persistent patterns rather than relying on one isolated response.
- Consider missing check-ins cautiously; absence of data must not automatically mean distress.
- Display meaningful changes through visual charts.
- Generate explainable early-warning signals.
- Show contributing factors, comparison period and recommended next action.
- Never present a signal as a medical diagnosis.

Section 3: AI-Powered Support Recommendations

- Provide personalised recommendations based on identified needs.
- Academic pressure: study planning and academic mentoring.
- Low motivation: small achievable goals.
- Sleep difficulties: healthy routine resources.
- Persistent emotional distress: counsellor support.
- Allow students to explore and accept or decline suggestions.
- AI recommendations must be supportive, responsible and non-diagnostic.

Section 4: Faculty Mentorship

- Show students their assigned faculty mentor.
- Provide consent-based support referrals.
- Mentor dashboard showing assigned cases.
- Explainable alerts and relevant support information.
- Record mentorship interactions.
- Schedule follow-ups.
- Update case status: New, Contacted, In Progress, Resolved.
- Mentors must never access private student journal entries or confidential counsellor notes.

Section 5: Confidential Counsellor Support

- Private counsellor appointment booking.
- Confidential support requests.
- Counsellor-only confidential notes.
- Appointment status and availability.
- Consent-based referrals.
- Prominent "I NEED HELP NOW" button.
- Urgent requests must route directly to configured human support contacts without depending on AI availability.
- Do not promise 24/7 support unless the institution actually provides it.

Section 6: Intervention and Follow-up

- Track what happens after an early warning signal.
- Record whether the student was contacted.
- Record whether the student accepted or declined support.
- Track follow-up dates and outcomes.
- Escalate unanswered ordinary cases according to a configurable 48-hour policy.
- Urgent cases must never wait for this ordinary escalation period.
- Display a complete intervention timeline.

Section 7: Student Wellbeing Trends

- Weekly and monthly wellbeing trends.
- Mood, stress, sleep, energy and motivation charts.
- Personal improvement milestones.
- Previous support interactions.
- AI-generated weekly reflections.
- "Did this support actually help?" feedback after an intervention.
- Students must only see their own personal wellbeing information.

Section 8: Institutional Wellbeing Intelligence

- Privacy-protected aggregate analytics.
- Department-wise wellbeing patterns.
- Common academic stress periods.
- Support request volumes.
- Resolution rates.
- Mentor and counsellor workload.
- Intervention effectiveness.
- Unresolved support case statistics.
- Suppress groups containing fewer than five students.
- Use complementary suppression where necessary to prevent indirect identification.
- Never expose individual student identities, private reflections or confidential notes.

Every section must have a meaningful interaction, relevant navigation and working functionality.

The home page must have a strong visual hierarchy, smooth scrolling, interactive cards, meaningful icons, charts, animations and responsive layouts.

Do not make it look like a generic admin dashboard.

3. USER ROLES

Implement only these four roles:

Student

- Daily check-in.
- Personal wellbeing trends.
- Personal early-warning explanations.
- AI recommendations.
- Faculty mentorship access.
- Confidential counsellor support.
- Appointment booking.
- Intervention progress and feedback.

Faculty Mentor

- View assigned and consented support cases.
- Understand explainable alerts.
- Contact students.
- Record mentorship interactions.
- Schedule follow-ups.
- Update case statuses.
- Escalate unresolved cases.

Counsellor

- View authorised counselling requests.
- Manage urgent support cases.
- Schedule appointments.
- Record confidential notes.
- Track intervention progress.
- Resolve or escalate cases.

College Administrator

- Access aggregate institutional wellbeing analytics.
- View support workload and resolution statistics.
- Manage authorised staff accounts and institutional support settings.
- Never access private student reflections or confidential counselling notes.

4. EARLY WARNING ENGINE

This is the central technical feature.

Build a transparent, explainable personal-baseline engine.

For every student:

- Maintain a rolling history of wellbeing check-ins.
- Calculate personal baseline values.
- Compare recent values with the student's own normal patterns.
- Identify persistent changes.
- Generate a support signal only when sufficient data and meaningful evidence exist.
- Display the reasons behind every signal.
- Record the time and contributing indicators.
- Avoid treating a single bad day as proof of a serious problem.
- Allow authorised staff to review and correct inappropriate signals.

Start with a reliable, explainable rule-based statistical approach. Do not claim to use machine learning unless a genuine trained model is implemented and evaluated.

5. AI INTEGRATION

Use Gemini through the backend only.

AI may:

- Generate supportive weekly reflections.
- Personalise self-help recommendations.
- Summarise authorised support information.
- Suggest suitable resources.
- Assist in drafting non-diagnostic support recommendations.

AI must NOT:

- Diagnose mental health conditions.
- Make final risk or emergency decisions.
- Automatically disclose private reflections.
- Independently close or resolve support cases.
- Replace human intervention.

Provide graceful fallback behaviour if Gemini is unavailable.

6. PRIVACY AND SECURITY

Implement:

- Secure authentication using JWT and bcrypt.
- Role-based access control.
- Student data ownership checks.
- Explicit consent before sharing relevant student information.
- Private student reflections.
- Counsellor-only confidential notes.
- Secure staff case access.
- Audit logs for sensitive actions.
- Secure API validation.
- Rate limiting where appropriate.
- Environment variables for secrets.
- No public staff or administrator registration.
- No sensitive information in client-side logs.

The urgent human-support pathway must function even if Gemini is unavailable.

7. USER INTERFACE AND EXPERIENCE

Design a premium, professional, emotionally welcoming interface.

Visual direction:

DESIGN SYSTEM – PREMIUM DARK BLUE & WHITE THEME

Use a sophisticated, modern dark navy and white visual identity throughout MINDORA.

Primary colour palette

- Deep Navy: #0B1F3A
- Midnight Blue: #102A43
- Royal Blue: #2563EB
- Pure White: #FFFFFF
- Soft White: #F8FAFC
- Light Blue: #EAF2FF

Supporting accent colours

- Teal: #14B8A6 – positive wellbeing and progress.
- Soft Purple: #8B5CF6 – AI intelligence and insights.
- Warm Amber: #F59E0B – attention and early-warning indicators.
- Coral: #F97373 – urgent support and important alerts.
- Green: #22C55E – completed interventions and positive outcomes.

Visual implementation

- Use deep navy for the navbar, hero section, sidebar and important branding elements.
- Use white and soft-white backgrounds for the main content areas.
- Use royal blue for primary buttons, active navigation and important actions.
- Use subtle blue gradients in the hero section and selected feature cards.
- Use teal and green for positive progress indicators.
- Use amber for early-warning notifications.
- Use coral sparingly for urgent support actions.
- Use purple for AI-powered recommendations and intelligence sections.

Home page design

- Create a visually striking dark navy hero section with white typography.
- Display the MINDORA logo and tagline: "Notice. Connect. Ensure."
- Show the eight core feature sections as large, interactive cards.
- Alternate white and very-light-blue section backgrounds.
- Use dark navy headings, attractive icons and subtle shadows.
- Add smooth hover effects, transitions and restrained animations.
- Make interactive emoji check-ins colourful and engaging.
- Use elegant charts with coordinated blue, teal, purple and amber colours.

Dashboard design

- Dark navy sidebar with white navigation labels.
- White main dashboard background.
- Blue active navigation states.
- Clean white cards with subtle borders and shadows.
- Clear visual distinction between normal, attention-needed and urgent statuses.
- Consistent colour meaning throughout every role dashboard.

Overall design goal

The application should look like a premium, professionally designed university wellbeing SaaS platform: trustworthy, modern, welcoming and technically sophisticated.

Avoid:

- Excessive gradients.
- Too many competing colours.
- Completely dark pages that are difficult to read.
- Neon colours.
- Childish illustrations.
- Generic template-like dashboards.

Maintain excellent readability, accessibility, responsive layouts and consistent colours across all pages.

- Modern SaaS application.
- .
- Rounded interactive cards.
- Clean typography.
- Interactive emoji components.
- Animated charts.
- Clear status indicators.
- Smooth transitions.
- Accessible colour contrast.
- Responsive desktop, tablet and mobile layouts.

Home page:

- Strong MINDORA branding.
- Clear tagline: "Notice. Connect. Ensure."
- Prominent Track 02 purpose.
- Eight interactive feature sections listed above.
- Clear login/register navigation.
- A visible urgent support entry point.

After login, show a dashboard appropriate to the user's role.

8. TECHNICAL STACK

Prefer the existing stack where practical:

Frontend:

- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide icons

Backend:

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcryptjs
- Gemini API through the backend

Keep the code modular, maintainable and well organised.

9. DATABASE AND FUNCTIONALITY

Create only the necessary models and relationships for:

- Users and roles.
- Student wellbeing check-ins.
- Personal baseline and warning signals.
- Support recommendations.
- Support cases.
- Consent records.
- Mentorship interactions.
- Counsellor appointments and confidential notes.
- Follow-ups and intervention outcomes.
- Institutional aggregate analytics.
- Audit history.

All important actions must persist in MongoDB and remain available after refreshing or logging in again.

10. REQUIRED END-TO-END WORKFLOW

Implement and verify this complete workflow:

1. A student registers and logs in.
2. The student completes daily wellbeing check-ins.
3. The system stores the check-ins.
4. The early-warning engine analyses changes from the student's baseline.
5. An explainable signal is generated when appropriate.
6. The student receives relevant recommendations.
7. An authorised human support pathway is offered.
8. The student gives consent where required.
9. A mentor or counsellor receives the appropriate case.
10. The staff member records the intervention.
11. Follow-up is scheduled and tracked.
12. The student provides feedback on whether the support helped.
13. Wellbeing progress is updated.
14. The administrator sees only privacy-protected aggregate insights.

Also test the urgent-help pathway independently of Gemini.

11. TESTING AND COMPLETION REQUIREMENTS

Do not stop after generating pages.

Test:

- Registration and login for all roles.
- Role-based permissions.
- Daily check-in and persistence.
- Baseline calculations.
- Early-warning explanations.
- AI recommendations.
- Consent and data visibility.
- Faculty mentorship.
- Confidential counselling.
- Urgent support routing.
- Follow-up and escalation.
- Student wellbeing charts.
- Institutional privacy suppression.
- Database persistence.
- Responsive design.
- Production build.

Fix genuine errors before declaring completion.

Do not fabricate test results. Clearly distinguish tests actually executed from tests not yet performed.

FINAL INSTRUCTION

Build a complete, functional and polished MINDORA application focused exclusively on Track 02 – Early Warning System.

The eight home-page sections are the complete product scope.

Do not add unrelated modules, social feeds, gamification systems, generic chatbots, unrelated academic management features or unnecessary AI agents.

Do not leave unfinished placeholders.

Prioritise the central journey:

NOTICE A CHANGE → EXPLAIN THE SIGNAL → CONNECT HUMAN SUPPORT → FOLLOW UP → MEASURE IMPACT.

The final application must convincingly demonstrate how early identification leads to timely and meaningful human support.