import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";

type CellValue = string | number | boolean | Date | null;

class MockRange {
  private readonly sheet: MockSheet;
  private readonly row: number;
  private readonly col: number;
  private readonly numRows: number;
  private readonly numCols: number;

  constructor(sheet: MockSheet, row: number, col: number, numRows: number, numCols: number) {
    this.sheet = sheet;
    this.row = row;
    this.col = col;
    this.numRows = numRows;
    this.numCols = numCols;
  }

  getValues(): CellValue[][] {
    const out: CellValue[][] = [];
    for (let r = 0; r < this.numRows; r++) {
      const line: CellValue[] = [];
      for (let c = 0; c < this.numCols; c++) {
        line.push(this.sheet.getCell(this.row + r, this.col + c));
      }
      out.push(line);
    }
    return out;
  }

  setValues(values: CellValue[][]) {
    for (let r = 0; r < values.length; r++) {
      const rowVals = values[r] ?? [];
      for (let c = 0; c < rowVals.length; c++) {
        this.sheet.setCell(this.row + r, this.col + c, rowVals[c] ?? "");
      }
    }
    return this;
  }

  setValue(value: CellValue) {
    this.sheet.setCell(this.row, this.col, value);
    return this;
  }

  setFormula(formula: string) {
    this.sheet.setCell(this.row, this.col, formula);
    return this;
  }

  setNumberFormat(fmt: string) {
    for (let r = 0; r < this.numRows; r++) {
      for (let c = 0; c < this.numCols; c++) {
        this.sheet.formats.set(`${this.row + r}:${this.col + c}`, fmt);
      }
    }
    return this;
  }

  setDataValidation(rule: unknown) {
    for (let r = 0; r < this.numRows; r++) {
      for (let c = 0; c < this.numCols; c++) {
        this.sheet.validations.set(`${this.row + r}:${this.col + c}`, rule);
      }
    }
    return this;
  }

  insertCheckboxes() {
    for (let r = 0; r < this.numRows; r++) {
      for (let c = 0; c < this.numCols; c++) {
        const cur = this.sheet.getCell(this.row + r, this.col + c);
        if (cur === "" || cur === null || cur === undefined) {
          this.sheet.setCell(this.row + r, this.col + c, false);
        }
        this.sheet.checkboxes.add(`${this.row + r}:${this.col + c}`);
      }
    }
    return this;
  }

  setFontWeight() { return this; }
  setBackground() { return this; }
  setFontColor() { return this; }
}

class MockSheet {
  readonly name: string;
  readonly rows: CellValue[][] = [];
  readonly formats = new Map<string, string>();
  readonly validations = new Map<string, unknown>();
  readonly checkboxes = new Set<string>();
  frozenRows = 0;

  constructor(name: string) {
    this.name = name;
  }

  getCell(row: number, col: number): CellValue {
    const r = this.rows[row - 1];
    if (!r) return "";
    const v = r[col - 1];
    return v === undefined ? "" : v;
  }

  setCell(row: number, col: number, value: CellValue) {
    while (this.rows.length < row) this.rows.push([]);
    const r = this.rows[row - 1]!;
    while (r.length < col) r.push("");
    r[col - 1] = value;
  }

  getLastRow(): number {
    for (let i = this.rows.length - 1; i >= 0; i--) {
      const r = this.rows[i] ?? [];
      if (r.some(v => v !== "" && v !== null && v !== undefined)) {
        return i + 1;
      }
    }
    return 0;
  }

  getRange(row: number, col: number, numRows = 1, numCols = 1) {
    return new MockRange(this, row, col, numRows, numCols);
  }

  setFrozenRows(n: number) {
    this.frozenRows = n;
  }

  clearContents() {
    this.rows.length = 0;
  }
}

interface GasSandbox {
  setup: () => void;
  fillMissingGuestCodes: () => void;
  doGet: (e: { parameter: Record<string, string> }) => { getContent: () => string };
  doPost: (e: { postData: { contents: string } }) => { getContent: () => string };
  sheets: Map<string, MockSheet>;
  cache: Map<string, string>;
  lockCalls: number[];
}

