# 05 — Backend Schema: Google Sheets + Apps Script

**Version:** 2.0 · 28 November 2026  
**Purpose:** private household RSVP records, event attendance and optional moderated wishes.

> **Deployment warning:** The code below is a reference implementation to be reviewed and tested. It has not been deployed against the family's real Sheet. Do not treat it as production-tested until M1 tests pass.

---

## 1. Data flow

```text
Browser → same-origin Cloudflare Pages Function → Apps Script Web App → Google Sheet
```

The browser never calls the GAS `/exec` URL directly. Apps Script Content Service is called by the Cloudflare Function server-to-server; the Function follows the GAS Content Service redirect and returns JSON to the browser.

## 2. Google Sheet tabs

Create one private Google Sheet: **Mohammed & Fatema — RSVP Management**.

### 2.1 `RSVPs` — one current row per household

| Column | Field | Type | Owner | Notes |
|---|---|---|---|---|
| A | `rsvpId` | text | server | Stable ID |
| B | `createdAt` | datetime | server | First response |
| C | `updatedAt` | datetime | server | Last response |
| D | `householdKey` | text | server | `invite:<token>` or `phone:<normalized>` |
| E | `inviteCode` | text | server | Token used; blank in open mode |
| F | `name` | text | guest | 2–80 chars |
| G | `phone` | text | guest | Normalized with country code; plain-text cell |
| H | `email` | text | guest | Optional, not shown in default form |
| I | `status` | enum | guest | `yes`, `maybe`, `no` |
| J | `e1` | boolean | guest | Katha & Mama Mosala |
| K | `e2` | boolean | guest | Darees & Pannat |
| L | `e3` | boolean | guest | Darees & Walima |
| M | `adults` | integer | guest | 0 when status is no |
| N | `kids` | integer | guest | 0 when status is no |
| O | `totalGuests` | integer | server | adults + kids |
| P | `partyNames` | text | guest | Optional, ≤ 300 chars |
| Q | `city` | text | guest | Optional, ≤ 60 chars |
| R | `arrival` | text | guest | Optional, ≤ 40 chars |
| S | `message` | text | guest | Optional wish/dua, ≤ 280 chars |
| T | `showOnWall` | boolean | guest | Explicit guest opt-in |
| U | `wallApproved` | boolean | host | Host moderation; false by default |
| V | `consent` | boolean | guest | Must be TRUE |
| W | `source` | text | client/server | `wa`, `direct`, etc.; sanitised |
| X | `version` | integer | server | 1 on create, +1 per edit |
| Y | `hostNotes` | text | host | Never overwritten by guest submission |
| Z | `lastSubmissionId` | text | client/server | Client UUID for retry deduplication |

Freeze row 1. Format phone and all text columns as plain text.

### 2.2 `Guests` — private household invitations

| Column | Field | Type | Notes |
|---|---|---|---|
| A | `code` | text | Random, unique, unguessable token; not sequential |
| B | `displayName` | text | Example: “Ali Bhai & family” |
| C | `maxParty` | integer | Combined adults + kids maximum |
| D | `allowedEvents` | text | Comma-separated IDs: `e1,e3` |
| E | `expectedPhone` | text | Optional extra check; never returned publicly |
| F | `active` | boolean | Inactive token cannot RSVP |
| G | `notes` | text | Host-only |

A token is a bearer link. Anyone who receives the link can use it. Do not describe it as OTP or phone verification. Generate tokens with a cryptographically strong/random utility (Apps Script UUID is acceptable for this small event); never create predictable codes like `ALI01`.

### 2.3 `Config` — host controls

| Key | Default | Meaning |
|---|---|---|
| `banner` | empty | Optional public announcement, ≤ 200 chars |
| `rsvpOpen` | `TRUE` | Server-side RSVP kill switch |
| `inviteOnly` | `FALSE` | Require a valid guest token (default open; `?g=TOKEN` optional prefill & caps) |
| `publicCounters` | `TRUE` | Allow aggregate public counters |
| `wishesWallEnabled` | `TRUE` | Allow host-approved (`wallApproved`) wishes to be displayed |
| `rsvpDeadline` | empty | Optional ISO datetime with +05:30 |

