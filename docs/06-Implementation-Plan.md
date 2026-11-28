# 06 — Implementation Plan and CLI-Agent Orchestration

**Version:** 2.0 · 28 November 2026  
**Target soft launch:** 8–10 December 2026  
**Wedding:** Thursday, 14 January 2027, 12:30 PM IST

---

## 1. Working model

| Role | Owner | Responsibility |
|---|---|---|
| Product owner | You | Gather family decisions, own repo/accounts, run agent, test on devices |
| Builder | Your CLI AI agent | Implement one milestone at a time |
| Reviewer/architect | ChatGPT in this conversation | Review code summaries, screenshots, tests, UX and architecture; prepare the next prompt |
| Content approver | Groom + one family reviewer | Approve names, programme, religious assets, venue and final copy |

Do not ask the agent to “build the whole wedding website”. That produces large, hard-to-review diffs and tends to invent missing details.

### Milestone loop

1. Give the agent one prompt below.
2. Agent inspects repo and reads all relevant `/docs`.
3. Agent implements only that milestone.
4. Agent runs typecheck, lint, unit tests, build and relevant E2E tests.
5. Agent reports changed files, tests, bundle size, known gaps and screenshots.
6. You share the report/screenshots here for review.
7. Fix issues before proceeding; commit and tag the milestone.

## 2. Timeline

| Dates | Phase | Deliverable |
|---|---|---|
| 28–30 Nov | M0 · Decisions/assets | Confirm names, Thursday wording, venue, guest model, religious assets |
| 30 Nov–2 Dec | M1 · Backend | Google Sheet, Apps Script, Pages Function proxy, live browser integration test |
| 2–3 Dec | M2 · Scaffold | Vite app, design tokens, type-safe event data, empty section shell |
| 3–5 Dec | M3 · Static design | Hero, invitation, message, couple, programme, venue |
| 5–6 Dec | M4 · Time/calendar | Countdown, date handling, ICS/Google calendar actions |
| 6–7 Dec | M5 · RSVP | Token lookup, form, server validation, Sheet writes, private dashboard |
| 7–8 Dec | M6 · Motion/polish | Envelope, selected reveals, visual effects, responsive refinement |
| 8–9 Dec | M7 · QA | Real phones, accessibility, performance, spelling and data QA |
| 9–10 Dec | M8 · Launch | Cloudflare production deployment, WhatsApp preview, soft launch |
| 10 Dec–14 Jan | Live operations | Monitor Sheet, approve wishes, send family reminders, backup |
| 15 Jan onward | After event | Thank-you mode, export and data retention |

Do not sacrifice RSVP correctness or device QA to add optional animation.

## 3. M0 — decisions and assets (owner + family)

Resolve these before public release:
1. Confirm `Mumbaiwala` spelling for father/family sign-off against original card.
2. Confirm the Thursday 12:30 PM guest-facing label and whether Nikah is part of the same slot.
3. Confirm whether all three functions are at Mazaar e Najmi.
4. Get exact map pin / entrance / address.
5. Confirm event end-times only if calendar durations are needed; otherwise leave blank.
6. Decide invite-only vs open RSVP.
7. Prepare one Guests row per invited household: display name, max party, allowed events, optional expected phone.
8. Decide if event attendance applies to the whole household or individual family members.
9. Confirm RSVP deadline and public contact number (or explicitly omit them).
10. Obtain designer assets / verified Lisan al-Dawat text and obtain family sign-off.

### Asset request to designer

Ask for transparent PNG/SVG/PSD/AI sources for:
- couple name calligraphy;
- FM monogram;
- Bismillah and original-script invitation block;
- gold scalloped frame;
- ruby gems;
- corner leaves;
- geometric pattern;
- original font names if licensed for web use.

If the designer cannot supply layers, use clean crops from the PDF. Do not ask an image model to recreate Arabic calligraphy.

## 4. Milestones — copy/paste prompts

### M1 — Backend and same-origin proxy

```text
Task M1 — Build and test the RSVP backend only.

Read:
- docs/05-Backend-Schema.md
- docs/02-TRD.md sections 1, 5, 12, 13, 14
- AGENTS.md

Implement:
1. backend/Code.gs and backend/appsscript.json from the Backend Schema.
2. A private Google Sheet setup and host README with the manual Google UI steps.
3. Cloudflare Pages Functions:
   - functions/_lib/gas.ts
   - functions/api/stats.ts
   - functions/api/guest.ts
   - functions/api/rsvp.ts
4. The Functions must call Apps Script server-to-server and follow ContentService redirects.
5. The browser must never fetch the Apps Script /exec URL directly.
6. Add tests for:
   - stats response allow-list (no PII),
   - valid token lookup,
   - invalid/inactive token,
   - valid RSVP,
   - same token submitted again updates the same row,
   - invalid phone,
   - adult + kids over maxParty,
   - disallowed event,
   - no response with attendance selected,
   - honeypot filled,
   - consent missing,
   - rsvpOpen false,
   - hostNotes/wallApproved preserved correctly.
7. Add a manual browser test page or instructions to test from the actual Cloudflare Preview origin.

Do not build the frontend. Do not log RSVP payloads. Do not claim it works until a real browser request reaches the test Google Sheet. Report all manual actions required from me.
```

