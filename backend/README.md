# Backend & Private Google Sheet Guide — Mohammed WEDS Fatema

This folder contains the Google Apps Script backend (`Code.gs` and `appsscript.json`) bound to the private RSVP Google Sheet.

## Architecture

```text
Browser  --(same-origin /api/*)-->  Cloudflare Pages Functions  --(server-to-server)-->  Apps Script Web App  -->  Private Google Sheet
```

- The browser **never** calls the Apps Script `/exec` URL directly.
- `GAS_WEBAPP_URL` is stored only in Cloudflare Pages Function environment variables (and `.dev.vars` locally, which is git-ignored).
- `/api/stats` responds with `Cache-Control: public, s-maxage=20`, and Apps Script caches public stats for 30 seconds (`CACHE_SECONDS: 30`).

---

## 1. Manual Google Sheet & Apps Script Setup

1. Create a new private Google Sheet in a personal Google account (`@gmail.com` is recommended; Workspace accounts often block `ANYONE_ANONYMOUS` web apps). Name it:
   **`Mohammed & Fatema — RSVP Management`**
2. Keep Sheet sharing restricted to the groom and intended family hosts only.
3. Open **Extensions → Apps Script**.
4. In Apps Script **Project Settings** (gear icon), check **Show "appsscript.json" manifest file in editor**.
5. Replace `appsscript.json` with the contents of `backend/appsscript.json` (`timeZone: "Asia/Kolkata"`, `access: "ANYONE_ANONYMOUS"`).
6. Replace `Code.gs` with the contents of `backend/Code.gs`, then click **Save**.
7. Select `setup` in the function dropdown and click **Run**.
   - Approve the Google Sheets permission prompt (Advanced → Go to project → Allow).
   - Notice: `MailApp` has been removed, so no email-sending permission is requested.
8. Verify four tabs were created in the Sheet:
   - **`RSVPs`**: 26 columns (`A`–`Z`, ending in `lastSubmissionId`), text columns formatted as plain text (`@`), `e1`–`e3` and `wallApproved` configured as checkboxes.
   - **`Guests`**: 7 columns (`code`, `displayName`, `maxParty`, `allowedEvents`, `expectedPhone`, `active`, `notes`).
   - **`Config`**: default settings:
     - `banner`: *(empty)*
     - `rsvpOpen`: `TRUE`
     - `inviteOnly`: `FALSE` *(open RSVP by default; `?g=TOKEN` optional)*
     - `publicCounters`: `TRUE`
     - `wishesWallEnabled`: `TRUE`
     - `rsvpDeadline`: *(empty)*
   - **`Dashboard`**: summary counts and event totals.

---

## 2. Managing Personalised Guests (`/admin` Console or `Guests` tab)

You can add households either via the private **`/admin`** page on your live site or directly inside the `Guests` tab:

1. **Via `/admin` (recommended):**
   - Set `ADMIN_KEY` (your chosen host passcode) in Cloudflare Pages → **Settings → Environment variables**.
   - Visit `https://<your-site>.pages.dev/admin`, unlock with your passcode, paste one guest/family name per line, and click **Generate Personal Links**.
   - Use **Send on WhatsApp** (1-on-1 per family) or **Copy Link**, and track `Yes` / `No` / `Pending` replies and `Sent` status.
2. **Directly in Google Sheets (`Guests` tab):**
   - Paste `displayName` in col B (`maxParty = 1`, `allowedEvents = e1,e2,e3`, `active = TRUE`), leave col A blank, and run `fillMissingGuestCodes` in Apps Script.
3. Personalised link format: `https://<your-site>.pages.dev/?g=<TOKEN>`.
   - Opening the bare URL without `?g=` shows a read-only invitation card (no RSVP recorded).
   - Opening a valid `?g=<TOKEN>` shows a 1-tap `Yes, Inshallah` / `Can't make it` RSVP (no phone or headcount form required; default headcount `1`).

---

## 3. Deploying the Apps Script Web App

1. In Apps Script, click **Deploy → New deployment**.
2. Select type **Web app**:
   - **Description:** `v2 M1 backend`
   - **Execute as:** `Me` (`USER_DEPLOYING`)
   - **Who has access:** `Anyone` (`ANYONE_ANONYMOUS`)
