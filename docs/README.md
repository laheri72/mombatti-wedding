# Mohammed WEDS Fatema — Wedding Website Specification Pack

**Version:** 2.0  
**Prepared:** 28 November 2026  
**Wedding date:** Thursday, 14 January 2027  
**Target public launch:** 8–10 December 2026  
**Status:** Build-ready product/design specification; backend code is a reference implementation and must pass the stated tests before production.

## What this pack contains

| File | Purpose |
|---|---|
| `01-PRD.md` | Product goals, approved content, feature scope, decisions |
| `02-TRD.md` | Architecture, frontend stack, API routes, time and performance rules |
| `03-App-Flow.md` | Guest, RSVP, host and error-state journeys |
| `04-UIUX-Brief.md` | Visual identity, storyboard, interactions, motion and accessibility |
| `05-Backend-Schema.md` | Google Sheets schema, Apps Script reference code, API contract and security |
| `06-Implementation-Plan.md` | Milestones, CLI-agent prompts, QA and launch runbook |
| `DECISIONS.md` | Family approval log for unresolved details |
| `CHANGELOG.md` | Specification and implementation changes |
| `AGENTS.md` | Repo-wide rules for the CLI coding agent |

## Read order

1. Read this file.
2. Read `AGENTS.md`.
3. Read documents 01–06 in order.
4. Start with **M0 — decisions and assets** in `06-Implementation-Plan.md`.
5. Build one milestone at a time. Do not ask the agent to build the entire site in one prompt.

## Important corrections from v1

- The updated working groom-family spelling is **Mumbaiwala**, supplied in the friend's correction. The original invitation artwork/text layer appears to use a different spelling (read as *Mombattiwala* in the prior extraction). The groom/family must confirm the exact English spelling for the father's name and family sign-off before launch.
- Apps Script `ContentService` is not a browser CORS solution. The frontend must call same-origin Cloudflare Pages Functions; those functions call Apps Script server-to-server. Do not point browser `fetch()` directly at the Apps Script `/exec` URL.
- Adult and child counts must be validated together against the household's maximum party size. A per-field clamp is not sufficient.
- Personalised invitation codes must be validated on the server and must control allowed functions and household size.
- Public wishes must be host-moderated before they appear. Guest opt-in alone is not moderation.
- Event end-times are not present on the card. Do not show or imply placeholder end-times as confirmed schedule information.
- A `noindex` meta tag is not access control. The invitation is shareable; private RSVP data stays behind the backend.
- Do not use `robots.txt: Disallow: /` by default because crawlers need to fetch the page to read WhatsApp Open Graph metadata. Keep `noindex` and test the actual WhatsApp preview.

## Current source-of-truth hierarchy

1. **Latest written corrections from the groom/friend** for corrected family names and details.
2. The supplied wedding invitation PDF for printed programme, date, time, and design.
3. The groom's exact Gujarati/Roman Gujarati invitation message supplied in chat.
4. Explicitly approved decisions recorded in `01-PRD.md` and `DECISIONS.md` (create this file in the repo during M0).

Where sources conflict, the documents mark the discrepancy. The agent must not silently choose.

## Do not mistake specification for deployment

This pack does not create a Google Sheet, deploy Apps Script, configure Cloudflare, or publish the website. It provides the build instructions and a reference backend implementation. All code must be run, tested, reviewed, and deployed by the CLI agent and project owner.
