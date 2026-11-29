export type EventId = "e1" | "e2" | "e3";

export interface Env {
  DB?: D1Database;
  ADMIN_KEY?: string;
  ADMIN_SESSION_SECRET?: string;
}

export const TOKEN_RE = /^[A-Za-z0-9_-]{8,64}$/;

const TOKEN_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz";
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const VALID_EVENT_IDS: readonly EventId[] = ["e1", "e2", "e3"];

interface GuestRow {
  code: string;
  display_name: string;
  normalized_name: string;
  expected_guests: number;
  max_party: number;
  allowed_events: string;
  active: number;
  archived: number;
  sent: number;
  sent_at: string | null;
  status: string;
  total_guests: number;
  responded_at: string | null;
  reply_source: string | null;
  host_notes: string;
  last_submission_id: string | null;
  created_at: string;
  updated_at: string;
}

interface HistoryRow {
  id: string;
  guest_code: string;
  old_status: string | null;
  new_status: string;
  total_guests: number;
  actor: string;
  note: string;
  created_at: string;
}

interface ConfigRow {
  key: string;
  value: string;
}

interface StatsCountRow {
  households_yes: number;
  guests_yes: number;
}

export interface AdminGuestRecord {
  code: string;
  displayName: string;
  expectedGuests: number;
  maxParty: number;
  active: boolean;
  archived: boolean;
  notes: string;
  sent: boolean;
  sentAt: string | null;
  status: "yes" | "maybe" | "no" | null;
  totalGuests: number;
  respondedAt: string | null;
  replySource: "guest" | "admin" | null;
  createdAt: string;
  updatedAt: string;
}

/** Formats a Date as ISO-8601 with explicit +05:30 IST offset per AGENTS.md rule 10. */
export function formatNowIstIso(now = new Date()): string {
  const shifted = new Date(now.getTime() + 330 * 60_000);
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const pad3 = (n: number) => String(n).padStart(3, "0");
  return (
    `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}` +
    `T${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}:${pad2(shifted.getUTCSeconds())}` +
    `.${pad3(shifted.getUTCMilliseconds())}+05:30`
  );
}

export function normalizeGuestName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function generateGuestCode(length = 12): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    const idx = (bytes[i] ?? 0) % TOKEN_ALPHABET.length;
    out += TOKEN_ALPHABET[idx] ?? "a";
  }
  return out;
}

function parseAllowedEvents(raw: string): EventId[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const filtered = parsed.filter((item): item is EventId =>
        VALID_EVENT_IDS.includes(item as EventId),
      );
      if (filtered.length > 0) return filtered;
    }
  } catch {
    // Fall through to default event list
  }
  return ["e1", "e2", "e3"];
}

function mapGuestRow(row: GuestRow): AdminGuestRecord {
  const expectedGuests = Math.max(1, Number(row.expected_guests || row.max_party || 1));
  const status =
    row.status === "yes" || row.status === "no" || row.status === "maybe" ? row.status : null;
  const replySource =
    row.reply_source === "guest" || row.reply_source === "admin" ? row.reply_source : null;

  return {
    code: row.code,
    displayName: row.display_name,
    expectedGuests,
    maxParty: expectedGuests,
    active: Boolean(row.active),
    archived: Boolean(row.archived),
    notes: row.host_notes ?? "",
    sent: Boolean(row.sent),
    sentAt: row.sent_at ?? null,
    status,
    totalGuests: Number(row.total_guests || 0),
    respondedAt: row.responded_at ?? null,
    replySource,
    createdAt: row.created_at,
    updatedAt: row.responded_at || row.updated_at,
  };
}

