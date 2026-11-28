# 03 — Application Flow and User Journeys

**Version:** 2.0 · 28 November 2026  
**Product:** Mohammed WEDS Fatema — The Living Wedding Invitation

---

## 1. Page sections and navigation

The website is a single-page invitation with scroll navigation.

| Order | Section | Anchor | Purpose |
|---:|---|---|---|
| 0 | Envelope intro | Overlay | Emotional opening; skip always available |
| 1 | Hero | `#top` | Couple, date, time, main countdown |
| 2 | Invitation | `#invitation` | Original card wording and approved religious artwork |
| 3 | Groom's message | `#message` | Exact Roman Gujarati invitation message |
| 4 | Couple & families | `#couple` | Names and parentage, once approved |
| 5 | Programme | `#programme` | Three functions with times and calendar actions |
| 6 | Venue | `#venue` | Verified venue and directions |
| 7 | RSVP | `#rsvp` | Household response |
| 8 | Wishes / counters | `#wishes` | Optional approved public content |
| 9 | Footer | `#end` | Family sign-off, share, thank-you |

### Navigation rules

- The initial hero should expose **Programme**, **Venue** and **RSVP** actions without requiring users to discover the menu.
- A compact sticky navigation may appear after the hero.
- On mobile, a single floating RSVP action is allowed; hide it while the RSVP form is in view.
- Do not add an intrusive popup, cookie banner or newsletter prompt.

## 2. Guest journey — generic invitation

```mermaid
flowchart TD
  A[Guest opens WhatsApp invitation] --> B[Load website and approved content]
  B --> C{Reduced motion?}
  C -- Yes --> D[Skip intro; show Hero]
  C -- No --> E[Show sealed envelope with Skip]
  E --> F{Guest taps Open or Skip}
  F -- Open --> G[Seal and envelope reveal]
  F -- Skip --> D
  G --> D
  D --> H[View names, date, time and countdown]
  H --> I[Read invitation and groom message]
  I --> J[View programme]
  J --> K[Add events to calendar]
  K --> L[View verified venue / directions]
  L --> M[RSVP]
  M --> N[Confirmation or clear failure state]
```

## 3. Guest journey — personalised household link

```mermaid
flowchart TD
  A[Open URL with ?g=TOKEN] --> B[GET /api/guest?code=TOKEN]
  B --> C{Token valid and active?}
  C -- No --> D[Generic invitation + contact host / request valid link]
  C -- Yes --> E[Prefill display name and allowed event choices]
  E --> F[Apply max party cap in UI]
  F --> G[Guest submits RSVP]
  G --> H[Server revalidates token, events and total party size]
  H --> I[Upsert by household token]
  I --> J[Show receipt and edit action]
```

A token is a bearer invitation link. Anyone who receives or forwards the link can use it. Do not call it two-factor authentication. If the host needs a stronger check, record an expected WhatsApp number in the private Guests sheet and require it to match the submitted number; this still does not verify ownership with an OTP.

## 4. RSVP form — three simple steps

### Step 1 — Who is replying?

Fields:
- Household / guest name (prefilled when token is valid).
- WhatsApp number (required).
- Response: **Yes, Inshallah / Maybe / Can't make it**.

Rules:
- No email field by default.
- Show a short explanation that the number is used to identify/update the household response and help the family plan.
- If `Can't make it`, skip event/party selection and set attendance counts to zero.

### Step 2 — Which functions?

- Show only functions allowed by the invitation token.
- Event card displays printed function name, date and start time.
- Adults (integer) and children (integer).
- Enforce `adults + children <= household maxParty`.
- Optional names of other attendees, if the family needs them.
- Optional city / arrival note.
- State the assumption clearly: the selected functions apply to the whole household party. If family wants different members per event, use the per-event-count enhancement before implementation.

### Step 3 — Wishes and consent

- Optional private wish/dua, maximum 280 characters (always visible, even when `wishesWallEnabled` is `false`).
- Optional checkbox (shown only when `wishesWallEnabled` is `true`): “Show my wish publicly (first name and city only).”
- Required consent: “Okay to save these details so the family can plan.”
- When enabled, the wish is not public immediately. It enters the Sheet awaiting host approval (`wallApproved`).
- Submit button: **Send my reply**.

## 5. RSVP state machine

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Step1: Guest taps RSVP
  Step1 --> Step2: Valid Yes/Maybe response
  Step1 --> Step3: No response
  Step2 --> Step3: At least one allowed event and party size valid
  Step3 --> Submitting: Consent accepted
  Submitting --> Success: Server confirms save
  Submitting --> ValidationError: Server rejects fields/token
  Submitting --> RetryableError: Network / 5xx / timeout
  RetryableError --> Submitting: Retry
  RetryableError --> WhatsAppFallback: Guest chooses fallback
  Success --> Editing: Guest edits with same token
  Editing --> Step1
  ValidationError --> Step1