### 2.4 `Dashboard` — host summary

Include:
- households: Yes / Maybe / No;
- confirmed guests (Yes only);
- confirmed adults and kids;
- confirmed attendance for e1 / e2 / e3;
- pending wishes count;
- RSVP rows updated in the last 7 days.

Filter the `RSVPs` sheet by status, event flags, date and city. The dashboard is private; never publish it.

## 3. Guest identity and edit model

### Invite-only mode (recommended)

- Token is the household identity and the row-upsert key.
- Submitted phone number is contact information and may be used as an optional match against `expectedPhone`.
- Same token edits the same row.
- Different tokens are different households, even if they use the same phone number.

### Open mode (only if family chooses it)

- Without a token, the normalized phone number becomes the identity key.
- This is weaker: someone who knows another person's phone number can overwrite that RSVP.
- No free solution in this design proves phone ownership; true OTP requires an external verification service and is out of v1 scope.

## 4. API contract

The browser uses only Cloudflare Pages Function endpoints.

### `GET /api/stats`

Returns allow-listed data only:

```json
{
  "ok": true,
  "serverNow": "2026-11-28T12:00:00.000Z",
  "config": {
    "banner": "",
    "rsvpOpen": true,
    "publicCounters": false,
    "wishesWallEnabled": false
  },
  "counters": null,
  "wall": []
}
```

When public counters are enabled, `counters` may contain:
- `householdsYes`
- `guestsYes`
- `events: { e1, e2, e3 }`

Never include maybe/no counts publicly unless separately approved. Never include phone/email/tokens/raw rows.

### `GET /api/guest?code=<token>`

Success:

```json
{
  "ok": true,
  "guest": {
    "displayName": "Ali Bhai & family",
    "maxParty": 6,
    "allowedEvents": ["e1", "e3"]
  }
}
```

Invalid/inactive token:

```json
{ "ok": true, "guest": null }
```

Never return `expectedPhone`, notes, or the roster.

### `POST /api/rsvp`

Request:

```json
{
  "inviteCode": "RANDOM_PRIVATE_TOKEN",
  "name": "Ali Bhai & family",
  "phone": "9876543210",
  "status": "yes",
  "events": { "e1": true, "e2": false, "e3": true },
  "adults": 2,
  "kids": 1,
  "partyNames": "Ali, Zehra, Huzefa",
  "city": "Indore",
  "arrival": "",
  "message": "Mubarak!",
  "showOnWall": true,
  "consent": true,
  "website": "",
  "elapsedMs": 12000,
  "source": "wa"
}
```

Success:

```json
{ "ok": true, "rsvpId": "stable-id", "mode": "created" }
```

or

```json
{ "ok": true, "rsvpId": "stable-id", "mode": "updated" }
```

Failure:

```json
{ "ok": false, "error": "Please check your response and try again." }
```

Do not expose stack traces, Sheet contents or internal exception messages to the browser.

## 5. Cloudflare Pages Functions

Create `functions/_lib/gas.ts`:

```ts
export interface Env {
  GAS_WEBAPP_URL: string;
}

export async function callGas(
  env: Env,
  params: Record<string, string>,
  init?: RequestInit,
): Promise<Response> {
  if (!env.GAS_WEBAPP_URL) {
    return Response.json({ ok: false, error: "RSVP service is not configured." }, { status: 503 });
  }

  const url = new URL(env.GAS_WEBAPP_URL);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const upstream = await fetch(url.toString(), {
    ...init,
    redirect: "follow",
  });

  const body = await upstream.text();
  if (!upstream.ok) {
    return Response.json({ ok: false, error: "RSVP service is temporarily unavailable." }, { status: 502 });
  }

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
```