export function requireDb(env: Env): D1Database | Response {
  if (!env.DB) {
    return Response.json(
      { ok: false, error: "RSVP database is not configured." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
  return env.DB;
}

async function readConfigMap(db: D1Database): Promise<Map<string, string>> {
  const { results } = await db.prepare("SELECT key, value FROM config").all<ConfigRow>();
  const map = new Map<string, string>();
  for (const row of results) {
    map.set(row.key, row.value);
  }
  return map;
}

function buildConfigObject(cfg: Map<string, string>) {
  return {
    banner: cfg.get("banner") ?? "",
    rsvpOpen: cfg.get("rsvpOpen") !== "false",
    publicCounters: cfg.get("publicCounters") !== "false",
    wishesWallEnabled: false,
  };
}

export async function handleStats(db: D1Database): Promise<Response> {
  const cfgMap = await readConfigMap(db);
  const config = buildConfigObject(cfgMap);

  let counters: {
    householdsYes: number;
    guestsYes: number;
    events: Record<EventId, number>;
  } | null = null;

  if (config.publicCounters) {
    const row = await db
      .prepare(
        "SELECT COUNT(*) AS households_yes, COALESCE(SUM(total_guests), 0) AS guests_yes " +
          "FROM guests WHERE archived = 0 AND active = 1 AND status = 'yes'",
      )
      .first<StatsCountRow>();
    const householdsYes = Number(row?.households_yes ?? 0);
    const guestsYes = Number(row?.guests_yes ?? 0);
    counters = {
      householdsYes,
      guestsYes,
      events: { e1: 0, e2: 0, e3: householdsYes },
    };
  }

  return Response.json(
    {
      ok: true,
      serverNow: formatNowIstIso(),
      config,
      counters,
      wall: [],
    },
    {
      status: 200,
      headers: { "Cache-Control": "public, s-maxage=20" },
    },
  );
}

export async function handleGetGuest(db: D1Database, code: string): Promise<Response> {
  const trimmed = code.trim();
  if (!TOKEN_RE.test(trimmed)) {
    return Response.json({ ok: true, guest: null }, { status: 200, headers: NO_STORE_HEADERS });
  }

  const row = await db
    .prepare(
      "SELECT code, display_name, expected_guests, max_party, allowed_events, status, host_notes " +
        "FROM guests WHERE code = ? AND archived = 0 AND active = 1",
    )
    .bind(trimmed)
    .first<
      Pick<
        GuestRow,
        | "code"
        | "display_name"
        | "expected_guests"
        | "max_party"
        | "allowed_events"
        | "status"
        | "host_notes"
      >
    >();

  if (!row) {
    return Response.json({ ok: true, guest: null }, { status: 200, headers: NO_STORE_HEADERS });
  }

  const currentStatus =
    row.status === "yes" || row.status === "no" || row.status === "maybe" ? row.status : null;
  const note = (row.host_notes ?? "").trim();

  return Response.json(
    {
      ok: true,
      guest: {
        displayName: row.display_name,
        maxParty: Math.max(1, Number(row.max_party || row.expected_guests || 1)),
        allowedEvents: parseAllowedEvents(row.allowed_events),
        currentStatus,
        note,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function handleSubmitRsvp(
  db: D1Database,
  record: Record<string, unknown>,
): Promise<Response> {
  if (typeof record.website === "string" && record.website.trim() !== "") {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const code = typeof record.inviteCode === "string" ? record.inviteCode.trim() : "";
  if (!TOKEN_RE.test(code)) {
    return Response.json(
      {
        ok: false,
        error: "This invitation link is invalid or inactive. Please contact the family.",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const status = record.status === "yes" || record.status === "no" ? record.status : null;
  if (!status) {
    return Response.json(
      { ok: false, error: "Please choose Yes or No." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const cfg = await readConfigMap(db);
  if (cfg.get("rsvpOpen") === "false") {
    return Response.json(
      {
        ok: false,
        error: "RSVPs are currently closed. Please contact the family on WhatsApp.",
      },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const guest = await db
    .prepare(
      "SELECT code, active, archived, expected_guests, status, responded_at, last_submission_id " +
        "FROM guests WHERE code = ?",
    )
    .bind(code)
    .first<
      Pick<
        GuestRow,
        | "code"
        | "active"
        | "archived"
        | "expected_guests"
        | "status"
        | "responded_at"
        | "last_submission_id"
      >
    >();

  if (!guest || guest.archived === 1 || guest.active !== 1) {
    return Response.json(
      {
        ok: false,
        error: "This invitation link is invalid or inactive. Please contact the family.",
      },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const submissionId =
    typeof record.submissionId === "string" ? record.submissionId.trim().slice(0, 128) : "";
  const mode: "created" | "updated" = guest.responded_at ? "updated" : "created";

  if (submissionId && guest.last_submission_id === submissionId && guest.status === status) {
    return Response.json(
      { ok: true, rsvpId: guest.code, mode, deduplicated: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  const totalGuests = status === "yes" ? Math.max(1, Number(guest.expected_guests) || 1) : 0;
  const nowIso = formatNowIstIso();
  const historyId =
    typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `hist-${generateGuestCode(12)}`;

  await db.batch([
    db
      .prepare(
        "UPDATE guests " +
          "SET status = ?, total_guests = ?, responded_at = ?, reply_source = 'guest', " +
          "last_submission_id = ?, updated_at = ? " +
          "WHERE code = ?",
      )
      .bind(status, totalGuests, nowIso, submissionId || null, nowIso, guest.code),
    db
      .prepare(
        "INSERT INTO rsvp_history " +
          "(id, guest_code, old_status, new_status, total_guests, actor, submission_id, note, created_at) " +
          "VALUES (?, ?, ?, ?, ?, 'guest', ?, '', ?)",
      )
      .bind(
        historyId,
        guest.code,
        guest.status,
        status,
        totalGuests,
        submissionId || null,
        nowIso,
      ),
  ]);

  return Response.json(
    { ok: true, rsvpId: guest.code, mode },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function handleAdminList(db: D1Database): Promise<Response> {
  const [{ results }, cfgMap] = await Promise.all([
    db
      .prepare(
        "SELECT code, display_name, normalized_name, expected_guests, max_party, allowed_events, " +
          "active, archived, sent, sent_at, status, total_guests, responded_at, reply_source, " +
          "host_notes, last_submission_id, created_at, updated_at " +
          "FROM guests ORDER BY created_at DESC, display_name ASC",
      )
      .all<GuestRow>(),
    readConfigMap(db),
  ]);

  let total = 0;
  let sent = 0;
  let yes = 0;
  let no = 0;
  let pending = 0;
  let archived = 0;
  let expectedHeadcount = 0;
  let confirmedHeadcount = 0;

  const guests = results.map((row) => {
    const mapped = mapGuestRow(row);
    if (mapped.archived) {
      archived += 1;
      return mapped;
    }

    total += 1;
    expectedHeadcount += mapped.expectedGuests;
    if (mapped.sent) sent += 1;
    if (mapped.status === "yes") {
      yes += 1;
      if (mapped.active) {
        confirmedHeadcount += mapped.totalGuests;
      }
    } else if (mapped.status === "no") {
      no += 1;
    } else if (mapped.active) {
      pending += 1;
    }

    return mapped;
  });

  const cfg = buildConfigObject(cfgMap);

  return Response.json(
    {
      ok: true,
      guests,
      summary: {
        total,
        sent,
        yes,
        no,
        pending,
        archived,
        expectedHeadcount,
        confirmedHeadcount,
      },
      config: {
        rsvpOpen: cfg.rsvpOpen,
        banner: cfg.banner,
        publicCounters: cfg.publicCounters,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

function parseBulkGuestLine(raw: unknown): {
  displayName: string;
  expectedGuests: number;
  notes: string;
} | null {
  const parts = String(raw ?? "")
    .split("|")
    .map((p) => p.trim().replace(/\s+/g, " "));
  const name = parts[0] ?? "";
  if (name.length < 2 || name.length > 120) return null;

  let expectedGuests = 1;
  let noteParts: string[] = [];

  if (parts.length >= 2 && parts[1] !== undefined) {
    const second = parts[1];
    if (/^\d+$/.test(second)) {
      const n = Number(second);
      if (Number.isInteger(n) && n >= 1 && n <= 50) {
        expectedGuests = n;
      }
      noteParts = parts.slice(2).filter(Boolean);
    } else {
      noteParts = parts.slice(1).filter(Boolean);
    }
  }

  return {
    displayName: name,
    expectedGuests,
    notes: noteParts.join(" | ").slice(0, 500),
  };
}

export async function handleAdminBulkAdd(
  db: D1Database,
  rawNames: unknown[],
): Promise<Response> {
  const { results: existingRows } = await db
    .prepare("SELECT code, normalized_name, archived FROM guests")
    .all<Pick<GuestRow, "code" | "normalized_name" | "archived">>();

  const existingNames = new Set(
    existingRows.filter((r) => r.archived === 0).map((r) => r.normalized_name),
  );
  const usedCodes = new Set(existingRows.map((r) => r.code));

  const added: { code: string; displayName: string }[] = [];
  const skippedDuplicates: string[] = [];
  const statements: D1PreparedStatement[] = [];
  const nowIso = formatNowIstIso();

  for (const raw of rawNames) {
    const entry = parseBulkGuestLine(raw);
    if (!entry) continue;

    const normalized = normalizeGuestName(entry.displayName);
    if (existingNames.has(normalized)) {
      skippedDuplicates.push(entry.displayName);
      continue;
    }

    let code = generateGuestCode(12);
    while (usedCodes.has(code)) {
      code = generateGuestCode(12);
    }

    existingNames.add(normalized);
    usedCodes.add(code);
    added.push({ code, displayName: entry.displayName });

    statements.push(
      db
        .prepare(
          "INSERT INTO guests " +
            "(code, display_name, normalized_name, expected_guests, max_party, allowed_events, " +
            "active, archived, sent, status, total_guests, host_notes, created_at, updated_at) " +
            "VALUES (?, ?, ?, ?, ?, '[\"e1\",\"e2\",\"e3\"]', 1, 0, 0, 'pending', 0, ?, ?, ?)",
        )
        .bind(
          code,
          entry.displayName,
          normalized,
          entry.expectedGuests,
          entry.expectedGuests,
          entry.notes,
          nowIso,
          nowIso,
        ),
    );
  }

  if (statements.length > 0) {
    await db.batch(statements);
  }

  return Response.json(
    { ok: true, added, skippedDuplicates },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export interface AdminUpdateInput {
  code: string;
  displayName?: unknown;
  expectedGuests?: unknown;
  notes?: unknown;
  sent?: unknown;
  active?: unknown;
  archived?: unknown;
  status?: unknown;
}

export async function handleAdminUpdate(db: D1Database, payload: AdminUpdateInput): Promise<Response> {
  const code = payload.code.trim();
  const row = await db
    .prepare(
      "SELECT code, display_name, normalized_name, expected_guests, max_party, allowed_events, " +
        "active, archived, sent, sent_at, status, total_guests, responded_at, reply_source, " +
        "host_notes, last_submission_id, created_at, updated_at " +
        "FROM guests WHERE code = ?",
    )
    .bind(code)
    .first<GuestRow>();

  if (!row) {
    return Response.json(
      { ok: false, error: "Guest invitation link not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const nowIso = formatNowIstIso();

  let nextDisplayName = row.display_name;
  let nextNormalized = row.normalized_name;
  if (typeof payload.displayName === "string") {
    const cleaned = payload.displayName.trim().replace(/\s+/g, " ");
    if (cleaned.length < 2 || cleaned.length > 120) {
      return Response.json(
        { ok: false, error: "Guest name must be between 2 and 120 characters." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    const normalized = normalizeGuestName(cleaned);
    if (normalized !== row.normalized_name) {
      const dup = await db
        .prepare(
          "SELECT code FROM guests WHERE normalized_name = ? AND code != ? AND archived = 0",
        )
        .bind(normalized, row.code)
        .first<{ code: string }>();
      if (dup) {
        return Response.json(
          { ok: false, error: "Another active guest already has this name." },
          { status: 409, headers: NO_STORE_HEADERS },
        );
      }
    }
    nextDisplayName = cleaned;
    nextNormalized = normalized;
  }

  let nextExpectedGuests = Math.max(1, Number(row.expected_guests || 1));
  if (payload.expectedGuests !== undefined) {
    const parsed = Number(payload.expectedGuests);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
      return Response.json(
        { ok: false, error: "Expected guests must be a whole number from 1 to 50." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    nextExpectedGuests = parsed;
  }

  const nextNotes =
    typeof payload.notes === "string" ? payload.notes.trim().slice(0, 500) : row.host_notes;

  const nextSent = typeof payload.sent === "boolean" ? payload.sent : Boolean(row.sent);
  const nextSentAt = nextSent ? (row.sent_at ?? nowIso) : null;

  let nextArchived = Boolean(row.archived);
  let nextActive = typeof payload.active === "boolean" ? payload.active : Boolean(row.active);
  if (typeof payload.archived === "boolean") {
    nextArchived = payload.archived;
    if (typeof payload.active !== "boolean") {
      nextActive = !payload.archived;
    }
  }

  let nextStatus = row.status;
  let nextRespondedAt = row.responded_at;
  let nextReplySource = row.reply_source;
  let nextTotalGuests =
    nextStatus === "yes" ? nextExpectedGuests : Number(row.total_guests || 0);
  let shouldLogHistory = false;
  let historyNote = "";

  if (payload.status !== undefined) {
    if (payload.status !== "yes" && payload.status !== "no" && payload.status !== "pending") {
      return Response.json(
        { ok: false, error: "Status must be yes, no, or pending." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    nextStatus = payload.status;
    nextReplySource = nextStatus === "pending" ? null : "admin";
    nextRespondedAt = nextStatus === "pending" ? null : nowIso;
    nextTotalGuests = nextStatus === "yes" ? nextExpectedGuests : 0;
    if (nextStatus !== row.status) {
      shouldLogHistory = true;
      historyNote = "Updated by host";
    }
  } else if (
    nextStatus === "yes" &&
    nextExpectedGuests !== Math.max(1, Number(row.expected_guests || 1))
  ) {
    shouldLogHistory = true;
    historyNote = `Expected seats updated to ${nextExpectedGuests} by host`;
  }

  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        "UPDATE guests SET display_name = ?, normalized_name = ?, expected_guests = ?, max_party = ?, " +
          "host_notes = ?, sent = ?, sent_at = ?, active = ?, archived = ?, status = ?, " +
          "total_guests = ?, responded_at = ?, reply_source = ?, updated_at = ? WHERE code = ?",
      )
      .bind(
        nextDisplayName,
        nextNormalized,
        nextExpectedGuests,
        nextExpectedGuests,
        nextNotes,
        nextSent ? 1 : 0,
        nextSentAt,
        nextActive ? 1 : 0,
        nextArchived ? 1 : 0,
        nextStatus,
        nextTotalGuests,
        nextRespondedAt,
        nextReplySource,
        nowIso,
        row.code,
      ),
  ];

  if (shouldLogHistory) {
    const historyId =
      typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `hist-${generateGuestCode(12)}`;
    stmts.push(
      db
        .prepare(
          "INSERT INTO rsvp_history " +
            "(id, guest_code, old_status, new_status, total_guests, actor, submission_id, note, created_at) " +
            "VALUES (?, ?, ?, ?, ?, 'admin', NULL, ?, ?)",
        )
        .bind(
          historyId,
          row.code,
          row.status,
          nextStatus,
          nextTotalGuests,
          historyNote,
          nowIso,
        ),
    );
  }

  await db.batch(stmts);

  const updatedRow: GuestRow = {
    ...row,
    display_name: nextDisplayName,
    normalized_name: nextNormalized,
    expected_guests: nextExpectedGuests,
    max_party: nextExpectedGuests,
    host_notes: nextNotes,
    sent: nextSent ? 1 : 0,
    sent_at: nextSentAt,
    active: nextActive ? 1 : 0,
    archived: nextArchived ? 1 : 0,
    status: nextStatus,
    total_guests: nextTotalGuests,
    responded_at: nextRespondedAt,
    reply_source: nextReplySource,
    updated_at: nowIso,
  };

  return Response.json(
    {
      ok: true,
      code: row.code,
      sent: nextSent,
      active: nextActive,
      guest: mapGuestRow(updatedRow),
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function handleAdminHistory(db: D1Database, code: string): Promise<Response> {
  const trimmed = code.trim();
  const { results } = await db
    .prepare(
      "SELECT id, guest_code, old_status, new_status, total_guests, actor, note, created_at " +
        "FROM rsvp_history WHERE guest_code = ? ORDER BY created_at DESC LIMIT 50",
    )
    .bind(trimmed)
    .all<HistoryRow>();

  const history = results.map((r) => ({
    id: r.id,
    oldStatus: r.old_status,
    newStatus: r.new_status,
    totalGuests: Number(r.total_guests || 0),
    actor: r.actor === "admin" ? "admin" : "guest",
    note: r.note,
    createdAt: r.created_at,
  }));

  return Response.json(
    { ok: true, code: trimmed, history },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function handleAdminConfig(
  db: D1Database,
  payload: { rsvpOpen?: unknown; banner?: unknown; publicCounters?: unknown },
): Promise<Response> {
  const nowIso = formatNowIstIso();
  const updates: [string, string][] = [];

  if (typeof payload.rsvpOpen === "boolean") {
    updates.push(["rsvpOpen", payload.rsvpOpen ? "true" : "false"]);
  }
  if (typeof payload.banner === "string") {
    updates.push(["banner", payload.banner.trim().slice(0, 240)]);
  }
  if (typeof payload.publicCounters === "boolean") {
    updates.push(["publicCounters", payload.publicCounters ? "true" : "false"]);
  }

  if (updates.length > 0) {
    const stmts = updates.map(([key, value]) =>
      db
        .prepare(
          "INSERT INTO config (key, value, updated_at) VALUES (?, ?, ?) " +
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
        )
        .bind(key, value, nowIso),
    );
    await db.batch(stmts);
  }

  const cfgMap = await readConfigMap(db);
  const cfg = buildConfigObject(cfgMap);

  return Response.json(
    {
      ok: true,
      config: {
        rsvpOpen: cfg.rsvpOpen,
        banner: cfg.banner,
        publicCounters: cfg.publicCounters,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function handleAdminDelete(db: D1Database, code: string): Promise<Response> {
  const trimmed = code.trim();
  const row = await db
    .prepare("SELECT code FROM guests WHERE code = ?")
    .bind(trimmed)
    .first<Pick<GuestRow, "code">>();

  if (!row) {
    return Response.json(
      { ok: false, error: "Guest invitation link not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  await db.batch([
    db.prepare("DELETE FROM rsvp_history WHERE guest_code = ?").bind(row.code),
    db.prepare("DELETE FROM guests WHERE code = ?").bind(row.code),
  ]);

  return Response.json(
    { ok: true, deletedCode: row.code },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
