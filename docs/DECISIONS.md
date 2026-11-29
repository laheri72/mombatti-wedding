# Decision Log — Mohammed WEDS Fatema

Use this file to record the final answer from the groom/family. Update it before changing `src/data/wedding.ts`.

| ID | Topic | Current working assumption | Final decision | Approved by | Date |
|---|---|---|---|---|---|
| D1 | Groom's father/family spelling | Original card Arabic reads مومبتّی; earlier "Mumbaiwala" was wrong | **Approved: `"Mombatti wala"`** (with space) in one field in `wedding.ts` (for father's name and sign-off) | Groom / Owner | 2026-11-28 |
| D2 | Thursday 12:30 PM slot | One Thursday programme entry | **Approved: ONE slot**, event name stays **"Darees & Walima"** with a **"Shaadi"** ribbon (not Nikah) | Groom / Owner | 2026-11-28 |
| D3 | Venue for all functions | Programme page lists "Mazaar e Najmi, Ujjain" for the whole programme | **Use "Mazaar e Najmi, Ujjain" for all three events** (`e1`, `e2`, `e3`) | Owner | 2026-11-28 |
| D4 | Exact Maps pin / entrance | Verified Maps link & embed supplied | **Approved:** `https://maps.app.goo.gl/CxNrWsPTGk9KTQDe9` + verified Google Maps embed (no street address/entrance note beyond pin) | Groom / Owner | 2026-11-28 |
| D5 | Event end-times | Not supplied | **Omit end-times; never invent them.** `.ics` uses `DTSTART` only. If Google Calendar URL requires an end time, use a **1-hour technical default** | Owner | 2026-11-28 |
| D6 | Invite model | Open link vs invite-only | **Default `inviteOnly: false`** (open link, one row per E.164 phone); keep `?g=TOKEN` optional prefill and server-side caps | Owner | 2026-11-28 |
| D7 | Household attendance | Whole party vs per-event | **Selected events apply to the whole household** (`adults + kids <= maxParty`) | Owner | 2026-11-28 |
| D8 | RSVP deadline | Not supplied | **No `rsvpDeadline` for now**; host controls `rsvpOpen` in `Config` sheet | Owner | 2026-11-28 |
| D9 | Public counters | Disabled vs enabled | **Build counters fully; launch default ON** (`publicCounters: TRUE`), switchable in `Config` | Owner | 2026-11-28 |
| D10 | Wishes wall | Disabled vs enabled | **Build wishes wall fully; launch default ON** (`wishesWallEnabled: TRUE`), host-approved (`wallApproved`) only; switchable in `Config`. When off, hide only public opt-in checkbox; keep private wish/dua textarea visible | Owner | 2026-11-28 |
| D11 | Public help number | Optional WhatsApp contact supplied | **Approved:** `+91 62624 04662` (`916262404662`) for optional help & RSVP WhatsApp fallback | Groom / Owner | 2026-11-28 |
| D12 | Religious text assets | Original PDF / crops | Original PDF at `source/Mohammed_WEDS_Fatema.pdf`; extract crops with `pdftoppm -r 300` at M3; placeholders in M1/M2; **no English gist** | Owner | 2026-11-28 |
| D13 | Stay / parking / travel / email | Not supplied | **Omit** dress code, parking, travel, stay unless supplied; **email stays omitted** | Owner | 2026-11-28 |
| D14 | Post-event retention | 30-day retention | **Confirmed:** export privately and delete/archive within 30 days after the wedding | Owner | 2026-11-28 |
| D15 | Parentage & `"ni shaadi ma'a"` | As printed on card | **Approved** as printed on the card | Owner | 2026-11-28 |
| D16 | Share message & Hijri casing | Groom's text & card casing | **Use groom's text verbatim** (drop shortened copy). Programme cards: `"6th / 7th Shaban ul karim"`; elsewhere: `"Shaban ul Karim"` | Owner | 2026-11-28 |
| D17 | Root `README.md` & `"No"` helper | Cleanup & copy alignment | **Delete root `README.md`** (keep `docs/README.md`). Use `"We'll miss you. Your duas mean a lot."` | Owner | 2026-11-28 |
| D18 | Technical hardening (M1–M8) | Backend, phone, caching, bundle | Unified token regex `/^[A-Za-z0-9_-]{8,64}$/`; `gas.ts` JSON-parse 502 guard; 8s lock / 20s POST timeout / `submissionId` dedupe; country-code selector (`+91` default) storing E.164 without 10-digit `+91` guess; `e1..e3` & `wallApproved` checkboxes + boolean normalization; accept 30s Sheet cache staleness (no triggers); `VITE_SITE_URL` required for prod builds + absolute `og:image`; remove `MailApp`; `elapsedMs` from page load & exempt edits; code-split RSVP/zod + `LazyMotion(domAnimation)`; `/api/stats` `Cache-Control: public, s-maxage=20` | Owner | 2026-11-28 |
| D19 | 1-Tap Token RSVP, Read-Only Bare Card & `/admin` | 3-step form had high friction for WhatsApp guests | **Approved:** Bare URL (`/` without `?g=`) is a read-only invitation card (no RSVP recorded); personalized `/?g=TOKEN` shows only `Assalamo Alaikum, <Name>` + 1-tap `Yes, Inshallah` / `Can't make it` (default headcount `1`, default `e3` Shaadi, zero phone/headcount/city/wishes inputs); added `/admin` guest-link console protected by `ADMIN_KEY` (`/api/admin`) | Owner | 2026-11-29 |
| D20 | Migrate backend storage from Google Sheets to Cloudflare D1 | Apps Script / Google Sheets required separate spreadsheet checks & slow hops | **Approved (Milestone D1-1):** Replace Google Sheets + Apps Script `/exec` calls with native Cloudflare D1 SQLite (`DB` binding; schema `migrations/0001_init.sql`) powering `/api/stats`, `/api/guest`, `/api/rsvp`, and `/api/admin` | Owner | 2026-11-29 |
| D21 | Full `/admin` Parity, Signed `HttpOnly` Admin Sessions & Sheets Decommission | Complete elimination of Google Sheets & Apps Script | **Approved (Milestones D1-2 & D1-3):** Upgraded `/admin` with inline name/headcount/note edits, manual host `Yes`/`No`/`Pending` override, sort + IST reply timestamps, soft archive/restore & direct confirmed permanent delete (`admin_delete`), live `rsvpOpen`/`banner` controls, Excel-safe CSV export, `Name \| Seats \| Note` bulk-add shorthand, filter counts, and `rsvp_history` viewer; displays each guest's personal envelope note (`guest.note`) exclusively on their `?g=TOKEN` envelope; switched `/admin` auth to HMAC-SHA256 signed `HttpOnly; SameSite=Strict` cookies (`mwf_admin_session`) and removed Google Sheets/Apps Script code | Owner | 2026-11-29 |

## Change protocol

1. Record the family's answer here.
2. Update `01-PRD.md` if the answer changes product behaviour or approved content.
3. Update `src/data/wedding.ts` as the single frontend source of truth.
4. Update relevant API/Sheet validation if it changes event permissions or RSVP rules.
5. Add a line to `CHANGELOG.md`.
6. Do not silently overwrite earlier decisions; note what changed and why.
