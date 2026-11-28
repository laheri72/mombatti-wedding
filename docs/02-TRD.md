# 02 — Technical Requirements Document (TRD)

**Version:** 2.0 · 28 November 2026  
**Audience:** project owner and CLI coding agent  
**Read with:** `01-PRD.md`, `05-Backend-Schema.md`, `AGENTS.md`

---

## 1. Architecture

### Required request path

```text
Guest browser
    |
    | same-origin GET/POST /api/*
    v
Cloudflare Pages (static Vite build)
    |
    v
Cloudflare Pages Functions (same-origin API proxy)
    |
    | server-to-server fetch; follows ContentService redirects
    v
Google Apps Script Web App
    |
    v
Private Google Sheet
```

**Do not have the browser call the Apps Script `/exec` URL directly.**

Google Apps Script Content Service serves text/JSON and redirects its output to a one-time `script.googleusercontent.com` URL. Google's documentation explicitly tells HTTP clients to follow that redirect and shows JSONP for direct browser GET calls. A `text/plain` request may avoid a CORS preflight, but it does not itself grant CORS permission to read the response. The Pages Function proxy avoids this browser-to-GAS CORS dependency. See the official references in §15.

### Why Pages Functions are included

- The website still serves static assets from Cloudflare Pages.
- Browser requests go to the same origin (`/api/stats`, `/api/guest`, `/api/rsvp`).
- The Function makes the GAS request server-to-server and returns JSON to the browser.
- `GAS_WEBAPP_URL` is stored as a Cloudflare Pages Function environment variable, never in `VITE_*`.
- Cloudflare's Free plan currently has a shared allowance of 100,000 Workers requests per day for Pages Functions/Workers; static asset requests are free and unlimited. Recheck limits before launch.

## 2. Stack

| Area | Choice | Rule |
|---|---|---|
| App | Vite + React + TypeScript | Static SPA |
| Styling | Tailwind CSS + CSS custom properties | Design tokens from UI/UX brief |
| Motion | `motion` / `motion/react` | First-choice motion library |
| Animation extras | CSS + hand-authored SVG | Avoid animation-framework overload |
| Scroll | Native browser scrolling | Do not add Lenis in v1 |
| Timeline draw | CSS/SVG; optional GSAP only after a reviewed prototype | Do not add GSAP pre-emptively |
| Validation | Zod | Mirror server-side rules |
| Fonts | Fontsource/self-hosted: Cinzel, Cormorant Garamond, Inter, Amiri | Noto Nastaliq Urdu only if verified live Urdu text is used |
| Icons | Custom SVG ornaments; Lucide only for utility icons | Avoid icon clutter |
| Tests | Vitest + Playwright | Unit + browser workflow |
| Hosting | Cloudflare Pages + Pages Functions | Free plan; no custom domain required |
| RSVP database | Google Sheets | Private source of truth |
| Backend | Google Apps Script Web App | Sheet-bound script |
| Map | Verified Google Maps link/embed | No API key; do not guess coordinates |

Do not install GSAP, Lenis, a heavy form library, a carousel package, a particle library and multiple icon libraries all at once. This is a one-page invitation, not a motion-design framework demo.

## 3. Repository layout

```text
wedding-site/
├── AGENTS.md
├── docs/
│   ├── README.md
│   ├── 01-PRD.md
│   ├── 02-TRD.md
│   ├── 03-App-Flow.md
│   ├── 04-UIUX-Brief.md
│   ├── 05-Backend-Schema.md
│   └── 06-Implementation-Plan.md
├── functions/
│   ├── _lib/gas.ts
│   └── api/
│       ├── stats.ts
│       ├── guest.ts
│       └── rsvp.ts
├── backend/
│   ├── Code.gs
│   └── appsscript.json
├── public/
│   ├── og/
│   │   └── wedding-cover.jpg
│   ├── favicon.svg
│   ├── robots.txt
│   └── _headers
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── data/wedding.ts
│   ├── lib/
│   │   ├── time.ts
│   │   ├── countdown.ts
│   │   ├── calendar.ts
│   │   ├── api.ts
│   │   ├── rsvpSchema.ts
│   │   └── motionTier.ts
│   ├── sections/
│   │   ├── EnvelopeIntro.tsx
│   │   ├── Hero.tsx
│   │   ├── Invitation.tsx
│   │   ├── GroomMessage.tsx
│   │   ├── Couple.tsx
│   │   ├── Programme.tsx
│   │   ├── Venue.tsx
│   │   ├── RSVP.tsx
│   │   ├── LiveBoard.tsx
│   │   └── Footer.tsx
│   ├── components/
│   │   ├── Cartouche.tsx
│   │   ├── Countdown.tsx
│   │   ├── Gem.tsx
│   │   ├── Flourish.tsx
│   │   ├── EventCard.tsx
│   │   └── Button.tsx
│   ├── assets/
│   │   ├── original-card/
│   │   ├── calligraphy/
│   │   ├── ornaments/
│   │   └── patterns/
│   └── styles/
│       ├── tokens.css
│       └── globals.css
├── tests/
│   ├── unit/
│   └── e2e/
└── package.json
```

