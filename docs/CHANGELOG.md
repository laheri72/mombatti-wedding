# Changelog — Mohammed WEDS Fatema

## 2026-11-29 — Host Polish: Direct Guest Delete, Guest-Only Envelope Note & `.gitignore` Source Cleanup

- Added direct permanent **Delete Guest** (two-tap confirmation) inside `/admin` **Manage** drawer for any accidentally created row (updating `handleAdminDelete` in `functions/_lib/db.ts` and `functions/api/admin.ts`).
- Surfaced per-guest personal note (`guest.note` from `/api/guest?code=TOKEN`, `Cache-Control: no-store`, never exposed on `/api/stats` or without matching active token) directly inside the sealed `EnvelopeIntro` card (`data-testid="envelope-guest-note"`), and clarified its label in `/admin` (`Personal Envelope Note`).
- Added host quality-of-life polish in `/admin`: optional `Name | Seats | Personal Note` shorthand in bulk paste, counts on every filter pill, `Confirmed Seats` expected-headcount subtext, `Sent` IST timestamps, inline save feedback, and added untracked `src/assets/card/source/` raw design files to `.gitignore`.

## 2026-11-29 — Milestones D1-2 & D1-3: Full `/admin` Host Console, Session Hardening & Google Sheets Decommission

- **Full `/admin` Feature Parity & Host Tools (`D1-2`):**
  - Expanded `functions/_lib/db.ts`, `functions/api/admin.ts`, `src/lib/api.ts`, and `src/pages/Admin.tsx` (with `GuestRowCard.tsx`, `EventSettingsPanel.tsx`, and `src/lib/adminCsv.ts`) for inline editing of `displayName`, `expectedGuests` (`1..50`), and private `hostNotes`, manual host RSVP override (`Yes` / `No` / `Pending`), soft `Archive` / `Restore` (plus confirmed permanent delete only on archived entries), sort modes (`Newest`, `Recent Replies`, `Not Sent First`, `A–Z`), IST reply timestamps, live `Event Settings` (`rsvpOpen` toggle + announcement `banner`), Excel-safe UTF-8 CSV export (`Download CSV`), and chronological `rsvp_history` viewer.
- **Session Hardening & Clean Decommission (`D1-3`):**
  - Added `functions/_lib/adminAuth.ts` HMAC-SHA256 `HttpOnly; SameSite=Strict; Path=/api/admin` session cookies (`admin_login` / `admin_logout`) with `200ms` failed-login delay, eliminating raw passcode storage in browser `sessionStorage` while retaining `X-Admin-Key` compatibility.
  - Deleted legacy Google Sheets/Apps Script code (`functions/_lib/gas.ts`, `backend/Code.gs`, `backend/README.md`, `tests/unit/appsScript.test.ts`), expanded `tests/unit/dbApi.test.ts` and `tests/e2e/rsvp.spec.ts`, and tightened `tests/unit/securityBundle.test.ts`.

## 2026-11-29 — Milestone D1-1: Cloudflare D1 Backend Migration

- Added version-controlled schema migration `migrations/0001_init.sql` (`guests`, `rsvp_history`, `config` tables and covering indexes).
- Created `functions/_lib/db.ts` and switched `/api/stats`, `/api/guest`, `/api/rsvp`, and `/api/admin` Pages Functions from Google Apps Script proxy calls (`gas.ts`) to native Cloudflare D1 (`env.DB`) queries with explicit `+05:30` IST timestamps, atomic `db.batch` updates, idempotent `submissionId` handling, and `rsvp_history` audit trail logging.
- Updated `AGENTS.md` (Rule 3–4) and `docs/DECISIONS.md` (D20), replaced `tests/unit/gasProxy.test.ts` with `tests/unit/dbApi.test.ts`, and updated `tests/unit/functionsSmoke.test.ts` for D1 verification.

## 2026-11-29 — Personalized Opening Envelope, Jewel Theme & Cursor Glitter

- Lifted shared guest lookup (`fetchGuest`) into `App.tsx` (single fetch per load, zero duplicate loading steps) and preloaded `RSVP` earlier so `EnvelopeIntro` greets invited `?g=TOKEN` guests immediately on the opening sealed envelope (`For <Display Name>`) while `RSVP` renders without a secondary spinner.
- Added `JewelLoader.tsx` (rotating filigree ring around faceted ruby gem) replacing plain loading text in Suspense fallbacks and token checks, plus `.jewel-shimmer-pill` warm champagne loading shimmer.
- Added `JewelBackdrop.tsx` subtle faceted ruby/diamond background motifs and `.scene-ruby` jewel bokeh glow across `#5A0B18` scenes (`EnvelopeIntro`, `Couple`, `Venue`), `.jewel-glass` frosted parchment glass styling on `#rsvp`, `.scene-feather-edge` mask transitions on `SceneCardLayer`, and main Shaadi card translucent sheen.
- Upgraded `GoldDustCanvas.tsx` with passive cursor-trail and tap 4-point gold & ruby starlight glittering (active only in `full` motion tier, starting seamlessly on first pointer interaction or envelope dismissal, and disabled on `prefers-reduced-motion` / `lite`).
- Verified guest name display on opening envelope in `tests/e2e/rsvp.spec.ts`.