Create:
- `functions/api/stats.ts` → GET `action=stats`.
- `functions/api/guest.ts` → GET `action=guest&code=...`.
- `functions/api/rsvp.ts` → POST body to Apps Script with `Content-Type: text/plain;charset=UTF-8`.

Requirements:
- Same-origin requests from the browser only; reject unsupported methods.
- Limit request body size (for example 16 KB).
- Validate that `code` length and format are bounded before forwarding.
- Do not log submitted RSVP bodies.
- `GAS_WEBAPP_URL` belongs in Cloudflare Function environment variables, not client code.
- `redirect: "follow"` matters because Apps Script Content Service redirects output to `script.googleusercontent.com`.
- Test the Worker/Pages Function against a real deployment, not just a mocked fetch.

## 6. Apps Script reference implementation

Create a Sheet-bound Apps Script project and paste the code below into `Code.gs`. It is a small-event reference; review it, add tests and run it against a test Sheet before production.

```javascript
const CFG = {
  DEFAULT_MAX_PARTY: 10,
  CACHE_SECONDS: 30,
  WALL_LIMIT: 12,
  NOTIFY_EMAIL: "",
  DEFAULT_INVITE_ONLY: true,
};

const HEAD = [
  "rsvpId", "createdAt", "updatedAt", "householdKey", "inviteCode",
  "name", "phone", "email", "status", "e1", "e2", "e3",
  "adults", "kids", "totalGuests", "partyNames", "city", "arrival",
  "message", "showOnWall", "wallApproved", "consent", "source",
  "version", "hostNotes"
];

const GUEST_HEAD = ["code", "displayName", "maxParty", "allowedEvents", "expectedPhone", "active", "notes"];
const CONFIG_DEFAULTS = [
  ["banner", ""],
  ["rsvpOpen", "TRUE"],
  ["inviteOnly", "TRUE"],
  ["publicCounters", "FALSE"],
  ["wishesWallEnabled", "FALSE"],
  ["rsvpDeadline", ""]
];
const C = {};
HEAD.forEach((h, i) => C[h] = i + 1);

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const r = ss.getSheetByName("RSVPs") || ss.insertSheet("RSVPs");
  if (r.getLastRow() === 0) {
    r.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  } else {
    const existing = r.getRange(1, 1, 1, HEAD.length).getValues()[0].map(String);
    if (HEAD.some((h, i) => existing[i] !== h)) {
      throw new Error("RSVPs headers do not match v2 schema. Use a fresh test Sheet or run a reviewed migration; setup will not overwrite existing data.");
    }
  }
  r.getRange(1, 1, 1, HEAD.length).setFontWeight("bold").setBackground("#741629").setFontColor("#FFFFFF");
  r.setFrozenRows(1);

  const textFields = ["householdKey", "inviteCode", "name", "phone", "email", "partyNames", "city", "arrival", "message", "source", "hostNotes"];
  textFields.forEach(k => r.getRange(2, C[k], 3000, 1).setNumberFormat("@"));
  ["createdAt", "updatedAt"].forEach(k => r.getRange(2, C[k], 3000, 1).setNumberFormat("dd mmm yyyy, hh:mm"));

  const g = ss.getSheetByName("Guests") || ss.insertSheet("Guests");
  if (g.getLastRow() === 0) {
    g.getRange(1, 1, 1, GUEST_HEAD.length).setValues([GUEST_HEAD]);
  } else {
    const existing = g.getRange(1, 1, 1, GUEST_HEAD.length).getValues()[0].map(String);
    if (GUEST_HEAD.some((h, i) => existing[i] !== h)) {
      throw new Error("Guests headers do not match v2 schema. Do not overwrite an existing guest list.");
    }
  }
  g.getRange(1, 1, 1, GUEST_HEAD.length).setFontWeight("bold").setBackground("#741629").setFontColor("#FFFFFF");
  g.setFrozenRows(1);
  g.getRange(2, 1, 3000, 1).setNumberFormat("@");
  g.getRange(2, 5, 3000, 1).setNumberFormat("@");

  const cf = ss.getSheetByName("Config") || ss.insertSheet("Config");
  const currentConfig = cf.getLastRow() > 0
    ? cf.getRange(1, 1, cf.getLastRow(), 2).getValues()
    : [];
  const currentKeys = new Set(currentConfig.map(row => String(row[0] || "").trim()));
  const missingConfig = CONFIG_DEFAULTS.filter(row => !currentKeys.has(row[0]));
  if (missingConfig.length) {
    cf.getRange(cf.getLastRow() + 1, 1, missingConfig.length, 2).setValues(missingConfig);
  }

  const dash = ss.getSheetByName("Dashboard") || ss.insertSheet("Dashboard");
  buildDashboard_(dash);
}

function buildDashboard_(d) {
  const rows = [
    ["Households — Yes", '=COUNTIF(RSVPs!I:I,"yes")'],
    ["Households — Maybe", '=COUNTIF(RSVPs!I:I,"maybe")'],
    ["Households — No", '=COUNTIF(RSVPs!I:I,"no")'],
    ["Confirmed guests — Yes", '=SUMIF(RSVPs!I:I,"yes",RSVPs!O:O)'],
    ["Confirmed adults — Yes", '=SUMIF(RSVPs!I:I,"yes",RSVPs!M:M)'],
    ["Confirmed kids — Yes", '=SUMIF(RSVPs!I:I,"yes",RSVPs!N:N)'],
    ["Katha & Mama Mosala — Yes", '=SUMIFS(RSVPs!O:O,RSVPs!I:I,"yes",RSVPs!J:J,TRUE)'],
    ["Darees & Pannat — Yes", '=SUMIFS(RSVPs!O:O,RSVPs!I:I,"yes",RSVPs!K:K,TRUE)'],
    ["Darees & Walima — Yes", '=SUMIFS(RSVPs!O:O,RSVPs!I:I,"yes",RSVPs!L:L,TRUE)'],
    ["Wishes awaiting approval", '=COUNTIFS(RSVPs!T:T,TRUE,RSVPs!U:U,FALSE,RSVPs!S:S,"<>")']
  ];
  d.clearContents();
  rows.forEach((row, i) => {
    d.getRange(i + 1, 1).setValue(row[0]).setFontWeight("bold");
    d.getRange(i + 1, 2).setFormula(row[1]);
  });
}

function doGet(e) {
  try {
    const action = String((e && e.parameter && e.parameter.action) || "stats");
    if (action === "stats") return json_(stats_());
    if (action === "guest") return json_({ ok: true, guest: guest_(e.parameter.code) });
    return json_({ ok: false, error: "Unknown action" });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "Service temporarily unavailable" });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw || raw.length > 16000) throw new Error("invalid_payload");
    const payload = JSON.parse(raw);
    const result = saveRsvp_(payload);
    CacheService.getScriptCache().remove("public_stats_v2");
    return json_(Object.assign({ ok: true }, result));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: publicError_(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function saveRsvp_(d) {
  if (!d || typeof d !== "object") throw new Error("invalid_payload");
  if (String(d.website || "").trim() !== "") throw new Error("spam");
  const elapsed = Number(d.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < 2500) throw new Error("spam");

  const cfg = config_();
  if (!cfg.rsvpOpen) throw new Error("closed");
  if (cfg.rsvpDeadline) {
    const deadlineMs = Date.parse(cfg.rsvpDeadline);
    if (!Number.isFinite(deadlineMs)) throw new Error("invalid_config");
    if (Date.now() > deadlineMs) throw new Error("closed");
  }

  const name = clean_(d.name, 80);
  const phone = normPhone_(d.phone);
  const status = ["yes", "maybe", "no"].includes(String(d.status)) ? String(d.status) : "";
  if (name.length < 2) throw new Error("name");
  if (!phone) throw new Error("phone");
  if (!status) throw new Error("status");
  if (d.consent !== true) throw new Error("consent");

  const code = String(d.inviteCode || "").trim().toUpperCase();
  const guest = code ? guestRecord_(code) : null;
  if (cfg.inviteOnly && !guest) throw new Error("invite");
  if (code && !guest) throw new Error("invite");
  if (guest && guest.active !== true) throw new Error("invite");

  if (guest && guest.expectedPhone) {
    if (normPhone_(guest.expectedPhone) !== phone) throw new Error("phone_mismatch");
  }

  const allowed = guest ? guest.allowedEvents : ["e1", "e2", "e3"];
  const inputEvents = d.events || {};
  let events = {};
  ["e1", "e2", "e3"].forEach(k => {
    const selected = inputEvents[k] === true;
    if (selected && allowed.indexOf(k) === -1) throw new Error("event_not_allowed");
    events[k] = selected;
  });

  let adults = 0;
  let kids = 0;
  const maxParty = guest ? guest.maxParty : CFG.DEFAULT_MAX_PARTY;

  if (status === "no") {
    if (["e1", "e2", "e3"].some(k => events[k])) throw new Error("no_events_for_no");
    adults = 0;
    kids = 0;
  } else {
    adults = integer_(d.adults);
    kids = integer_(d.kids);
    if (adults === null || adults < 1) throw new Error("adults");
    if (kids === null || kids < 0) throw new Error("kids");
    if (adults + kids > maxParty) throw new Error("party_limit");
    if (!["e1", "e2", "e3"].some(k => events[k])) throw new Error("select_event");
  }

  const email = clean_(d.email, 120);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("email");

  const householdKey = code ? "invite:" + code : "phone:" + phone;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("RSVPs");
  if (!sh) throw new Error("missing_sheet");
  const last = sh.getLastRow();
  let rowIndex = 0;

  if (last > 1) {
    const keys = sh.getRange(2, C.householdKey, last - 1, 1).getValues();
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0]) === householdKey) { rowIndex = i + 2; break; }
    }
  }

  const now = new Date();
  let rsvpId = Utilities.getUuid().replace(/-/g, "").slice(0, 12);
  let createdAt = now;
  let version = 1;
  let hostNotes = "";
  let wallApproved = false;

  const message = clean_(d.message, 280);
  const showOnWall = d.showOnWall === true;

  if (rowIndex) {
    const previous = sh.getRange(rowIndex, 1, 1, HEAD.length).getValues()[0];
    rsvpId = previous[C.rsvpId - 1] || rsvpId;
    createdAt = previous[C.createdAt - 1] || now;
    version = (Number(previous[C.version - 1]) || 1) + 1;
    hostNotes = previous[C.hostNotes - 1] || "";
    const oldMessage = String(previous[C.message - 1] || "");
    wallApproved = previous[C.wallApproved - 1] === true && oldMessage === message && showOnWall;
  }

  const row = [
    rsvpId, createdAt, now, householdKey, code, name, phone, email, status,
    status === "no" ? false : events.e1,
    status === "no" ? false : events.e2,
    status === "no" ? false : events.e3,
    adults, kids, adults + kids,
    clean_(d.partyNames, 300), clean_(d.city, 60), clean_(d.arrival, 40),
    message, showOnWall, wallApproved, true, clean_(d.source, 20),
    version, hostNotes
  ];

  if (rowIndex) sh.getRange(rowIndex, 1, 1, HEAD.length).setValues([row]);
  else sh.appendRow(row);

  if (CFG.NOTIFY_EMAIL && MailApp.getRemainingDailyQuota() > 0) {
    try {
      MailApp.sendEmail(
        CFG.NOTIFY_EMAIL,
        "Wedding RSVP received — " + name,
        name + " · " + status + " · guests " + (adults + kids)
      );
    } catch (mailError) {
      console.error(mailError);
    }
  }

  return { rsvpId: rsvpId, mode: rowIndex ? "updated" : "created" };
}

function stats_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get("public_stats_v2");
  if (cached) {
    const data = JSON.parse(cached);
    data.serverNow = new Date().toISOString();
    return data;
  }

  const cfg = config_();
  const out = {
    ok: true,
    serverNow: new Date().toISOString(),
    config: {
      banner: cfg.banner,
      rsvpOpen: cfg.rsvpOpen,
      publicCounters: cfg.publicCounters,
      wishesWallEnabled: cfg.wishesWallEnabled
    },
    counters: null,
    wall: []
  };

  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("RSVPs");
  if (!sh) throw new Error("missing_sheet");
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, HEAD.length).getValues() : [];

  if (cfg.publicCounters) {
    const counters = { householdsYes: 0, guestsYes: 0, events: { e1: 0, e2: 0, e3: 0 } };
    rows.forEach(r => {
      if (r[C.status - 1] !== "yes") return;
      const total = Number(r[C.totalGuests - 1]) || 0;
      counters.householdsYes++;
      counters.guestsYes += total;
      ["e1", "e2", "e3"].forEach(k => {
        if (r[C[k] - 1] === true) counters.events[k] += total;
      });
    });
    out.counters = counters;
  }

  if (cfg.wishesWallEnabled) {
    rows.forEach(r => {
      if (r[C.showOnWall - 1] !== true || r[C.wallApproved - 1] !== true || !r[C.message - 1]) return;
      const firstName = String(r[C.name - 1] || "").trim().split(/\s+/)[0].slice(0, 40);
      out.wall.push({
        name: firstName,
        city: String(r[C.city - 1] || "").slice(0, 60),
        message: String(r[C.message - 1]).slice(0, 280),
        at: r[C.updatedAt - 1] instanceof Date ? r[C.updatedAt - 1].toISOString() : ""
      });
    });
    out.wall = out.wall.slice(-CFG.WALL_LIMIT).reverse();
  }

  cache.put("public_stats_v2", JSON.stringify(out), CFG.CACHE_SECONDS);
  return out;
}

function guest_(code) {
  const g = guestRecord_(code);
  if (!g || g.active !== true) return null;
  return {
    displayName: g.displayName,
    maxParty: g.maxParty,
    allowedEvents: g.allowedEvents
  };
}

function guestRecord_(code) {
  const token = String(code || "").trim().toUpperCase().slice(0, 64);
  if (!token) return null;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Guests");
  if (!sh || sh.getLastRow() < 2) return null;
  const values = sh.getRange(2, 1, sh.getLastRow() - 1, GUEST_HEAD.length).getValues();
  const row = values.find(r => String(r[0]).trim().toUpperCase() === token);
  if (!row) return null;

  const allowed = String(row[3] || "").split(",").map(x => x.trim()).filter(x => ["e1", "e2", "e3"].includes(x));
  return {
    code: token,
    displayName: String(row[1] || "").slice(0, 80),
    maxParty: Math.max(1, Math.min(30, integer_(row[2]) || CFG.DEFAULT_MAX_PARTY)),
    allowedEvents: allowed,
    expectedPhone: normPhone_(row[4]),
    active: String(row[5]).toUpperCase() !== "FALSE" && row[5] !== false
  };
}

function config_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Config");
  const obj = {
    banner: "",
    rsvpOpen: true,
    inviteOnly: CFG.DEFAULT_INVITE_ONLY,
    publicCounters: false,
    wishesWallEnabled: false,
    rsvpDeadline: ""
  };
  if (!sh || sh.getLastRow() < 1) return obj;
  sh.getRange(1, 1, sh.getLastRow(), 2).getValues().forEach(r => {
    const key = String(r[0] || "").trim();
    const value = r[1];
    if (key === "banner") obj.banner = String(value || "").slice(0, 200);
    if (key === "rsvpOpen") obj.rsvpOpen = String(value).toUpperCase() !== "FALSE";
    if (key === "inviteOnly") obj.inviteOnly = String(value).toUpperCase() !== "FALSE";
    if (key === "publicCounters") obj.publicCounters = String(value).toUpperCase() === "TRUE";
    if (key === "wishesWallEnabled") obj.wishesWallEnabled = String(value).toUpperCase() === "TRUE";
    if (key === "rsvpDeadline") obj.rsvpDeadline = String(value || "").trim();
  });
  return obj;
}

function integer_(value) {
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

function normPhone_(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 10) digits = "91" + digits;
  else if (digits.length === 11 && digits.charAt(0) === "0") digits = "91" + digits.slice(1);
  return digits.length >= 11 && digits.length <= 15 ? digits : "";
}

function clean_(value, max) {
  let s = String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
  if (/^[=+\-@]/.test(s)) s = " " + s;
  return s;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function publicError_(err) {
  const code = String(err && err.message || "");
  const safe = {
    closed: "RSVPs are closed.",
    invite: "This invitation link is invalid or inactive. Please contact the family.",
    phone_mismatch: "Please use the WhatsApp number associated with this invitation.",
    party_limit: "The total number of guests is above your invitation limit.",
    event_not_allowed: "One or more selected functions are not part of this invitation.",
    select_event: "Please select at least one function.",
    phone: "Please enter a valid WhatsApp number.",
    name: "Please enter your name.",
    consent: "Please accept the privacy notice to continue.",
    status: "Please choose your response.",
    adults: "Please enter a valid adult count.",
    kids: "Please enter a valid children count.",
    email: "Please enter a valid email address.",
    spam: "Please try again.",
    no_events_for_no: "A decline response cannot include attendance.",
  };
  return safe[code] || "We couldn't save your reply. Please try again.";
}

/* Run once to fill missing tokens for pre-created guest rows. */
function fillMissingGuestCodes() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Guests");
  if (!sh || sh.getLastRow() < 2) return;
  const range = sh.getRange(2, 1, sh.getLastRow() - 1, GUEST_HEAD.length);
  const rows = range.getValues();
  rows.forEach(row => {
    if (!String(row[1] || "").trim()) return;
    if (!String(row[0] || "").trim()) row[0] = Utilities.getUuid().replace(/-/g, "").toUpperCase();
    if (row[2] === "" || row[2] == null) row[2] = CFG.DEFAULT_MAX_PARTY;
    if (row[3] === "" || row[3] == null) row[3] = "e1,e2,e3";
    if (row[5] === "" || row[5] == null) row[5] = true;
  });
  range.setValues(rows);
}
```

