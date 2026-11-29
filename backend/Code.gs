const CFG = {
  DEFAULT_MAX_PARTY: 10,
  CACHE_SECONDS: 30,
  WALL_LIMIT: 12,
  DEFAULT_INVITE_ONLY: false,
  LOCK_WAIT_MS: 8000,
};

const TOKEN_RE = /^[A-Za-z0-9_-]{8,64}$/;

const HEAD = [
  "rsvpId", "createdAt", "updatedAt", "householdKey", "inviteCode",
  "name", "phone", "email", "status", "e1", "e2", "e3",
  "adults", "kids", "totalGuests", "partyNames", "city", "arrival",
  "message", "showOnWall", "wallApproved", "consent", "source",
  "version", "hostNotes", "lastSubmissionId"
];

const GUEST_HEAD = ["code", "displayName", "maxParty", "allowedEvents", "expectedPhone", "active", "notes"];

const CONFIG_DEFAULTS = [
  ["banner", ""],
  ["rsvpOpen", "TRUE"],
  ["inviteOnly", "FALSE"],
  ["publicCounters", "TRUE"],
  ["wishesWallEnabled", "TRUE"],
  ["rsvpDeadline", ""]
];

const C = {};
HEAD.forEach((h, i) => { C[h] = i + 1; });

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

  const textFields = [
    "rsvpId", "householdKey", "inviteCode", "name", "phone", "email",
    "partyNames", "city", "arrival", "message", "source", "hostNotes", "lastSubmissionId"
  ];
  textFields.forEach(k => r.getRange(2, C[k], 3000, 1).setNumberFormat("@"));
  ["createdAt", "updatedAt"].forEach(k => r.getRange(2, C[k], 3000, 1).setNumberFormat("dd mmm yyyy, hh:mm"));

  const checkboxRule = SpreadsheetApp.newDataValidation().requireCheckbox().build();
  const checkboxFields = ["e1", "e2", "e3", "wallApproved"];
  const existingRsvpRows = Math.max(0, r.getLastRow() - 1);
  checkboxFields.forEach(k => {
    r.getRange(2, C[k], 3000, 1).setDataValidation(checkboxRule);
    if (existingRsvpRows > 0) {
      r.getRange(2, C[k], existingRsvpRows, 1).insertCheckboxes();
    }
  });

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
    const params = (e && e.parameter) || {};
    const action = String(params.action || "stats");
    if (action === "stats") return json_(stats_());
    if (action === "guest") return json_({ ok: true, guest: guest_(params.code) });
    if (action === "admin_list") return json_(adminList_(params));
    return json_({ ok: false, error: "Unknown action" });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: publicError_(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(CFG.LOCK_WAIT_MS);
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw || raw.length > 32000) throw new Error("invalid_payload");
    const payload = JSON.parse(raw);
    const action = String((payload && payload.action) || "rsvp");
    if (action === "admin_bulk_add") return json_(adminBulkAdd_(payload));
    if (action === "admin_update") return json_(adminUpdateGuest_(payload));
    const result = saveRsvp_(payload);
    if (!result.deduplicated) {
      CacheService.getScriptCache().remove("public_stats_v2");
    }
    return json_(Object.assign({ ok: true }, result));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: publicError_(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function saveRsvp_(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("invalid_payload");
  if (String(d.website || "").trim() !== "") throw new Error("spam");

  const cfg = config_();
  if (!cfg.rsvpOpen) throw new Error("closed");
  if (cfg.rsvpDeadline) {
    const deadlineMs = Date.parse(cfg.rsvpDeadline);
    if (!Number.isFinite(deadlineMs)) throw new Error("invalid_config");
    if (Date.now() > deadlineMs) throw new Error("closed");
  }

  const rawCode = String(d.inviteCode || "").trim();
  if (rawCode && !TOKEN_RE.test(rawCode)) throw new Error("invite");
  const code = rawCode ? rawCode.toUpperCase() : "";
  const guest = rawCode ? guestRecord_(rawCode) : null;
  if (cfg.inviteOnly && !guest) throw new Error("invite");
  if (rawCode && !guest) throw new Error("invite");
  if (guest && guest.active !== true) throw new Error("invite");

  const name = clean_(d.name, 80) || (guest ? guest.displayName : "");
  const rawPhone = String(d.phone == null ? "" : d.phone).trim();
  const phone = rawPhone ? normPhone_(d.phone, d.countryCode) : "";
  const status = ["yes", "maybe", "no"].includes(String(d.status)) ? String(d.status) : "";
  if (name.length < 2) throw new Error("name");
  if (rawPhone && !phone) throw new Error("phone");
  if (!guest && !phone) throw new Error("phone");
  if (!status) throw new Error("status");
  if (!guest && d.consent !== true) throw new Error("consent");

  if (guest && guest.expectedPhone && phone) {
    if (guest.expectedPhone !== phone) throw new Error("phone_mismatch");
  }

  const allowed = guest && guest.allowedEvents.length ? guest.allowedEvents : ["e1", "e2", "e3"];
  const inputEvents = (d.events && typeof d.events === "object" && !Array.isArray(d.events)) ? d.events : {};
  const events = {};
  ["e1", "e2", "e3"].forEach(k => {
    const selected = inputEvents[k] === true;
    if (selected && allowed.indexOf(k) === -1) throw new Error("event_not_allowed");
    events[k] = selected;
  });

  if (guest && status !== "no" && !["e1", "e2", "e3"].some(k => events[k])) {
    const fallbackEvent = allowed.indexOf("e3") !== -1 ? "e3" : allowed[0];
    if (fallbackEvent) events[fallbackEvent] = true;
  }

  let adults = 0;
  let kids = 0;
  const maxParty = guest ? guest.maxParty : CFG.DEFAULT_MAX_PARTY;

  if (status === "no") {
    if (["e1", "e2", "e3"].some(k => events[k])) throw new Error("no_events_for_no");
    adults = 0;
    kids = 0;
  } else {
    adults = d.adults === undefined && guest ? 1 : integer_(d.adults);
    kids = d.kids === undefined && guest ? 0 : integer_(d.kids);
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

  const submissionId = clean_(d.submissionId, 64);
  const message = clean_(d.message, 280);
  const showOnWall = d.showOnWall === true;

  const now = new Date();
  let rsvpId = Utilities.getUuid().replace(/-/g, "").slice(0, 12);
  let createdAt = now;
  let version = 1;
  let hostNotes = "";
  let wallApproved = false;

  if (rowIndex) {
    const previous = sh.getRange(rowIndex, 1, 1, HEAD.length).getValues()[0];
    if (submissionId && String(previous[C.lastSubmissionId - 1] || "") === submissionId) {
      const prevVersion = Number(previous[C.version - 1]) || 1;
      return {
        rsvpId: String(previous[C.rsvpId - 1] || ""),
        mode: prevVersion === 1 ? "created" : "updated",
        deduplicated: true
      };
    }
    rsvpId = previous[C.rsvpId - 1] || rsvpId;
    createdAt = previous[C.createdAt - 1] || now;
    version = (Number(previous[C.version - 1]) || 1) + 1;
    hostNotes = previous[C.hostNotes - 1] || "";
    const oldMessage = String(previous[C.message - 1] || "");
    wallApproved = isTrue_(previous[C.wallApproved - 1]) && oldMessage === message && showOnWall;
  } else {
    const elapsed = Number(d.elapsedMs);
    if (!Number.isFinite(elapsed) || elapsed < 2500) throw new Error("spam");
  }

  const row = [
    rsvpId, createdAt, now, householdKey, code, name, phone, email, status,
    status === "no" ? false : events.e1,
    status === "no" ? false : events.e2,
    status === "no" ? false : events.e3,
    adults, kids, adults + kids,
    clean_(d.partyNames, 300), clean_(d.city, 60), clean_(d.arrival, 40),
    message, showOnWall, wallApproved, true, clean_(d.source, 20),
    version, hostNotes, submissionId
  ];

  const targetRow = rowIndex || nextRow_(sh);
  sh.getRange(targetRow, C.phone).setNumberFormat("@");
  sh.getRange(targetRow, 1, 1, HEAD.length).setValues([row]);
  sh.getRange(targetRow, C.e1, 1, 3).insertCheckboxes();
  sh.getRange(targetRow, C.wallApproved).insertCheckboxes();

  return { rsvpId: rsvpId, mode: rowIndex ? "updated" : "created" };
}

function nextRow_(sh) {
  const last = sh.getLastRow();
  if (last <= 1) return 2;
  const ids = sh.getRange(2, C.rsvpId, last - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0] || "").trim() !== "") return i + 3;
  }
  return 2;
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
      if (!String(r[C.rsvpId - 1] || "").trim()) return;
      if (String(r[C.status - 1] || "").trim().toLowerCase() !== "yes") return;
      const total = Number(r[C.totalGuests - 1]) || 0;
      counters.householdsYes++;
      counters.guestsYes += total;
      ["e1", "e2", "e3"].forEach(k => {
        if (isTrue_(r[C[k] - 1])) counters.events[k] += total;
      });
    });
    out.counters = counters;
  }

  if (cfg.wishesWallEnabled) {
    rows.forEach(r => {
      if (!String(r[C.rsvpId - 1] || "").trim()) return;
      if (!isTrue_(r[C.showOnWall - 1]) || !isTrue_(r[C.wallApproved - 1]) || !String(r[C.message - 1] || "").trim()) return;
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
  let currentStatus = null;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("RSVPs");
  if (sh && sh.getLastRow() > 1) {
    const values = sh.getRange(2, 1, sh.getLastRow() - 1, C.status).getValues();
    const targetKey = "invite:" + g.code;
    for (let i = 0; i < values.length; i++) {
      const rowKey = String(values[i][C.householdKey - 1] || "").trim();
      const rowCode = String(values[i][C.inviteCode - 1] || "").trim().toUpperCase();
      if (rowKey === targetKey || rowCode === g.code) {
        const s = String(values[i][C.status - 1] || "").trim().toLowerCase();
        if (s === "yes" || s === "maybe" || s === "no") currentStatus = s;
        break;
      }
    }
  }
  return {
    displayName: g.displayName,
    maxParty: g.maxParty,
    allowedEvents: g.allowedEvents,
    currentStatus: currentStatus
  };
}

function assertAdmin_(secret) {
  if (typeof PropertiesService === "undefined") return;
  const expected = String(PropertiesService.getScriptProperties().getProperty("ADMIN_SECRET") || "").trim();
  if (expected && String(secret || "").trim() !== expected) {
    throw new Error("unauthorized");
  }
}

function adminList_(params) {
  assertAdmin_(params && params.secret);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const gSheet = ss.getSheetByName("Guests");
  const rSheet = ss.getSheetByName("RSVPs");

  const rsvpByCode = {};
  if (rSheet && rSheet.getLastRow() > 1) {
    const rRows = rSheet.getRange(2, 1, rSheet.getLastRow() - 1, HEAD.length).getValues();
    rRows.forEach(r => {
      const code = String(r[C.inviteCode - 1] || "").trim().toUpperCase();
      if (!code) return;
      const st = String(r[C.status - 1] || "").trim().toLowerCase();
      rsvpByCode[code] = {
        status: (st === "yes" || st === "maybe" || st === "no") ? st : null,
        totalGuests: Number(r[C.totalGuests - 1]) || 0,
        updatedAt: r[C.updatedAt - 1] instanceof Date ? r[C.updatedAt - 1].toISOString() : ""
      };
    });
  }

  const guests = [];
  const summary = { total: 0, sent: 0, yes: 0, no: 0, pending: 0 };
  if (gSheet && gSheet.getLastRow() > 1) {
    const cols = Math.max(GUEST_HEAD.length + 1, gSheet.getLastColumn ? gSheet.getLastColumn() : GUEST_HEAD.length + 1);
    const gRows = gSheet.getRange(2, 1, gSheet.getLastRow() - 1, cols).getValues();
    gRows.forEach(r => {
      const code = String(r[0] || "").trim().toUpperCase();
      const displayName = String(r[1] || "").trim();
      if (!code && !displayName) return;
      const active = !isFalse_(r[5]);
      const sent = isTrue_(r[7]);
      const reply = rsvpByCode[code] || null;
      const status = reply ? reply.status : null;
      if (active) {
        summary.total++;
        if (sent) summary.sent++;
        if (status === "yes") summary.yes++;
        else if (status === "no") summary.no++;
        else summary.pending++;
      }
      guests.push({
        code: code,
        displayName: displayName,
        maxParty: Math.max(1, Math.min(30, integer_(r[2]) || CFG.DEFAULT_MAX_PARTY)),
        active: active,
        notes: String(r[6] || ""),
        sent: sent,
        status: status,
        totalGuests: reply ? reply.totalGuests : 0,
        updatedAt: reply ? reply.updatedAt : ""
      });
    });
  }

  return { ok: true, guests: guests, summary: summary };
}

function adminBulkAdd_(d) {
  assertAdmin_(d && d.secret);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Guests");
  if (!sh) throw new Error("missing_sheet");
  if (String(sh.getRange(1, 8).getValues()[0][0] || "").trim() === "") {
    sh.getRange(1, 8).setValue("sent").setFontWeight("bold").setBackground("#741629").setFontColor("#FFFFFF");
  }

  const existingNames = {};
  const last = sh.getLastRow();
  if (last > 1) {
    sh.getRange(2, 2, last - 1, 1).getValues().forEach(r => {
      const n = String(r[0] || "").trim().toLowerCase();
      if (n) existingNames[n] = true;
    });
  }

  const inputNames = Array.isArray(d.names) ? d.names.slice(0, 200) : [];
  const added = [];
  const skippedDuplicates = [];
  const rowsToInsert = [];

  inputNames.forEach(raw => {
    const cleanName = clean_(raw, 80);
    if (cleanName.length < 2) return;
    const key = cleanName.toLowerCase();
    if (existingNames[key]) {
      skippedDuplicates.push(cleanName);
      return;
    }
    existingNames[key] = true;
    const code = Utilities.getUuid().replace(/-/g, "").slice(0, 10).toUpperCase();
    rowsToInsert.push([code, cleanName, 1, "e1,e2,e3", "", true, "", false]);
    added.push({ code: code, displayName: cleanName });
  });

  if (rowsToInsert.length > 0) {
    const startRow = Math.max(2, last + 1);
    sh.getRange(startRow, 1, rowsToInsert.length, 1).setNumberFormat("@");
    sh.getRange(startRow, 1, rowsToInsert.length, 8).setValues(rowsToInsert);
    sh.getRange(startRow, 6, rowsToInsert.length, 1).insertCheckboxes();
    sh.getRange(startRow, 8, rowsToInsert.length, 1).insertCheckboxes();
  }

  return { ok: true, added: added, skippedDuplicates: skippedDuplicates };
}

function adminUpdateGuest_(d) {
  assertAdmin_(d && d.secret);
  const rawCode = String((d && d.code) || "").trim().toUpperCase();
  if (!TOKEN_RE.test(rawCode)) throw new Error("invite");
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Guests");
  if (!sh || sh.getLastRow() < 2) throw new Error("invite");

  const last = sh.getLastRow();
  const codes = sh.getRange(2, 1, last - 1, 1).getValues();
  let rowIndex = 0;
  for (let i = 0; i < codes.length; i++) {
    if (String(codes[i][0] || "").trim().toUpperCase() === rawCode) {
      rowIndex = i + 2;
      break;
    }
  }
  if (!rowIndex) throw new Error("invite");

  if (typeof d.active === "boolean") {
    sh.getRange(rowIndex, 6).setValues([[d.active]]).insertCheckboxes();
  }
  if (typeof d.sent === "boolean") {
    if (String(sh.getRange(1, 8).getValues()[0][0] || "").trim() === "") {
      sh.getRange(1, 8).setValue("sent").setFontWeight("bold").setBackground("#741629").setFontColor("#FFFFFF");
    }
    sh.getRange(rowIndex, 8).setValues([[d.sent]]).insertCheckboxes();
  }

  const row = sh.getRange(rowIndex, 1, 1, 8).getValues()[0];
  return {
    ok: true,
    code: rawCode,
    active: !isFalse_(row[5]),
    sent: isTrue_(row[7])
  };
}

function guestRecord_(code) {
  const raw = String(code || "").trim();
  if (!TOKEN_RE.test(raw)) return null;
  const token = raw.toUpperCase();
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
    expectedPhone: normExpectedPhone_(row[4]),
    active: !isFalse_(row[5])
  };
}

function config_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Config");
  const obj = {
    banner: "",
    rsvpOpen: true,
    inviteOnly: CFG.DEFAULT_INVITE_ONLY,
    publicCounters: true,
    wishesWallEnabled: true,
    rsvpDeadline: ""
  };
  if (!sh || sh.getLastRow() < 1) return obj;
  sh.getRange(1, 1, sh.getLastRow(), 2).getValues().forEach(r => {
    const key = String(r[0] || "").trim();
    const value = r[1];
    if (key === "banner") obj.banner = String(value || "").slice(0, 200);
    if (key === "rsvpOpen") obj.rsvpOpen = !isFalse_(value);
    if (key === "inviteOnly") obj.inviteOnly = isTrue_(value);
    if (key === "publicCounters") obj.publicCounters = !isFalse_(value);
    if (key === "wishesWallEnabled") obj.wishesWallEnabled = !isFalse_(value);
    if (key === "rsvpDeadline") obj.rsvpDeadline = String(value || "").trim();
  });
  return obj;
}