function loadCodeGs(): GasSandbox {
  const source = fs.readFileSync(path.resolve("backend/Code.gs"), "utf8");
  const sheets = new Map<string, MockSheet>();
  const cache = new Map<string, string>();
  const lockCalls: number[] = [];

  const ss = {
    getSheetByName: (name: string) => sheets.get(name) ?? null,
    insertSheet: (name: string) => {
      const s = new MockSheet(name);
      sheets.set(name, s);
      return s;
    },
  };

  const context: Record<string, unknown> = {
    console,
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Set,
    RegExp,
    Error,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      newDataValidation: () => ({
        requireCheckbox: () => ({
          build: () => ({ type: "CHECKBOX" }),
        }),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: (ms: number) => {
          lockCalls.push(ms);
        },
        releaseLock: () => {},
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k: string) => cache.get(k) ?? null,
        put: (k: string, v: string) => {
          cache.set(k, v);
        },
        remove: (k: string) => {
          cache.delete(k);
        },
      }),
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (txt: string) => ({
        setMimeType: () => ({
          getContent: () => txt,
        }),
      }),
    },
  };

  vm.createContext(context);
  vm.runInContext(source, context);

  return {
    setup: context.setup as GasSandbox["setup"],
    fillMissingGuestCodes: context.fillMissingGuestCodes as GasSandbox["fillMissingGuestCodes"],
    doGet: context.doGet as GasSandbox["doGet"],
    doPost: context.doPost as GasSandbox["doPost"],
    sheets,
    cache,
    lockCalls,
  };
}

function postRsvp(gas: GasSandbox, body: Record<string, unknown>) {
  const res = gas.doPost({ postData: { contents: JSON.stringify(body) } });
  return JSON.parse(res.getContent()) as Record<string, unknown>;
}

function getStats(gas: GasSandbox) {
  const res = gas.doGet({ parameter: { action: "stats" } });
  return JSON.parse(res.getContent()) as Record<string, unknown>;
}

function getGuest(gas: GasSandbox, code: string) {
  const res = gas.doGet({ parameter: { action: "guest", code } });
  return JSON.parse(res.getContent()) as Record<string, unknown>;
}

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Ali Bhai",
    phone: "+919876543210",
    status: "yes",
    events: { e1: true, e2: false, e3: true },
    adults: 2,
    kids: 1,
    partyNames: "Ali, Zehra, Huzefa",
    city: "Indore",
    arrival: "",
    message: "Mubarak!",
    showOnWall: true,
    consent: true,
    website: "",
    elapsedMs: 5000,
    submissionId: crypto.randomUUID(),
    source: "wa",
    ...overrides,
  };
}