`backend/appsscript.json`:

```json
{
  "timeZone": "Asia/Kolkata",
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  }
}
```

The `ANYONE_ANONYMOUS` setting is required for guests who are not signed into the deploying Google account. A Google Workspace administrator may restrict anonymous web-app deployment; verify this before choosing the account.

### Pages Function route examples

`functions/api/stats.ts`:

```ts
import { callGas, type Env } from "../_lib/gas";

export const onRequestGet: PagesFunction<Env> = ({ env }) =>
  callGas(env, { action: "stats" });
```

`functions/api/guest.ts`:

```ts
import { callGas, type Env } from "../_lib/gas";

export const onRequestGet: PagesFunction<Env> = ({ request, env }) => {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!/^[A-F0-9]{32}$/i.test(code)) {
    return Response.json({ ok: true, guest: null });
  }
  return callGas(env, { action: "guest", code });
};
```

`functions/api/rsvp.ts`:

```ts
import { callGas, type Env } from "../_lib/gas";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const raw = await request.text();
  if (raw.length > 16000) {
    return Response.json({ ok: false, error: "Please check your response." }, { status: 413 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false, error: "Please check your response." }, { status: 400 });
  }
  return callGas(env, {}, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify(payload)
  });
};
```

The route examples are intentionally thin. The Apps Script backend remains authoritative for token, event, party-size, consent and RSVP-open validation.

