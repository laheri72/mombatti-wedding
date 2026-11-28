# 01 — Product Requirements Document (PRD)

**Product:** Mohammed WEDS Fatema — The Living Wedding Invitation  
**Version:** 2.0 · 28 November 2026  
**Wedding:** Thursday, 14 January 2027  
**Target launch:** 8–10 December 2026  
**Primary audience:** Family and friends opening a WhatsApp invitation on mobile.

---

## 1. Product vision

Create a digital invitation that feels like the printed wedding card has come alive: a sealed ruby envelope opens, a cream parchment invitation unfolds, the couple's names sit in an ornate gold cartouche, and the guest discovers the invitation, programme, venue, countdown and RSVP.

The website should feel **personal, regal, warm and celebratory**, not like a generic wedding template. The groom's own Roman Gujarati message is the emotional voice of the experience.

The site must also work as a practical event tool: guests can understand the date/time/venue quickly, add functions to their calendar, send an RSVP, and update their response. The family manages the guest list and RSVP records through a private Google Sheet.

## 2. Goals and measurable outcomes

| ID | Goal | Acceptance target |
|---|---|---|
| G1 | Immediate delight | Envelope/card reveal feels premium within the first interaction; skip is always available |
| G2 | Factual accuracy | All event facts come from `src/data/wedding.ts`; no invented details |
| G3 | Fast guest action | A guest can find date, time, venue and RSVP within two scrolls |
| G4 | Fast RSVP | Median successful RSVP under 60 seconds for a household |
| G5 | Reliable records | One current RSVP row per household/invitation token; edits update the same row |
| G6 | Privacy | Public endpoints never return phone/email/token/host notes; wishes are moderated |
| G7 | Accessibility | Keyboard use, readable type, reduced-motion support and 48 px touch targets |
| G8 | Free operation | Cloudflare Pages + free Pages Functions allowance + Apps Script + Google Sheets; no paid API required |

### Quality targets

- Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, where practical on a representative build.
- LCP target < 2.5 s on mobile 4G; CLS < 0.05.
- Initial JavaScript target ≤ 180 KB gzipped; report actual bundle.
- No horizontal overflow at 320 px.
- RSVP API success/failure states are visible and actionable.
- These are targets, not guarantees. Do not game Lighthouse by hiding useful content.

## 3. Users

| User | Context | Needs |
|---|---|---|
| Guest | Opens an invitation link from WhatsApp, often on Android | Quickly understand invitation, functions, venue, RSVP |
| Elder/family member | May have limited comfort with web forms | Large text, simple navigation, no tiny controls or distracting motion |
| Host/family | Uses Google Sheets on phone or desktop | Clean guest list, event-wise counts, easy corrections and export |
| Project owner | Orchestrates a CLI coding agent | Small build milestones, deterministic source data, clear QA |

## 4. Confirmed and working event content

### 4.1 Couple and family names

| Field | Working value | Status |
|---|---|---|
| Groom display name | **Mulla Mohammed** | Supplied by friend |
| Groom's father | **Mufaddal Bhai Mumbaiwala** | Friend's correction; spelling conflicts with original card extraction; family approval required |
| Bride display name | **Fatema** | Supplied by friend |
| Bride's father | **Shaikh Mustafa Bhai Rampurawala** | Supplied by friend |
| Monogram | **FM** | Printed on cover |
| Family sign-off | **Mumbaiwala family na salaam** | Working text; confirm spelling with family before release |
| Nikah wording | Nikah no sharaf Aqa Moula (TUS) na dast mubarak par naseeb thayo che | Meaning/wording follows invitation; use only approved source text/artwork |

Do not infer or publish Arabic spellings of the family names from OCR. If the designer provides original name calligraphy, use the original artwork.

### 4.2 Main wedding invitation

| Field | Value |
|---|---|
| Main date | **Thursday, 14 January 2027** |
| Main Hijri date | **7th Shaban ul Karim 1448 H** |
| Main time | **12:30 PM IST** |
| Venue | **Mazaar e Najmi, Ujjain** |
| Main occasion | Wedding / Nikah |
| Programme label at the same time | **Darees & Walima** |

**Important unresolved point:** the cover and invitation identify the main wedding/Nikah at 12:30 PM, while the programme page calls the Thursday slot “Darees & Walima” at the same 12:30 PM. The current working model treats this as one Thursday slot with the Nikah included, but the groom must confirm the exact guest-facing label. Until then, render the programme label exactly as printed and do not invent a separate second Thursday event.