describe("backend/Code.gs", () => {
  let gas: GasSandbox;

  beforeEach(() => {
    gas = loadCodeGs();
    gas.setup();
  });

  it("sets up 26 RSVP columns, defaults Config (inviteOnly FALSE, counters/wall TRUE), and formats checkboxes without inflating getLastRow", () => {
    const rsvps = gas.sheets.get("RSVPs")!;
    expect(rsvps.getLastRow()).toBe(1);
    expect(rsvps.rows[0]?.length).toBe(26);
    expect(rsvps.rows[0]?.[25]).toBe("lastSubmissionId");
    expect(rsvps.validations.get("2:10")).toEqual({ type: "CHECKBOX" }); // e1
    expect(rsvps.validations.get("2:12")).toEqual({ type: "CHECKBOX" }); // e3
    expect(rsvps.validations.get("2:21")).toEqual({ type: "CHECKBOX" }); // wallApproved
    expect(rsvps.formats.get("2:7")).toBe("@"); // phone plain text

    const stats = getStats(gas);
    expect(stats.ok).toBe(true);
    expect(stats.config).toEqual({
      banner: "",
      rsvpOpen: true,
      publicCounters: true,
      wishesWallEnabled: true,
    });
  });

  it("uses 8s LockService wait and omits MailApp", () => {
    const source = fs.readFileSync(path.resolve("backend/Code.gs"), "utf8");
    expect(source).not.toContain("MailApp");
    expect(source).not.toContain("NOTIFY_EMAIL");

    postRsvp(gas, validPayload());
    expect(gas.lockCalls).toEqual([8000]);
  });

  it("enforces unified token lookup and hides expectedPhone/notes", () => {
    const guests = gas.sheets.get("Guests")!;
    guests.getRange(2, 1, 2, 7).setValues([
      ["", "Ali Bhai & family", 4, "e1,e3", "+919876543210", true, "VIP"],
      ["INACTIVE_1", "Inactive Family", 2, "e3", "", false, "Disabled"],
    ]);
    gas.fillMissingGuestCodes();

    const generatedCode = String(guests.getCell(2, 1));
    expect(/^[A-Za-z0-9_-]{8,64}$/.test(generatedCode)).toBe(true);

    const valid = getGuest(gas, generatedCode);
    expect(valid).toEqual({
      ok: true,
      guest: {
        displayName: "Ali Bhai & family",
        maxParty: 4,
        allowedEvents: ["e1", "e3"],
        currentStatus: null,
      },
    });
    expect(JSON.stringify(valid)).not.toContain("9876543210");
    expect(JSON.stringify(valid)).not.toContain("VIP");

    expect(getGuest(gas, "INACTIVE_1")).toEqual({ ok: true, guest: null });
    expect(getGuest(gas, "short")).toEqual({ ok: true, guest: null });
    expect(getGuest(gas, "UNKNOWN_TOKEN_99")).toEqual({ ok: true, guest: null });
  });

  it("handles valid RSVP, E.164 normalization with explicit countryCode, and rejects 10-digit numbers without country code", () => {
    // Rejects bare 10-digit number without + or countryCode
    const noCode = postRsvp(gas, validPayload({ phone: "9876543210" }));
    expect(noCode.ok).toBe(false);

    // Accepts India when countryCode is +91
    const indiaOk = postRsvp(gas, validPayload({ phone: "9876543210", countryCode: "+91" }));
    expect(indiaOk.ok).toBe(true);
    expect(indiaOk.mode).toBe("created");
    const rsvps = gas.sheets.get("RSVPs")!;
    expect(rsvps.getCell(2, 7)).toBe("+919876543210");

    // Accepts Singapore 8-digit mobile when countryCode is +65 (10 digits total E.164, NOT +91!)
    const sgOk = postRsvp(gas, validPayload({ phone: "91234567", countryCode: "+65" }));
    expect(sgOk.ok).toBe(true);
    expect(rsvps.getCell(3, 7)).toBe("+6591234567");
  });

  it("updates same row on repeat submit, deduplicates retries via submissionId, and exempts edits from 2.5s elapsedMs", () => {
    const sub1 = "sub-attempt-1";
    const first = postRsvp(gas, validPayload({ submissionId: sub1, adults: 2, kids: 0 }));
    expect(first).toMatchObject({ ok: true, mode: "created" });

    // Retry with identical submissionId does not bump version or double-write
    const retry = postRsvp(gas, validPayload({ submissionId: sub1, adults: 2, kids: 0 }));
    expect(retry).toMatchObject({ ok: true, rsvpId: first.rsvpId, mode: "created", deduplicated: true });
    const rsvps = gas.sheets.get("RSVPs")!;
    expect(rsvps.getLastRow()).toBe(2);
    expect(rsvps.getCell(2, 24)).toBe(1); // version remains 1

    // Genuine edit with new submissionId and elapsedMs < 2500 succeeds and bumps version
    const edit = postRsvp(
      gas,
      validPayload({ submissionId: "sub-attempt-2", adults: 3, kids: 1, elapsedMs: 100 }),
    );
    expect(edit).toMatchObject({ ok: true, rsvpId: first.rsvpId, mode: "updated" });
    expect(rsvps.getLastRow()).toBe(2);
    expect(rsvps.getCell(2, 13)).toBe(3);
    expect(rsvps.getCell(2, 14)).toBe(1);
    expect(rsvps.getCell(2, 15)).toBe(4);
    expect(rsvps.getCell(2, 24)).toBe(2);
  });

  it("enforces token maxParty, allowedEvents, expectedPhone, and same-token updates", () => {
    const guests = gas.sheets.get("Guests")!;
    guests.getRange(2, 1, 1, 7).setValues([
      ["TOKEN_ALI_01", "Ali Bhai", 3, "e1,e3", "+919876543210", true, ""],
    ]);

    const overCap = postRsvp(
      gas,
      validPayload({ inviteCode: "TOKEN_ALI_01", adults: 2, kids: 2 }),
    );
    expect(overCap.ok).toBe(false);

    const badEvent = postRsvp(
      gas,
      validPayload({ inviteCode: "TOKEN_ALI_01", events: { e1: true, e2: true, e3: false }, adults: 1, kids: 0 }),
    );
    expect(badEvent.ok).toBe(false);

    const wrongPhone = postRsvp(
      gas,
      validPayload({ inviteCode: "TOKEN_ALI_01", phone: "+919999999999", adults: 1, kids: 0 }),
    );
    expect(wrongPhone.ok).toBe(false);

    const created = postRsvp(
      gas,
      validPayload({ inviteCode: "TOKEN_ALI_01", adults: 2, kids: 1 }),
    );
    expect(created).toMatchObject({ ok: true, mode: "created" });

    const updated = postRsvp(
      gas,
      validPayload({ inviteCode: "TOKEN_ALI_01", adults: 1, kids: 1 }),
    );
    expect(updated).toMatchObject({ ok: true, rsvpId: created.rsvpId, mode: "updated" });
    expect(gas.sheets.get("RSVPs")!.getLastRow()).toBe(2);
  });

  it("enforces no-response rules, honeypot, first-submit elapsedMs, consent, and rsvpOpen=FALSE", () => {
    expect(
      postRsvp(gas, validPayload({ status: "no", events: { e1: true, e2: false, e3: false } })).ok,
    ).toBe(false);

    const validNo = postRsvp(
      gas,
      validPayload({ status: "no", events: { e1: false, e2: false, e3: false }, adults: 0, kids: 0 }),
    );
    expect(validNo.ok).toBe(true);

    expect(postRsvp(gas, validPayload({ phone: "+919111111111", website: "http://spam" })).ok).toBe(false);
    expect(postRsvp(gas, validPayload({ phone: "+919111111112", elapsedMs: 1200 })).ok).toBe(false);
    expect(postRsvp(gas, validPayload({ phone: "+919111111113", consent: false })).ok).toBe(false);

    // Close RSVPs in Config
    const cfgSheet = gas.sheets.get("Config")!;
    cfgSheet.setCell(2, 2, "FALSE");
    expect(postRsvp(gas, validPayload({ phone: "+919111111114" })).ok).toBe(false);
  });

  it("preserves hostNotes/wallApproved, resets wallApproved on wish edit, sanitizes formulas, and excludes PII from stats", () => {
    postRsvp(
      gas,
      validPayload({
        name: "Fatema Rampurawala",
        phone: "+919876543210",
        message: "Dua Mubarak!",
        partyNames: "=SUM(1,2)",
        showOnWall: true,
      }),
    );

    const rsvps = gas.sheets.get("RSVPs")!;
    expect(rsvps.getCell(2, 16)).toBe(" =SUM(1,2)"); // formula sanitized

    // Host adds note and approves wish using string "true" (normalization check)
    rsvps.setCell(2, 21, "true");
    rsvps.setCell(2, 25, "Table 1 host note");
    gas.cache.clear();

    // Add a "no" household and an unapproved wish
    postRsvp(
      gas,
      validPayload({
        name: "Secret Guest",
        phone: "+919888888888",
        status: "no",
        events: { e1: false, e2: false, e3: false },
        adults: 0,
        kids: 0,
        message: "Unapproved secret wish",
        showOnWall: true,
      }),
    );

    const stats = getStats(gas);
    const serialized = JSON.stringify(stats);
    expect(serialized).not.toContain("9876543210");
    expect(serialized).not.toContain("9888888888");
    expect(serialized).not.toContain("Table 1 host note");
    expect(serialized).not.toContain("Unapproved secret wish");
    expect(serialized).not.toContain("Rampurawala"); // first name only!
    expect(stats.counters).toEqual({
      householdsYes: 1,
      guestsYes: 3,
      events: { e1: 3, e2: 0, e3: 3 },
    });
    expect((stats.wall as Array<Record<string, unknown>>).length).toBe(1);
    expect((stats.wall as Array<Record<string, unknown>>)[0]).toMatchObject({
      name: "Fatema",
      city: "Indore",
      message: "Dua Mubarak!",
    });

    // Guest edits adults without changing message -> hostNotes & wallApproved preserved
    postRsvp(
      gas,
      validPayload({
        name: "Fatema Rampurawala",
        phone: "+919876543210",
        adults: 4,
        kids: 0,
        message: "Dua Mubarak!",
        showOnWall: true,
      }),
    );
    expect(rsvps.getCell(2, 25)).toBe("Table 1 host note");
    expect(rsvps.getCell(2, 21)).toBe(true);

    // Guest edits message -> wallApproved resets to false while hostNotes remains
    postRsvp(
      gas,
      validPayload({
        name: "Fatema Rampurawala",
        phone: "+919876543210",
        adults: 4,
        kids: 0,
        message: "Edited wish text",
        showOnWall: true,
      }),
    );
    expect(rsvps.getCell(2, 25)).toBe("Table 1 host note");
    expect(rsvps.getCell(2, 21)).toBe(false);
  });

  it("supports 1-tap Yes/No token RSVPs without phone/consent, defaults headcount=1 and e3, and tracks currentStatus + admin actions", () => {
    // Admin bulk add generates tokens and skips duplicate names
    const added = JSON.parse(
      gas.doPost({
        postData: {
          contents: JSON.stringify({
            action: "admin_bulk_add",
            names: ["Ali Bhai & family", "Mustafa Rampurawala", "ali bhai & family"],
          }),
        },
      }).getContent(),
    ) as { ok: boolean; added: Array<{ code: string; displayName: string }>; skippedDuplicates: string[] };

    expect(added.ok).toBe(true);
    expect(added.added).toHaveLength(2);
    expect(added.skippedDuplicates).toEqual(["ali bhai & family"]);
    const token = added.added[0]!.code;

    // 1-tap Yes with zero phone/name/events/headcount/consent inputs
    const yesRes = postRsvp(gas, {
      inviteCode: token,
      status: "yes",
      elapsedMs: 3000,
      submissionId: "tap-yes-1",
    });
    expect(yesRes.ok).toBe(true);
    expect(yesRes.mode).toBe("created");

    const rsvps = gas.sheets.get("RSVPs")!;
    expect(rsvps.getCell(2, 6)).toBe("Ali Bhai & family");
    expect(rsvps.getCell(2, 9)).toBe("yes");
    expect(rsvps.getCell(2, 12)).toBe(true); // e3 defaulted
    expect(rsvps.getCell(2, 13)).toBe(1); // adults defaulted to 1
    expect(rsvps.getCell(2, 15)).toBe(1); // totalGuests = 1

    const guestLookup = getGuest(gas, token);
    expect(guestLookup.guest).toMatchObject({
      displayName: "Ali Bhai & family",
      currentStatus: "yes",
    });

    // Switch Yes -> No in place
    const noRes = postRsvp(gas, {
      inviteCode: token,
      status: "no",
      elapsedMs: 3000,
      submissionId: "tap-no-2",
    });
    expect(noRes).toMatchObject({ ok: true, rsvpId: yesRes.rsvpId, mode: "updated" });
    expect((getGuest(gas, token).guest as { currentStatus: string }).currentStatus).toBe("no");

    // Admin mark sent + list summary
    const upd = JSON.parse(
      gas.doPost({
        postData: { contents: JSON.stringify({ action: "admin_update", code: token, sent: true }) },
      }).getContent(),
    ) as { ok: boolean; sent: boolean };
    expect(upd).toMatchObject({ ok: true, sent: true });

    const listed = JSON.parse(
      gas.doGet({ parameter: { action: "admin_list" } }).getContent(),
    ) as { ok: boolean; summary: { total: number; sent: number; no: number; pending: number } };
    expect(listed.ok).toBe(true);
    expect(listed.summary).toMatchObject({ total: 2, sent: 1, no: 1, pending: 1 });
  });
});