3. Click **Deploy** and copy the Web App URL (`https://script.google.com/macros/s/.../exec`).
4. If you ever update `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) → New version → Deploy** so the `/exec` URL stays unchanged.

---

## 4. Configuring Cloudflare Pages Functions

1. In the Cloudflare Dashboard → **Workers & Pages** → your Pages project → **Settings → Environment variables**:
   - Add `GAS_WEBAPP_URL` = your Apps Script `/exec` URL for both **Production** and **Preview** environments.
   - Add `ADMIN_KEY` = your chosen secret passcode for unlocking `/admin`.
   - *(Optional)* Add `GAS_ADMIN_SECRET` matching an `ADMIN_SECRET` Apps Script Property if you also want an extra shared secret between Cloudflare and Apps Script.
   - Never add `GAS_WEBAPP_URL`, `ADMIN_KEY`, or `GAS_ADMIN_SECRET` as `VITE_*` variables.
2. For local testing with Wrangler (`npx wrangler pages dev`), create a git-ignored `.dev.vars` file in the project root:
   ```text
   GAS_WEBAPP_URL=https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec
   ADMIN_KEY=<YOUR_HOST_PASSCODE>
   ```

---

## 5. Host Operating Notes

- **30-second cache staleness on manual Sheet edits:** When you edit `Config` (e.g., `banner`, `rsvpOpen`, `publicCounters`, `wishesWallEnabled`) or check `wallApproved` directly in Google Sheets, public `/api/stats` responses may remain cached for up to **30 seconds** in Apps Script (`CacheService`) plus up to **20 seconds** at Cloudflare's edge (`s-maxage=20`). No installable Sheet triggers are used.
  - Note: `rsvpOpen = FALSE` is enforced immediately on `POST /api/rsvp` submissions because `saveRsvp_` reads `Config` live without cache.
- **Moderating wishes:** Public wishes appear only when **both** `showOnWall` (guest opt-in, col T) **and** `wallApproved` (host checkbox, col U) are checked (`TRUE`). If a guest later edits their wish text, `wallApproved` automatically resets to `FALSE` for re-review.
- **Host notes (`col Y`):** Preserved across guest RSVP edits.

---

## 6. Manual Browser Verification from Cloudflare Preview Origin

Once deployed to a Cloudflare Pages Preview URL (with `GAS_WEBAPP_URL` configured in Preview env vars), open your real browser on `https://<preview>.pages.dev`, open DevTools Console, and run:

1. **Check `/api/stats`:**
   ```js
   fetch('/api/stats').then(r => r.json()).then(console.log);
   ```
   Confirm `ok: true`, `config` matches your Sheet, and zero PII appears.

2. **Check `/api/guest` (valid & invalid tokens):**
   ```js
   fetch('/api/guest?code=INVALID').then(r => r.json()).then(console.log);
   fetch('/api/guest?code=<VALID_TOKEN_FROM_GUESTS_TAB>').then(r => r.json()).then(console.log);
   ```

3. **Check `POST /api/rsvp` create, retry deduplication, and edit:**
   ```js
   const subId = crypto.randomUUID();
   const body = {
     name: "Test Household",
     phone: "+919876543210",
     status: "yes",
     events: { e1: true, e2: true, e3: true },
     adults: 2,
     kids: 1,
     message: "Mubarak!",
     showOnWall: true,
     consent: true,
     website: "",
     elapsedMs: 5000,
     submissionId: subId,
     source: "preview-test"
   };
   fetch('/api/rsvp', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify(body)
   }).then(r => r.json()).then(console.log);
   ```
   - Re-run the exact same `fetch` with the same `subId`: confirm `deduplicated: true` and `version` stays `1` in the Sheet.
   - Change `adults` to `3` with a **new** `crypto.randomUUID()` for `submissionId` and `elapsedMs: 500` (simulating a fast edit): confirm `mode: "updated"` and `version` becomes `2` on the same row.
   - Delete the test row from `RSVPs` after verification.