## 4. Single source of event truth

Create `src/data/wedding.ts` and export typed data. This is the only frontend source for names, event labels, start times, Hijri labels, venue, copy and feature switches.

Suggested shape (mark unresolved fields as `null`; do not put guesses here):

```ts
export const wedding = {
  siteTitle: "Mulla Mohammed weds Fatema",
  monogram: "FM",
  timeZone: "Asia/Kolkata",
  locale: "en-IN",
  groom: {
    name: "Mulla Mohammed",
    father: "Mufaddal Bhai Mumbaiwala", // working correction; family approval required
  },
  bride: {
    name: "Fatema",
    father: "Shaikh Mustafa Bhai Rampurawala",
  },
  familySignoff: "Mumbaiwala family na salaam", // confirm against card/family
  venue: {
    name: "Mazaar e Najmi",
    city: "Ujjain",
    address: null,      // family-supplied exact address only
    mapsUrl: null,      // family-verified pin only
    mapsSearchUrl: "https://www.google.com/maps/search/?api=1&query=Mazaar%20e%20Najmi%2C%20Ujjain",
  },
  events: [
    {
      id: "e1",
      name: "Katha & Mama Mosala",
      startsAt: "2027-01-13T10:00:00+05:30",
      endsAt: null,
      hijriLabel: "6th Shaban ul karim",
      venueId: "main-venue", // only after same-venue confirmation
    },
    {
      id: "e2",
      name: "Darees & Pannat",
      startsAt: "2027-01-13T19:30:00+05:30",
      endsAt: null,
      hijriLabel: "6th Shaban ul karim",
      venueId: "main-venue",
    },
    {
      id: "e3",
      name: "Darees & Walima",
      startsAt: "2027-01-14T12:30:00+05:30",
      endsAt: null,
      hijriLabel: "7th Shaban ul karim 1448 H",
      venueId: "main-venue",
      isMainEvent: true,
      note: "Nikah relationship/title requires family confirmation",
    },
  ],
  mainEventId: "e3",
  afterEventModeAt: "2027-01-15T00:00:00+05:30",
  publicCountersDefault: false,
  wishesWallDefault: false,
  groomMessage: [/* exact lines from PRD §4.4 */],
} as const;
```

`venueId` must not imply all three events share a venue until confirmed. If not confirmed, keep venue references null/individual.

### Time handling

- All source times are ISO strings with explicit `+05:30`.
- Convert to epoch using `Date.parse(isoString)`. Do not construct ambiguous local dates with `new Date(year, month, ...)`.
- Format using `Intl.DateTimeFormat(..., { timeZone: "Asia/Kolkata" })`.
- Never use the visitor's local timezone to display the event schedule.
- The countdown target is `2027-01-14T12:30:00+05:30`.
- Since event end-times are unknown, do not define programme event `live → complete` transitions from made-up durations. Use `upcoming` before the start and `started` after the start; change to `past` based on the calendar date or host-configured state.
- The overall thank-you mode may begin at the configured `afterEventModeAt` (15 January 2027 midnight IST); this is a website mode, not a claim about event end-time.

## 5. Frontend modules

### 5.1 API client

Browser calls only the same-origin Pages Function routes:

```ts
GET  /api/stats
GET  /api/guest?code=<token>
POST /api/rsvp
```

- Use `fetch('/api/...')`; do not place the Apps Script URL in frontend code.
- POST JSON to the Pages Function with `Content-Type: application/json`.
- Function converts/forwards the body to Apps Script as `text/plain;charset=UTF-8`.
- Add 12-second timeout using `AbortController`.
- Retry only transient network/5xx errors; do not retry validation/closed/invalid-token errors.
- Use an idempotent household key on the backend so a timed-out retry updates one row, not a duplicate.
- Show a submitted state only after a confirmed success response.

### 5.2 Guest token