### Important code-review notes

Before production, the agent must verify:
- The Apps Script project is bound to the intended private Sheet.
- `setup()` is run once and headers are correct; it must not be used as a destructive reset.
- `Guests` rows are populated with the right allowed functions and max party size before turning invite-only mode on.
- The `fillMissingGuestCodes()` helper is run only after guest household rows are created.
- The Pages Function correctly follows the GAS Content Service redirect for both GET and POST.
- The Apps Script `expectedPhone` matching behaviour is tested with normalized formats.
- The exact formulas and event-count semantics match the family's answer to PRD Q8.
- The example code has not been production-tested by this specification author.

## 7. Privacy and abuse controls

| Risk | Required control |
|---|---|
| Token guessing | Random long tokens; no sequential IDs |
| Forwarded token | Explain bearer-link model; optional expected phone check |
| Unauthorized event selection | Server checks `allowedEvents` |
| Party overbooking | Server checks adults + kids against `maxParty` |
| RSVP spam | Honeypot, elapsed-time heuristic, server validation, lock; monitor logs |
| Formula injection | Plain-text columns and formula-prefix neutralisation |
| Public data leak | Allow-list response object; no raw row serialization |
| Public wish exposure | Guest opt-in + host approval |
| Host notes overwritten | Preserve `hostNotes` on guest update |
| Duplicate submissions | Stable household key and row upsert |
| RSVP abuse after closure | Server-side `rsvpOpen` and deadline checks |
| Guest list leak | Never return roster; share Sheet with intended hosts only |