## 2026-11-29 — 1-Tap Token RSVP, Read-Only Bare Card & `/admin` Console

- Replaced the 3-step RSVP form in `src/sections/RSVP.tsx` with a zero-friction **1-tap `Yes, Inshallah` / `Can't make it` flow** for personalized `/?g=TOKEN` links (default headcount `1` and `e3` Shaadi; zero name/phone/city/headcount/wish inputs), and made the bare URL (`/` without `?g=`) a **read-only invitation card**.
- Removed unused form/schema modules (`src/lib/rsvpSchema.ts`, `src/lib/draftStorage.ts`, `tests/unit/rsvpSchema.test.ts`), eliminating `zod` from client bundles.
- Added private **`/admin` host console** (`src/pages/Admin.tsx`, lazy-loaded) and **`/api/admin`** Cloudflare Pages Function (`functions/api/admin.ts`) protected by server-side `ADMIN_KEY` (and optional `GAS_ADMIN_SECRET`) for pasting bulk guest lists, generating `?g=` links, 1-tap `Send on WhatsApp`, and tracking `Sent` / `Yes` / `No` / `Pending` status.
- Updated `backend/Code.gs` (`saveRsvp_`, `guest_` returning `currentStatus`, plus `admin_list`, `admin_bulk_add`, `admin_update`), `backend/README.md`, `docs/DECISIONS.md` (D19), unit tests (`appsScript.test.ts`, `gasProxy.test.ts`, `securityBundle.test.ts`), and E2E tests (`rsvp.spec.ts`, `qa.spec.ts`).

## 2026-11-29 — Content & Action Streamlining

- Removed `StickyNav` top bar, `GroomMessage` ("Personal Note"), and `LiveBoard` ("Blessings & Attendance") sections from `App.tsx`, keeping a ruby hairline transition between `Hero` and `Invitation` while retaining `useWeddingStats` config sync for `RSVP`.
- Removed redundant English Nikah text from `Invitation.tsx` (already presented in Lisan al-Dawat inside `03-names-parentage-block.webp`).
- Simplified `Programme.tsx` and `EventCard.tsx`: removed the timezone/end-time notice, changed `"Add all 3 functions to calendar (.ics)"` to `"Add to calendar"` downloading only the main 14 January 2027 event (`Darees & Walima`), and kept only the single `"Add to Google Calendar"` button per card.
- Removed `"Open in Maps"` / `"Share location"` buttons from `Venue.tsx` (relying on the embedded Google Maps viewer) and removed `"Share this invitation"` from `Footer.tsx`.
- Updated E2E specs (`smoke.spec.ts`, `qa.spec.ts`, `timezones.spec.ts`, `rsvp.spec.ts`).

## 2026-11-29 — M9 Polish Fixes, Transparent Assets & Scroll Choreography

- Extracted `wedding-assets.zip` into `src/assets/card/` and replaced all cropped/rectangular image placeholders and boxed containers with transparent calligraphy, cutouts, and ornaments (`bismillah-gold.webp`, `cartouche-cover.webp`, `spray-tl/tr/bl/br.webp`, `01..05` invitation-text blocks, `frame-details-gold.webp`, `mohammed.webp`, `fatema.webp`, `shaadi.webp`, `flourish-gold.webp`, and `fm-monogram.webp`), removing obsolete files under `src/assets/calligraphy`, `src/assets/ornaments`, and `src/components/Cartouche.tsx`.
- Converted sections into alternating full-bleed `card-2-invitation.webp` / `card-3-programme.webp` (`background-size: cover`, `top center` via lazy `SceneCardLayer.tsx`) and deep ruby `#5A0B18` (`.scene-ruby`) scenes (`Hero` → `GroomMessage` → `Invitation` → `Couple` → `Programme` → `Venue` → `RSVP` → `LiveBoard` → `Footer`).
- Added 4-corner Hero scroll parallax (`spray-tl/tr/bl/br` outward XY + tilt drift) with `bismillah-gold.webp` top opener, left-to-right gold `mask-image` wipe (`MaskWipeReveal`) across all 5 ordered `web/invitation-text/*.webp` blocks plus the scalloped `frame-details-gold.webp` details callout, opposing scroll convergence + rotation in `Couple.tsx` (`mohammed.webp` & `fatema.webp` toward `shaadi.webp`), `flourish-gold.webp` programme dividers, pulsing gem pin in `Venue.tsx`, and copper `fm-monogram.webp` envelope seal.
- Applied manifest `width`/`height` attributes across all assets, deferred loading for every image and scene background below the hero, fixed `.aura-cream` edge feathering and honeypot label hiding in `RSVP.tsx`, and updated `vite.config.ts` preload for `cartouche-cover`.