**Owner actions:** create Sheet, run setup, add test Guests, deploy GAS, configure `GAS_WEBAPP_URL` in Cloudflare Pages Functions, test from Preview URL.

### M2 — Scaffold and design system

```text
Task M2 — Create the frontend shell and design system.

Read:
- docs/02-TRD.md sections 2–4, 6, 7, 10
- docs/04-UIUX-Brief.md sections 1–4, 6, 8–10
- AGENTS.md

Create Vite + React + TypeScript + Tailwind app.
Add only approved dependencies: motion, zod, Vitest, Playwright and Fontsource fonts.
Do not install GSAP or Lenis at this stage.
Create src/data/wedding.ts with approved facts and null/TODO fields for unresolved facts.
Create tokens.css, globals.css, time helpers, motion-tier helper and empty section components.
Add basic SEO/OG metadata, noindex meta and a permissive robots.txt (do not Disallow all).
Add Cloudflare Pages configuration and a Functions route smoke-test.
Show folder tree, tests and initial JS bundle size.
```

### M3 — Static sections before animation

```text
Task M3 — Build the complete static invitation; no motion yet.

Read:
- docs/01-PRD.md sections 4–7
- docs/03-App-Flow.md section 1
- docs/04-UIUX-Brief.md sections 5–6

Build Envelope static state, Hero, Invitation, GroomMessage, Couple, Programme, Venue, RSVP placeholder, Footer.
Use only src/data/wedding.ts.
Use original assets supplied in src/assets; do not generate or retype religious calligraphy.
The first viewport must communicate couple, date, time and primary actions.
Programme uses the exact supplied names, dates and start times. Omit end-times.
Do not show an unverified map pin or unapproved family spelling.
Mobile-first at 360/390 px, then tablet/desktop.
Provide full-page screenshots and list unresolved content.
```

### M4 — Countdown and calendar

```text
Task M4 — Implement all time-dependent behaviour.

Read docs/02-TRD.md section 4–5 and docs/03-App-Flow.md section 8.
Implement a shared one-second countdown ticker (pause when document is hidden).
Main target: 2027-01-14T12:30:00+05:30.
Format display in Asia/Kolkata regardless of visitor timezone.
Event states must not assume end-times. Use Upcoming/Started/Past rules only.
Build .ics and Google Calendar links using confirmed DTSTART only; omit DTEND while unknown.
Add unit tests for UTC conversions:
e1 = 20270113T043000Z
e2 = 20270113T140000Z
e3 = 20270114T070000Z
Test display while the browser timezone is UTC, Europe/London and Asia/Kolkata.
```

### M5 — RSVP and wishes

```text
Task M5 — Build the complete RSVP user journey.

Read docs/03-App-Flow.md sections 3–7, docs/05-Backend-Schema.md sections 2–7, docs/02-TRD.md sections 5, 13 and 14.
Implement /api/* client calls only; never call Apps Script directly from the browser.
Implement token lookup, household prefill, allowed event choices, combined party-size limit, yes/maybe/no branches, consent, pending wish moderation state, success/edit/closed/network-error states.
The backend is the authority. Tamper with a request in tests and prove that the server rejects over-limit adults+kids and disallowed events.
Implement temporary offline draft handling with a short expiry and an explicit WhatsApp fallback. Do not claim an unconfirmed submission succeeded.
Implement public counters/wishes as hidden when their Config flags are false.
Run Playwright tests through a mocked API and manual tests through the actual Preview URL + Sheet.
```

### M6 — Envelope and motion polish

```text
Task M6 — Add restrained motion to the finished static experience.

Read docs/04-UIUX-Brief.md sections 5 and 7–10 and docs/02-TRD.md section 6.
Implement in this order:
1. Tap-to-open envelope with FM seal, visible Skip and session memory.
2. Cartouche reveal and section opacity/transform reveals.
3. One-time gold shimmer on selected details.
4. SVG flourish draw on programme entry.
5. Gem glints on selected interactions.
6. Optional tiny gold dust particles only in full tier.
7. RSVP confirmation seal animation.

Respect prefers-reduced-motion, lite mode, hidden tabs and low-end devices.
Do not add Lenis or GSAP unless a real design requirement cannot be met with current tools and you explain the bundle/performance cost.
Keep the interface readable and interactive during animation.
```

### M7 — QA, accessibility and family proof