A honeypot and elapsed-time check are lightweight spam filters, not strong bot protection. Do not advertise them as full security.

## 8. Deployment sequence

1. Create a new Google Sheet; keep sharing restricted to intended family hosts.
2. Open **Extensions → Apps Script** and paste `Code.gs`.
3. Enable the `appsscript.json` manifest view and set the timezone to `Asia/Kolkata`.
4. Run `setup()` once and approve requested permissions.
5. Add a few test households to `Guests`, with allowed event IDs and party sizes.
6. Run `fillMissingGuestCodes()` and copy test links from the private Sheet.
7. Deploy **Deploy → New deployment → Web app**:
   - Execute as: deploying account.
   - Access: anyone anonymous, if permitted by the deploying Google account/Workspace policy.
8. Copy the `/exec` URL into the Cloudflare Pages Function environment variable `GAS_WEBAPP_URL`. Do not add it to a `VITE_*` variable.
9. Deploy Pages Functions and static site to a Cloudflare Preview URL.
10. Test real browser requests from that preview URL through `/api/*` and check the Sheet. `curl` to Apps Script alone is insufficient.
11. For each Apps Script change, deploy a new version; the existing `/exec` URL can remain the same when updating that deployment.
12. Before public launch, verify the live RSVP flow with one internal household and remove test rows.

## 9. Free-tier notes (verify before deployment)

Current published references list Apps Script consumer-account script runtime at six minutes per execution and 30 simultaneous executions per user; quotas can change without notice. Cloudflare Pages Functions use Workers request quotas; the free plan currently documents 100,000 requests/day shared across Workers and Pages Functions. Static asset requests remain free/unlimited. Recheck official pages before the event.

- Apps Script quotas: https://developers.google.com/apps-script/guides/services/quotas
- Cloudflare Pages Functions pricing: https://developers.cloudflare.com/pages/functions/pricing/

## 10. After-event retention

- Export CSV privately for the family.
- Keep access restricted.
- Delete or archive the RSVP Sheet according to the family-approved retention date (the working default is within 30 days after the wedding).
- Disable the public Apps Script deployment and Cloudflare RSVP endpoints when no longer needed.
- Keep a minimal, non-personal thank-you page if the family wants the website to remain live.