## 2026-11-29 — M8 Production Deployment Verification & Launch Readiness

- Verified live Cloudflare Pages deployment (`https://mombatti-wedding.pages.dev`) across production HTTP headers, `noindex,nofollow` meta, permissive `/robots.txt`, WhatsApp Open Graph preview (`/og/wedding-cover.jpg`), `/api/stats` caching (`s-maxage=20`), invalid `/api/guest` handling (`no-store`), Google Maps embed loading, and `390px`/`1280px` visual layout.
- Caught and fixed a production timing bug exposed by deferred `RSVP` chunk loading in `src/sections/RSVP.tsx`: `elapsedMs` now uses `performance.now()` (fallback `Date.now() - PAGE_LOAD_MS`) so guests who jump directly to `#rsvp` and reply quickly after lazy chunk load do not trigger the backend `>= 2500ms` anti-bot heuristic.
- Verified live browser → Cloudflare Pages Function `/api/*` → Apps Script Web App → private Google Sheet create & same-household update round-trip without leaking PII or altering public attendance counters.

## 2026-11-29 — M7 QA, Accessibility & Performance Hardening

- Added `@axe-core/playwright` accessibility and M7 QA end-to-end suite (`tests/e2e/qa.spec.ts`) covering all 5 required widths (`320`, `360`, `390`, `768`, `1280` CSS px), `Save-Data` / `lite` tier degradation, `sessionStorage` / `localStorage` disabled resilience, keyboard/reduced-motion accessibility, unapproved-wish exclusion, and public privacy guarantees.
- Added source and compiled `dist/` privacy checks in `tests/unit/securityBundle.test.ts` verifying zero occurrences of `GAS_WEBAPP_URL`, Apps Script `script.google.com`/`AKfycb` URLs, or unapproved `"Mumbaiwala"` spelling.
- Fixed WCAG 2.1 AA contrast findings flagged by axe-core: darkened `--muted-ink` to `#59423E` in `src/styles/tokens.css`, switched `GroomMessage.tsx` `"Personal Note"` heading to `var(--gold-100)` without opacity reduction, and removed scroll-fade opacity reduction in `MotionFrame.tsx`.
- Hardened mobile performance and layout stability: generated 380w `src/assets/calligraphy/cover-cartouche-sm.webp` with responsive `srcSet` and `fetchPriority="high"` in `Hero.tsx`, injected font/LCP `<link rel="preload">` tags in `vite.config.ts`, deferred `GoldDustCanvas` until envelope dismissal and deferred lazy `RSVP` preload until near-scroll/hash/invite-token/idle in `App.tsx`, and locked single-line fluid sizing on envelope/hero headings (`EnvelopeIntro.tsx`, `Hero.tsx`) to eliminate multi-line font-swap CLS (`0.188` -> `0.039`).

## 2026-11-29 — M6 Envelope Intro & Motion Polish

- Upgraded `EnvelopeIntro.tsx` into a full-screen sealed ruby envelope with FM wax seal, immediate Skip, keyboard-accessible tap-to-open reveal (`<= 2.4s`), session memory (`sessionStorage`), and auto-skip in `static` (`prefers-reduced-motion`) mode.
- Added scroll-driven motion frames via Motion `LazyMotion(domAnimation)` (`useScroll` + `useTransform` in `MotionFrame.tsx`: `ScrollProgressThread`, `MotionFrame`, `ConvergeItem` for Couple plates, `TimelineSvgDraw` path-length draw on Programme entry, and Hero cartouche scroll parallax).
- Added one-time gold shimmer (`gold-shimmer-once`), gem interaction glints (`Gem.tsx`), optional full-tier `GoldDustCanvas.tsx` (pauses when `document.hidden`), and RSVP confirmation FM seal + confetti burst.
- Added `tests/e2e/motion.spec.ts` covering tap-to-open, session persistence, and `prefers-reduced-motion` auto-skip.