### 4.3 Programme — preserve printed wording

| ID | Event name | Gregorian date | Hijri label | Day | Start time |
|---|---|---|---|---|---|
| `e1` | **Katha & Mama Mosala** | 13 January 2027 | 6th Shaban ul karim | Wednesday | **10:00 AM** |
| `e2` | **Darees & Pannat** | 13 January 2027 | 6th Shaban ul karim | Wednesday | **7:30 PM** |
| `e3` | **Darees & Walima** | 14 January 2027 | 7th Shaban ul karim 1448 H | Thursday | **12:30 PM** |

- Timezone for every start time: `Asia/Kolkata` / IST (`+05:30`).
- The card does not specify end-times. Do not display end-times.
- The programme page places “Mazaar e Najmi, Ujjain” below the three entries. Treat it as the working venue for all functions only after the family confirms that all three are at the same venue.
- Preserve spellings **Katha**, **Mama Mosala**, **Darees**, **Pannat**, **Walima** as supplied. Do not “correct” family terminology.

### 4.4 Groom's invitation message — exact user-supplied copy

Use this message as written. Preserve spelling, punctuation, line breaks and emojis. Do not paraphrase or “polish” the groom's dialect.

> Assalamo Alaikum Ya Habibi! ❤️  
>
> Alhamdolillah, Aakhir Kaar Mara Shadi No Waqat Awi Gayo Che!  
>
> Aapne Tahe Dil Ni Khushi Na Sath, Ane Ma'al ikram Dawat Pesh Karu chu Ke Mara Shadi Na Mubarak Moke Par Zaroor Tashreef Laujo.  
>
> Aapni Mojudgi Mara Masarrat Ne Aur Bhi Wadhawi Dese.  
>
> Dawat Namo Moklo Che.  
>
> Aapne Awanuj Che, Koi Bahano Nai Chale!😂  
>
> Inshallah An-qareeb Mulaqaat thase! 🥳

The phrase **“Dawat Namo Moklo Che”** is the envelope caption.

### 4.5 Religious and original-script content

The invitation contains Bismillah, “الحمد لله شكراً لله”, an Urdu couplet, a Gujarati/Lisan al-Dawat paragraph, names and honorific lines.

Rules:
- Use the designer's original crop/image for text that is not supplied as a verified text file.
- Do not reconstruct religious text from OCR, partial extraction, memory, or machine translation.
- If live text is desired, require a family-approved Unicode source and reviewer sign-off.
- An English gist may be shown only if approved; label it as a gist, not a translation.
- Preserve the invitation's existing honorifics and sequence. Do not add new honorific wording.

## 5. Feature scope

### P0 — must ship

| ID | Feature | Acceptance criteria |
|---|---|---|
| F1 | Sealed envelope introduction | Ruby envelope, FM seal, “Dawat Namo Moklo Che”, tap-to-open, visible Skip; auto-skip for reduced motion |
| F2 | Signature hero | Original calligraphy/cartouche where available; names, Thursday 14 January 2027, 12:30 PM, 2027 |
| F3 | Main countdown | Counts down to 14 Jan 2027 12:30 PM IST; before / event-day / thank-you states |
| F4 | Invitation section | Original-script text from artwork or verified source; no guessed religious text |
| F5 | Groom's message | Exact copy from §4.4 in an elegant message-card treatment |
| F6 | Couple/family section | Names and approved parentage only |
| F7 | Programme timeline | Three printed functions, Gregorian/Hijri dates, start times, venue only when confirmed |
| F8 | Calendar actions | Add each event to calendar; no fabricated end-times |
| F9 | Venue | Verified location, directions link, map pin only after family confirms |
| F10 | RSVP | Household-based 3-step RSVP; yes/maybe/no; per-event selection; party size validation |
| F11 | Google Sheet records | Private roster and RSVP data; one active row per invited household |
| F12 | Public counters (configurable) | Aggregate counts only; disabled until family explicitly approves them |
| F13 | Wishes wall (configurable) | Guest opt-in **and** host moderation required before public display |
| F14 | Share | WhatsApp share action and working Open Graph preview |
| F15 | Graceful failure | Loading/error/closed/offline states; WhatsApp fallback; no false “submitted” message |
| F16 | Accessibility/performance | Reduced motion, keyboard, touch targets, contrast, mobile-first QA |

### P1 — recommended after core RSVP works