```

### Success state

- Wax seal / restrained confetti moment.
- “Shukran! Your reply has been received.”
- Summary of the household's selected events and party count.
- **Edit my reply** action.
- Add-to-calendar action.
- WhatsApp share action.
- For “No”: “We'll miss you. Your duas mean a lot.” (approved tone; do not guilt the guest).

Only show success after a confirmed backend response.

## 6. Editing and duplicate handling

- In invite-only mode, the invitation token is the household identity and the update key.
- Repeated submissions with the same token update the existing household row and increment `version`.
- A different token is a different invited household, even if two households happen to share one phone number.
- In open-RSVP mode only, normalized phone number is the fallback identity key. This allows someone who knows the number to overwrite that response; the family must explicitly accept this weaker model.
- A timed-out request may have reached the server. Retrying must update the same household row, not create a second row.
- Host notes and host moderation flags must survive guest updates. If the guest edits the wish text, reset approval so the changed text is reviewed again.

## 7. Host journey

```mermaid
flowchart TD
  A[Host creates private Google Sheet] --> B[Add household rows to Guests]
  B --> C[Generate unique random tokens]
  C --> D[Set max party and allowed events]
  D --> E[Send individual ?g=TOKEN links]
  E --> F[Guest RSVP writes to RSVPs tab]
  F --> G[Dashboard formulas update]
  G --> H[Host reviews wishes awaiting approval]
  H --> I[Host sets wallApproved = TRUE for appropriate wishes]
  I --> J[Public wall shows approved first-name/city/message only]
  G --> K[Host filters/exports event-specific attendance]
```

Host controls in the private Sheet:
- RSVP open/closed.
- Invite-only open/closed.
- Public counters on/off.
- Wishes wall on/off.
- Announcement banner.
- Guest active state, max party size and allowed functions.
- Wish moderation approval.
- Host notes, preserved across edits.

## 8. Page state and event states

| State | Hero | RSVP | Programme |
|---|---|---|---|
| Before 13 Jan | Countdown to main wedding date/time | Open unless host closes | All events upcoming |
| 13 Jan | Countdown to 14 Jan 12:30 PM | As configured | First/second functions show upcoming or started |
| 14 Jan before 12:30 | Main countdown | As configured | Third function upcoming |
| At/after 14 Jan 12:30 | “Wedding day” / “Happening today” | Do not auto-close at start; host controls deadline | Third function started |
| From 15 Jan 00:00 IST | Thank-you mode | Hidden or closed | Programme shown as past |

Do not show exact “event completed” times when end-times are unknown. The website-level thank-you transition is a configured post-date mode, not an inferred function end time.

## 9. Error handling

| Scenario | Guest experience |
|---|---|
| Invalid/expired token | Generic invitation remains visible; explain that the RSVP link is invalid and offer verified host contact only if supplied |
| Apps Script unavailable | Clear “couldn't send yet” message; offer retry and WhatsApp fallback |
| Timeout after successful save | Retry with same household key; show success only after confirmed response |
| Invalid phone | Inline field error |
| Party total exceeds max | Explain remaining household places |
| Event not allowed for token | Do not show it in UI; server rejects a tampered request |
| RSVP closed | Replace form with approved closure message |
| Storage unavailable | Form still works online; do not claim offline queue is durable |
| Offline | Keep draft temporarily if storage is available; disclose that it is saved on this device and retry; otherwise show WhatsApp fallback |
| Wishes disabled | Hide wishes wall and public opt-in checkbox; keep optional private wish/dua textarea visible |
| Public counters disabled | Hide counters; do not show fake/demo counts |
| No map pin | Show venue name and verified search link; never show guessed coordinates |

## 10. Public live board

The public live board is optional and off by default until family approval.

If enabled:
- Show only aggregate confirmed household count, total confirmed attendees and per-function confirmed headcounts.
- Do not expose “No” or “Maybe” responses.
- Poll every 60 seconds, only while the board is near the viewport and the tab is visible; add random initial jitter and exponential backoff.
- Do not call this true real-time. Use “Updates periodically” or “Live attendance” only with a small “refreshes periodically” note.
- Wishes are shown only when the guest opted in and the host approved them.

## 11. Share flow

- Web Share API where supported.
- WhatsApp share fallback with groom-approved message.
- URL should use the guest's unique link when generated, not a generic token placeholder.
- Never put guest phone number, email, RSVP status or attendee names in a URL.
- Verify title, description and cover image in WhatsApp's link preview after deployment.