- Query string `?g=<random-token>` is a bearer invitation link.
- Server validates the token in the private `Guests` tab.
- Server returns only display name, allowed event IDs and maximum party size for that token.
- Token must be random and unguessable; never use sequential codes such as `ALI01`.
- Never return the guest roster.
- Do not claim token links are equivalent to phone OTP. Anyone who receives/forwards the link can use it. Optional expected-phone matching can add a second check, but still does not prove phone ownership.

### 5.3 RSVP validation

Client and server must both validate:

- name: 2–80 chars;
- phone: normalized digits with country code; Indian 10-digit input may be normalized to `91` + 10 digits;
- status: `yes | maybe | no`;
- selected events: at least one for `yes` or `maybe`, and all must be allowed for that household;
- adults: integer ≥ 1 for attending;
- kids: integer ≥ 0;
- `adults + kids <= maxParty` (single combined cap);
- party names: ≤ 300 chars, optional;
- city: ≤ 60 chars, optional;
- arrival note: ≤ 40 chars, optional;
- message: ≤ 280 chars, optional;
- consent: must be true;
- honeypot field must be empty;
- form elapsed time ≥ 2500 ms (anti-bot heuristic only; not real security).
- If status is `no`, set adults/kids to zero and selected events to false.
- No email field in the default form. Add only if family gives a clear reason.

### 5.4 Calendar generation

- Generate a standards-compliant `.ics` event for each programme entry.
- Use confirmed `DTSTART` only when end-time is unavailable; omit `DTEND` rather than invent a duration. Calendar apps may choose a default duration.
- Include `SUMMARY`, `LOCATION` only when confirmed, and a short description with Gregorian date/Hijri label/site URL.
- Do not create alarms by default; guests can configure notifications in their calendar.
- Google Calendar template links should likewise omit an invented end-time.
- Confirm time conversion with tests:
  - e1 10:00 IST → `20270113T043000Z`
  - e2 19:30 IST → `20270113T140000Z`
  - e3 12:30 IST → `20270114T070000Z`

## 6. Motion quality tiers

```text
static  when prefers-reduced-motion = reduce
lite    when saveData, effective connection is 2G/slow-3G, or device is clearly constrained
full    otherwise
```

- `static`: skip intro, no particles/parallax, no smooth reveal; content remains visible.
- `lite`: short opacity/transform reveals only; no canvas particles or parallax.
- `full`: premium envelope/card reveal, SVG flourish draw, subtle gem glints and very limited decorative particles.
- Do not make the primary message or RSVP dependent on animation.
- Do not use `navigator.deviceMemory` or `hardwareConcurrency` as the only quality gate; they are hints and may be unavailable.
- No runtime frame-time watchdog in v1 unless it is independently tested; prefer a conservative initial tier.

## 7. Performance budget

| Metric | Target |
|---|---|
| Initial JS (gzipped) | ≤ 180 KB |
| LCP | < 2.5 s on representative mobile 4G test |
| CLS | < 0.05 |
| INP | < 200 ms target |
| Hero image | ≤ 150 KB where feasible |
| Open Graph image | 1200 × 630, ≤ 300 KB |
| Fonts | Preload only the 1–2 fonts used above the fold |
| Animation | Transform/opacity first; SVG stroke drawing only for small decorative paths |

Use responsive WebP/AVIF assets, explicit dimensions, `loading="lazy"` below the fold, and no heavy video background.

## 8. Asset pipeline

From the original invitation PDF / designer files:

1. Extract the three PDF pages as high-resolution images for visual reference.
2. Ask designer/family for original transparent or layered files for:
   - Mohammed and Fatema name calligraphy;
   - Bismillah and original-script text block;
   - FM monogram;
   - ruby gem ornaments;
   - corner leaf sprays;
   - geometric tessellation;
   - scalloped gold frame.
3. Prefer supplied source assets over AI-recreated calligraphy.
4. Crop image assets only when the designer cannot provide layers. Keep crops faithful; do not crop unrelated text into new meaning.
5. Convert decorative/photo assets to AVIF/WebP with fallbacks and explicit dimensions.
6. Redraw simple flourishes and frames as SVG; do not vectorise religious calligraphy unless provided as an original vector.
7. Create an Open Graph image from the approved cover artwork, not a generic wedding stock image.

## 9. Privacy, indexing and link previews