- Personalised greeting using private `?g=TOKEN` household link.
- Household-specific allowed functions and maximum party size.
- Add all three events to calendar as one downloadable calendar file.
- Host-editable announcement banner and RSVP close switch in the Sheet.
- Event-day banner and post-event thank-you mode.
- Optional public counters and wishes wall after family approval.
- QR code for the invitation URL, generated locally for the family's printed/WhatsApp materials.
- Outstation guest information section, but only if family supplies verified travel, parking and stay details.

### P2 — do not add before launch

- Couple photo gallery (requires both families' approval and supplied photographs).
- Gujarati/Urdu language switcher.
- Seating plan, gifts registry, payments, guest login accounts.
- Automatic WhatsApp reminders.
- True WebSocket/live-streaming updates.
- AI-written story, fabricated couple timeline, generic romantic quotes, or generated religious calligraphy.

## 6. Content tone

- Warm, respectful, personal and lightly playful.
- The groom speaks in first person in the message section.
- Keep the main date/time/venue immediately visible.
- Use emojis where the groom already used them; do not decorate every heading with emojis.
- English interface with the supplied Roman Gujarati message and original-script invitation assets.
- No autoplay music or sound effects.

## 7. Privacy and data minimisation

- The Sheet is private and shared only with the intended family hosts.
- Public website/API must never expose phone numbers, email addresses, expected phone numbers, invitation-code lists, host notes, or raw RSVP records.
- Prefer not to collect email at all. If the host has a clear reason, make it optional.
- Phone number is collected for RSVP administration and deduplication; show a short purpose/retention notice.
- Do not show a guest's name on the public site unless the guest deliberately opts into a wish and the host approves it.
- A `noindex` directive discourages search indexing; it is **not** a privacy/security control.
- Export the final guest list privately, then delete or archive personal data according to the family-approved retention date.

## 8. Open questions — resolve before production

| ID | Question | Why it matters | Safe default |
|---|---|---|---|
| Q1 | Is Thursday 12:30 PM one combined Nikah / Darees & Walima slot? What exact title should appear? | Prevents duplicate or misleading programme entries | Keep one event, show printed label “Darees & Walima”; do not invent a separate slot |
| Q2 | Is Mazaar e Najmi the venue for all three functions? | Programme venue can affect travel | Show venue once as main venue only until confirmed for each event |
| Q3 | What is the exact Maps pin, entrance and address? | A text search can point to the wrong entrance | Show venue name and a search link; no embedded pin until verified |
| Q4 | Are end-times or durations known? | Calendar duration and “completed” labels | Omit end-times; do not show placeholders |
| Q5 | Confirm “Mumbaiwala” vs original-card spelling for groom's father and family sign-off. | Name spelling is high-risk | Hold that line for family sign-off; use the latest correction in private preview |
| Q6 | Is RSVP invite-only? Will each household receive a unique link? | Determines whether guest tokens are mandatory | Prefer invite-only links; open RSVP only if the family explicitly chooses it |
| Q7 | What is each household's maximum party size and allowed events? | Server-side RSVP validation and catering | Host fills each household's record; never assume every family gets all events |
| Q8 | Does the entire household attend every selected event, or can attendance differ by person/function? | Determines accuracy of event headcounts | Treat selected events as applying to the whole submitted party unless family requests per-event counts |
| Q9 | What is the RSVP deadline? | Form close and reminders | Keep open until host flips the Sheet switch |
| Q10 | Which contact number should appear for help/WhatsApp fallback? | Need a verified number | Hide public contact until supplied |
| Q11 | Verified Lisan al-Dawat/Urdu text or designer source files? | Religious accuracy | Use original image crops |
| Q12 | Dress code, children, parking, nearby stay, travel help? | Helpful to outstation guests | Omit until family supplies exact information |
| Q13 | Should aggregate counters be public? | Guest privacy and social-proof choice | Off until approved |
| Q14 | Should wishes be public? | Public content moderation | Off until approved; if enabled, host approval required |
| Q15 | Keep a thank-you page after the wedding? How long retain RSVP data? | Data retention | Thank-you mode; private export then deletion on approved date |

## 9. Release and success

- **Target soft launch:** 8–10 December 2026.
- **Content freeze:** 7 January 2027, except critical corrections.
- **12 January:** optional “Tomorrow, Inshallah” banner.
- **13–14 January:** event-day states.
- **15 January:** thank-you mode.
- The release is successful only after the groom and one family reviewer approve every displayed name, date, start time, venue, original-script asset and WhatsApp preview.