```text
Task M7 — Production hardening and visual QA.

Run:
- typecheck, lint, unit tests, E2E tests, build
- Playwright at 320, 360, 390, 768, 1280 px
- axe or equivalent accessibility checks
- Lighthouse mobile
- visual screenshots of every section

Verify:
1. Family approved names/sign-off.
2. Thursday 12:30 wording and venue assumptions.
3. Hijri date labels exactly as approved.
4. No visible placeholder end-times or guessed map pins.
5. Religious text uses original/verified assets.
6. public API exposes no personal data.
7. unapproved wishes never appear.
8. RSVP and edit writes reach the correct Sheet row.
9. WhatsApp preview shows approved OG card.
10. Android + iPhone WhatsApp in-app browser.
11. reduced motion, 2G/slow connection and storage-disabled cases.

Produce a QA report with pass/fail, screenshots, bundle sizes and known risks. Do not hide failures.
```

### M8 — Deploy

```text
Task M8 — Prepare and verify production deployment.

Read docs/02-TRD.md sections 9, 12, 13, 15.
Configure Cloudflare Pages:
- build command: npm run build
- output: dist
- Functions deployed from /functions
- production GAS_WEBAPP_URL set in Functions environment
- public VITE_SITE_URL set only if required
- no secrets in repo or client bundle
Verify:
- production /api/stats
- production token lookup
- test RSVP and same-token edit
- WhatsApp Open Graph preview
- noindex present but robots.txt does not block the preview crawler
- cache headers and CSP do not break Functions/Maps
- production screenshots at 390 and 1280
Do not announce launch until the real test RSVP is confirmed in the private Sheet.
```

## 5. Launch checklist

### Content
- [ ] Groom's father/family spelling confirmed.
- [ ] Groom/b​​ride parentage confirmed.
- [ ] Thursday 12:30 PM wording approved.
- [ ] Venue for each function confirmed.
- [ ] Map pin/entrance checked by a family member.
- [ ] Hijri date labels match the card/family approval.
- [ ] Original religious text asset approved by a family reviewer.
- [ ] Groom's Roman Gujarati message is verbatim.

### RSVP and privacy
- [ ] Guest tokens generated and tested.
- [ ] Every household has the correct allowed event IDs/max party.
- [ ] Combined adults + kids limit is enforced on server.
- [ ] Sheet is private.
- [ ] Public counters/wishes are only enabled with family approval.
- [ ] Approved wishes show first name/city only.
- [ ] No phone/email/token/host note in public API.
- [ ] RSVP deadline/close switch tested.
- [ ] Backup/export procedure understood.

### Technical
- [ ] Browser calls `/api/*`; no direct Apps Script fetch.
- [ ] Real Pages Function → Apps Script → Sheet round-trip works.
- [ ] Same-token edit updates one row.
- [ ] WhatsApp Android and iPhone tests pass.
- [ ] Calendar time conversions pass.
- [ ] WhatsApp preview card displays correct OG artwork.
- [ ] noindex present; robots.txt does not block preview fetch.
- [ ] Lighthouse and accessibility report reviewed.
- [ ] reduced-motion and slow-network modes work.
- [ ] No critical console errors.

## 6. Groom's WhatsApp share message

Use the groom's supplied message verbatim if sending the full message. For a shorter share, obtain approval before changing wording. The site URL should be personalised per household where tokens are enabled:

```text
Assalamo Alaikum Ya Habibi! ❤️

Alhamdolillah, Aakhir Kaar Mara Shadi No Waqat Awi Gayo Che!

Dawat Namo Moklo Che — aa link par khol ne RSVP zaroor karjo 👇
https://<your-site>.pages.dev/?g=<PRIVATE_TOKEN>

Aapne Awanuj Che, Koi Bahano Nai Chale! 😂
Inshallah An-qareeb Mulaqaat thase! 🥳
```

The shorter version is a proposed edit, not the original verbatim message. Ask the groom to approve the Gujarati wording.

## 7. Live-operations runbook

| When | Action |
|---|---|
| Weekly | Review Dashboard; check yes/maybe/no and event-wise attendance |
| Weekly | Make a private backup copy of the Sheet |
| After each wish update | Review pending wishes; approve only appropriate entries |
| 31 December (approx. T−14) | Send personal WhatsApp reminder to non-responders if family wants |
| 7 January | Content freeze; close RSVP or set deadline if instructed |
| 12 January | Optional “Tomorrow, Inshallah” banner |
| 13 January | Confirm first/second event-day details and keep site stable |
| 14 January | Avoid non-critical deploys; keep venue and schedule visible |
| 15 January | Thank-you mode |
| By family-approved retention date | Export privately, archive/delete personal records and disable RSVP endpoint |

## 8. Immediate next action

Do **M0** first: send the short decision list to the groom/family and request the designer's original assets. Then run M1 to prove the full browser → Cloudflare Function → Apps Script → Sheet path before investing time in the visual build.