function isTrue_(value) {
  if (value === true) return true;
  if (typeof value === "string") return value.trim().toUpperCase() === "TRUE";
  return false;
}

function isFalse_(value) {
  if (value === false) return true;
  if (typeof value === "string") return value.trim().toUpperCase() === "FALSE";
  return false;
}

function integer_(value) {
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

function normPhone_(value, countryCode) {
  let raw = String(value == null ? "" : value).trim();
  if (!raw) return "";
  if (raw.indexOf("00") === 0) {
    raw = "+" + raw.slice(2);
  }
  if (raw.charAt(0) === "+") {
    const digits = raw.slice(1).replace(/\D/g, "");
    return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : "";
  }
  const cc = String(countryCode == null ? "" : countryCode).replace(/\D/g, "");
  if (!/^[1-9]\d{0,3}$/.test(cc)) return "";
  let national = raw.replace(/\D/g, "");
  if (cc === "91" && national.length === 11 && national.charAt(0) === "0") {
    national = national.slice(1);
  }
  if (cc === "91" && national.length !== 10) return "";
  const digits = cc + national;
  return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : "";
}

function normExpectedPhone_(value) {
  const raw = String(value == null ? "" : value).trim();
  if (!raw) return "";
  if (raw.charAt(0) === "+" || raw.indexOf("00") === 0) return normPhone_(raw);
  const digits = raw.replace(/\D/g, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : "";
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
  const code = String((err && err.message) || "");
  const safe = {
    closed: "RSVPs are closed.",
    invite: "This invitation link is invalid or inactive. Please contact the family.",
    phone_mismatch: "Please use the WhatsApp number associated with this invitation.",
    party_limit: "The total number of guests is above your invitation limit.",
    event_not_allowed: "One or more selected functions are not part of this invitation.",
    select_event: "Please select at least one function.",
    phone: "Please enter a valid WhatsApp number with country code.",
    name: "Please enter your name.",
    consent: "Please accept the privacy notice to continue.",
    status: "Please choose your response.",
    adults: "Please enter a valid adult count.",
    kids: "Please enter a valid children count.",
    email: "Please enter a valid email address.",
    spam: "Please try again.",
    no_events_for_no: "A decline response cannot include attendance.",
    unauthorized: "Unauthorized.",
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