- Add `<meta name="robots" content="noindex,nofollow">`.
- Do **not** set `robots.txt` to `Disallow: /` by default. That can prevent crawlers from fetching the HTML/Open Graph data needed for link previews.
- Keep `robots.txt` permissive for page fetching, while `noindex` tells compliant crawlers not to list the page. Verify WhatsApp preview after deployment.
- No analytics by default. If analytics are later requested, use privacy-friendly, non-identifying aggregate measurement only.
- Public API returns only approved aggregates and approved first-name/city/wish entries.
- Never expose phone, email, invite-code roster, expected phone number, host notes, raw RSVP rows or per-household attendance.
- `noindex` is not authentication; the invitation page itself is shareable.
- Cloudflare Function variables are configured in the dashboard; do not commit `.dev.vars`, production GAS URL or secrets.

## 10. Accessibility

- Body text ≥ 16 px; avoid text below 14 px.
- Inputs use explicit labels and `autocomplete` / `inputmode`.
- Touch targets ≥ 48 × 48 px.
- Visible focus state and logical keyboard order.
- Use semantic landmarks and headings.
- `dir="rtl"` only for verified right-to-left text blocks; add correct language metadata when known.
- Countdown digits use `aria-hidden="true"` with a static text equivalent. Do not announce every second to screen readers.
- Motion respects `prefers-reduced-motion`.
- Colour is never the sole indicator of status.
- Do not use gold as small body text on cream; use dark ruby/ink.

## 11. Browser and device support

- Current Android Chrome and iOS Safari.
- WhatsApp in-app browser on Android and iOS.
- Desktop Chrome, Edge, Firefox and Safari recent versions.
- Verify viewport-height fallbacks (`100vh` + `100dvh`), safe-area insets and form keyboard behaviour.
- Test at 320, 360, 390, 768 and 1280 CSS px.

## 12. Environment variables

Cloudflare Pages / Functions:

```text
GAS_WEBAPP_URL=https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec
```

Frontend variables (all visible to visitors):

```text
VITE_SITE_URL=https://<project>.pages.dev
VITE_HOST_WHATSAPP=91XXXXXXXXXX   # only after family approves a public help number
```

Do not use `VITE_RSVP_ENDPOINT` for the Apps Script URL in v2. The frontend endpoint is same-origin `/api/*`.

## 13. Security checklist

- Server validates every RSVP field; client validation is UX only.
- Server validates token, active state, maximum party size and allowed events.
- Lock writes with `LockService`.
- Formula-injection protection for text fields.
- Text columns formatted as plain text.
- `hostNotes` and `wallApproved` are preserved/host-controlled, not overwritten by guest submissions.
- Public endpoints return allow-listed data only.
- Enforce `rsvpOpen`, invite-only mode and optional deadline server-side.
- Keep Sheet private.
- Redact PII from function logs and error messages.
- Use generic client-facing failure messages; detailed errors stay in Apps Script logs.

## 14. Test requirements

### Unit
- date/time display in IST from different device timezones;
- countdown boundaries (1 second before / at start);
- `.ics` start time conversion;
- phone normalisation;
- maxParty combined adults/kids;
- invite token active/inactive and allowed-event enforcement;
- no-status clears event selections and party counts;
- wish moderation and opt-in;
- formula injection sanitation.

### Browser E2E
- guest opens valid token;
- invalid/inactive token;
- yes/maybe/no flow;
- household party cap enforced;
- disallowed event rejected by server;
- duplicate submit / timeout retry creates one current household row;
- edit response with same token updates the same row;
- offline/timeout state offers WhatsApp fallback;
- RSVP closed state;
- public stats contain no PII;
- unapproved wishes are not returned;
- browser calls `/api/*`, never `/exec`.

### Manual
- actual Cloudflare Preview URL → real Apps Script endpoint → real Google Sheet;
- Android and iPhone inside WhatsApp;
- slow connection;
- reduced motion;
- WhatsApp Open Graph preview;
- map link opened by family and checked at the actual entrance.

## 15. Current technical references (reviewed 28 November 2026)

- Google Apps Script Content Service and redirects: https://developers.google.com/apps-script/guides/content
- Apps Script quotas: https://developers.google.com/apps-script/guides/services/quotas
- Apps Script Web App deployment: https://developers.google.com/apps-script/guides/web
- Apps Script manifest Web App permissions: https://developers.google.com/apps-script/manifest/web-app-api-executable
- Cloudflare Pages Functions pricing: https://developers.cloudflare.com/pages/functions/pricing/
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- MDN CORS guide: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS

Recheck the free-tier limits and deployment permissions immediately before launch; quotas and provider plans can change.
