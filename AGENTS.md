# AGENTS.md — Mohammed WEDS Fatema

You are the implementation agent for a real family wedding invitation. Read the entire `/docs` pack before changing code.

## Product truth

- Product: a bespoke, mobile-first digital wedding invitation that feels like the supplied ruby/cream/gold printed card opening into a living invitation.
- Wedding: **Thursday, 14 January 2027, 12:30 PM IST**, at **Mazaar e Najmi, Ujjain**.
- Programme:
  - Wednesday, 13 January 2027, 10:00 AM — Katha & Mama Mosala.
  - Wednesday, 13 January 2027, 7:30 PM — Darees & Pannat.
  - Thursday, 14 January 2027, 12:30 PM — Darees & Walima; Nikah relationship is awaiting final confirmation.
- Working family spelling supplied by the friend: **Mufaddal Bhai Mumbaiwala**. The original card extraction appears to differ. Do not publish the disputed spelling until the groom/family approves it.
- Groom's message must be copied verbatim from `01-PRD.md`. Do not rewrite the groom's voice.
- Arabic/Urdu/Lisan al-Dawat religious passages and honorific lines must come from designer-supplied image assets or family-verified source text. Never reconstruct them from OCR, memory, or an AI guess.

## Non-negotiable engineering rules

1. **Facts come from one file:** `src/data/wedding.ts`. Components must not hardcode names, dates, times, programme labels, venue, family sign-off, or contact details.
2. **No invented information:** do not invent event end-times, map coordinates, contact numbers, dress code, accommodation, parking, family relationships, or religious text. Use explicit `TODO` / hidden states until approved.
3. **Backend path:** browser → same-origin `/api/*` Cloudflare Pages Functions → Cloudflare D1 SQLite (`DB` binding). Do not expose DB bindings or secrets directly to the browser.
4. **No secrets in Vite variables:** `VITE_*` values are public. `ADMIN_KEY` and Cloudflare D1 bindings (`DB`) belong in Cloudflare Pages Functions environment configuration only.
5. **Privacy:** never expose phone, email, invite-token lists, internal host data, or unapproved wishes from public endpoints (`/`, `/api/stats`). Guest-specific envelope notes are returned exclusively to the bearer of that guest's valid `?g=TOKEN` via `no-store` `/api/guest`.
6. **Invitation codes:** random, unguessable, server-validated. Enforce active state, allowed event IDs, and maximum party size on the server.
7. **RSVP counts:** `adults + kids` must be validated as one total against `maxParty`. Do not merely clamp each field independently.
8. **No fake real-time:** describe the public board as near-live polling. Poll only while the board is visible and the tab is active.
9. **No unmoderated public content:** wishes appear only when the guest opted in and a host has approved them.
10. **All dates use explicit IST offsets:** store ISO-8601 values with `+05:30`; format for display with `Asia/Kolkata`.
11. **No placeholder end-times in the visible UI:** if end-times are unknown, omit them. Calendar entries may contain only the confirmed start time; explain that the calendar app may assign a default duration.
12. **Respect `prefers-reduced-motion`:** skip the opening animation and disable particles/parallax/smooth motion where appropriate.
13. **Mobile first:** the primary test environment is a mid-range Android phone opened inside WhatsApp.
14. **Free-only:** no paid APIs, paid fonts, paid animation plugins, or paid domains are required. A custom domain is optional and may cost money.
15. **No autoplay audio:** there is no background music in v1.

## Stack and dependency discipline

Use:
- Vite + React + TypeScript.
- Tailwind CSS plus CSS variables for design tokens.
- `motion` (`motion/react`) for component/reveal motion.
- Zod for matching client-side validation.
- Vitest for unit tests; Playwright for end-to-end tests.
- Fontsource/self-hosted fonts: Cinzel, Cormorant Garamond, Inter, Amiri. Add Noto Nastaliq Urdu only if verified Urdu text must be rendered as live text.
- Native browser scrolling. Do not add Lenis by default.
- Do not add GSAP by default. First prove that CSS + Motion cannot achieve the design. Ask before adding another animation framework.
- Custom SVG ornaments and a tiny optional particle canvas; no large animation/video assets.

## Build workflow

- One milestone per agent task. Never implement all milestones in one request.
- Before coding, inspect the existing repository and preserve its conventions.
- Keep commits small and reversible.
- After every milestone run:
  - `npm run typecheck`
  - `npm run lint`
  - `npm run test`
  - `npm run build`
  - `npm run e2e` when applicable
- Attach screenshots at 360, 390, 768, and 1280 CSS pixels.
- Report bundle sizes, console errors, failed tests, and anything still mocked.
- Update `/docs/CHANGELOG.md` with changes/deviations.
- If a document contains `OPEN`, `TBD`, or `TODO`, do not guess. Keep the affected UI hidden or visibly marked in the private preview and ask the project owner.
- Do not claim an integration works until it has been tested from the deployed Cloudflare preview in a real browser.

## Definition of done

A milestone is complete only when:
- code compiles and tests pass;
- the intended viewport screenshots are provided;
- no console errors remain;
- source content matches the approved data file;
- responsive, reduced-motion, keyboard and error states are checked;
- security-sensitive data is not present in browser bundles or public API responses;
- known gaps are listed honestly.