## 2026-11-29 — M5 RSVP, Wishes Wall & Counters Implementation

- Added same-origin `/api/*` client (`src/lib/api.ts`) with 12s GET / 20s POST timeouts, single transient retry reusing `submissionId`, and strict no-retry for application/validation errors.
- Added Zod schema & E.164 country-code normalization (`src/lib/rsvpSchema.ts`), temporary 2-hour offline draft storage (`src/lib/draftStorage.ts`, safe when storage is disabled), and `useWeddingStats` (`src/lib/statsStore.ts`) with 60s + jitter + exponential backoff polling active only when `#wishes` is visible and tab is active.
- Implemented full 3-step household `RSVP.tsx` (lazy-loaded with Zod) supporting `?g=TOKEN` lookup, prefill, allowed-event filtering, combined `adults + kids <= maxParty` validation, `yes/maybe/no` branches, private wish textarea always visible, moderated public opt-in checkbox gated by `wishesWallEnabled`, edit flow, closed state, and WhatsApp fallback (`+91 62624 04662`).
- Implemented `LiveBoard.tsx` (`counters` + approved `wall` gated by `Config` flags, hidden when disabled) and optional announcement `banner` in `App.tsx`.
- Added unit tests (`tests/unit/rsvpSchema.test.ts`) and Playwright E2E tests (`tests/e2e/rsvp.spec.ts`).

## 2026-11-28 — M4 Countdown & Calendar Implementation

- Added `src/lib/countdown.ts` with `getCountdownParts` and a shared 1-second ticker (`subscribeSharedTicker` / `useSharedNow`) that pauses when `document.hidden` is true and refreshes on `visibilitychange`.
- Updated `src/components/Countdown.tsx` for live IST countdown (`2027-01-14T12:30:00+05:30`), wedding-day state, and post-event thank-you state (`afterEventModeAt`), keeping digits `aria-hidden` with a static screen-reader label.
- Added `src/lib/calendar.ts` and wired per-event `.ics`, combined 3-event `.ics`, and Google Calendar actions in `EventCard.tsx` and `Programme.tsx` (strict `DTSTART`-only `.ics`, 1-hour technical placeholder on Google Calendar `TEMPLATE` URL per `DECISIONS.md` D5).
- Added unit tests (`tests/unit/calendar.test.ts`, `tests/unit/countdown.test.ts`) and Playwright timezone/calendar E2E tests (`tests/e2e/timezones.spec.ts` across `UTC`, `Europe/London`, and `Asia/Kolkata`).

## 2026-11-28 — Family Confirmations Applied (D1, D2, D4, D11)

- Updated `src/data/wedding.ts`, `docs/DECISIONS.md`, and `docs/01-PRD.md`:
  - Confirmed surname spelling `"Mombatti wala"` (used in `groom.father` and `familySignoff`).
  - Updated Thursday 12:30 PM `Darees & Walima` ribbon from `"Nikah"` to `"Shaadi"`.
  - Added verified Google Maps link (`https://maps.app.goo.gl/CxNrWsPTGk9KTQDe9`) and lazy-loaded Google Maps embed in `Venue.tsx`.
  - Added approved optional WhatsApp help/fallback number (`+91 62624 04662`).

## 2026-11-28 — M3 Static Invitation & PDF Artwork Extraction

- Extracted 300 DPI page renders and cropped authentic artwork from `source/Mohammed WEDS Fatema.pdf` into `src/assets/` (`cover-cartouche.webp`, `bismillah.webp`, `invitation-header.webp`, `invitation-body.webp`, `invitation-closing.webp`, `couple-groom.webp`, `couple-ni-shaadi.webp`, `couple-bride.webp`, `fm-monogram.webp`, `spray-top-right.webp`, `spray-bottom-left.webp`, `flourish-divider.webp`) plus updated `public/og/wedding-cover.jpg` with the real cover cartouche.
- Implemented reusable components (`Cartouche.tsx`, `Gem.tsx`, `Flourish.tsx`, `EventCard.tsx`, `Countdown.tsx`, `Button.tsx`, `StickyNav.tsx`) and full static sections (`EnvelopeIntro`, `Hero`, `Invitation`, `GroomMessage`, `Couple`, `Programme`, `Venue`, `RSVP` placeholder, `LiveBoard`, `Footer`) sourced strictly from `src/data/wedding.ts`.
- Verified responsive rendering across `320`, `360`, `390`, `768`, and `1280` CSS px with zero horizontal overflow and zero broken images or console errors.

## 2026-11-28 — M2 Frontend Scaffold & Design System

- Created Vite + React + TypeScript + Tailwind CSS v4 frontend shell with approved dependencies (`motion`, `zod`, `@fontsource/{cinzel,cormorant-garamond,inter,amiri}`, `vitest`, `@playwright/test`).
- Added `src/data/wedding.ts` as the single source of truth with `GROOM_FAMILY_SURNAME = "Mombattiwala"` (flagged for groom confirmation), `Darees & Walima` with `Nikah` ribbon, `Mazaar e Najmi, Ujjain` across all three functions, `null` placeholders for unconfirmed venue/end-time fields, verbatim groom message, and Hijri casing rules.
- Added `src/styles/tokens.css`, `src/styles/globals.css`, `src/lib/time.ts` (IST `+05:30` / `Asia/Kolkata` formatting and phase helpers), `src/lib/motionTier.ts` (`static | lite | full`), and empty section shells in `src/sections/*` wrapped in `LazyMotion(domAnimation)` with lazy-loaded `RSVP`.
- Configured `vite.config.ts` to require an absolute `https://` `VITE_SITE_URL` on production builds and inject absolute Open Graph URLs into `index.html`.
- Added `public/robots.txt` (permissive `Allow: /` alongside `noindex,nofollow` meta), `public/_headers`, `public/favicon.svg`, and placeholder `public/og/wedding-cover.jpg` (removed `wrangler.toml` so Cloudflare Pages uses Dashboard environment variables instead of `wrangler.toml` override).
- Added unit tests (`tests/unit/weddingData.test.ts`, `tests/unit/functionsSmoke.test.ts`) and Playwright E2E smoke test (`tests/e2e/smoke.spec.ts`).

## 2026-11-28 — M0 Decisions & M1 Backend Implementation

- Logged family/owner decisions D1–D18 in `docs/DECISIONS.md` (confirmed `Mombattiwala` pending groom sign-off, single Thursday `Darees & Walima` slot with `Nikah` ribbon, `Mazaar e Najmi, Ujjain` across all three functions, `inviteOnly: false` default with optional `?g=TOKEN`, public counters & moderated wishes wall ON by default, 30-day retention, verbatim share message, and `source/Mohammed_WEDS_Fatema.pdf` crop plan for M3).
- Removed duplicate root `README.md` (kept `docs/README.md`).
- Aligned `docs/03-App-Flow.md` ("We'll miss you. Your duas mean a lot." and private wish textarea kept visible when `wishesWallEnabled=false`).
- Implemented M1 backend (`backend/Code.gs`, `backend/appsscript.json`, `backend/README.md`) and Cloudflare Pages Functions (`functions/_lib/gas.ts`, `functions/api/stats.ts`, `functions/api/guest.ts`, `functions/api/rsvp.ts`) with:
  - Unified token format `/^[A-Za-z0-9_-]{8,64}$/` across proxy and Apps Script.
  - Strict JSON parsing in `gas.ts` returning `502` JSON on non-JSON upstream bodies.
  - `Cache-Control: public, s-maxage=20` on `/api/stats` (200 responses) and `no-store` on other routes/errors.
  - `LockService` 8s wait (`waitLock(8000)`) and `lastSubmissionId` deduplication so retries do not double-write or bump `version`.
  - Explicit country-code E.164 phone normalization (no automatic `+91` guess on arbitrary 10-digit numbers).
  - Checkbox formatting and boolean normalization (`true` / `"TRUE"` / `"true"`) for `e1..e3` and `wallApproved`.
  - Removed `MailApp`/`NOTIFY_EMAIL` to minimize OAuth scopes.
  - Exempted edits from the 2.5s `elapsedMs` check.
- Added automated Vitest unit tests covering both `backend/Code.gs` and `functions/*`.

## 2026-11-28 — Specification v2.0

- Added corrected family details supplied by the friend, with the Mumbaiwala/Mombattiwala spelling discrepancy marked for family approval.
- Added explicit Thursday 12:30 PM Nikah / Darees & Walima decision gate.
- Added venue-per-function and unconfirmed end-time safeguards.
- Changed the recommended API route to Cloudflare Pages Functions → Apps Script to avoid depending on direct browser-to-Apps-Script CORS.
- Added token-based household identity, server-side allowed-event validation and combined party-size validation.
- Added host moderation for public wishes and disabled public counters/wishes by default.
- Reworked the motion stack to avoid unnecessary overlapping libraries.
- Added repo-wide `AGENTS.md`, decision log and milestone-based implementation prompts.

## Earlier versions

This project began with a v1 specification supplied by the project owner/friend. Preserve its original content in version control if audit history is needed; do not overwrite it in place.
