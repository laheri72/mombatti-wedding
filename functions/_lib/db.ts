export type EventId = "e1" | "e2" | "e3";

export interface Env {
  DB?: D1Database;
  ADMIN_KEY?: string;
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

interface ConfigRow {
  key: string;
  value: string;
}

interface StatsCountRow {
  households_yes: number;
  guests_yes: number;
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

export async function handleStats(db: D1Database): Promise<Response> {
  const cfg = await readConfigMap(db);
  const rsvpOpen = cfg.get("rsvpOpen") !== "false";
  const publicCounters = cfg.get("publicCounters") !== "false";
  const banner = cfg.get("banner") ?? "";

  let counters: {
    householdsYes: number;
    guestsYes: number;
    events: Record<EventId, number>;
  } | null = null;

  if (publicCounters) {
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
      config: {
        banner,
        rsvpOpen,
        publicCounters,
        wishesWallEnabled: false,
      },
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
      "SELECT code, display_name, expected_guests, max_party, allowed_events, status " +
        "FROM guests WHERE code = ? AND archived = 0 AND active = 1",
    )
    .bind(trimmed)
    .first<
      Pick<
        GuestRow,
        "code" | "display_name" | "expected_guests" | "max_party" | "allowed_events" | "status"
      >
    >();

  if (!row) {
    return Response.json({ ok: true, guest: null }, { status: 200, headers: NO_STORE_HEADERS });
  }

  const currentStatus =
    row.status === "yes" || row.status === "no" || row.status === "maybe" ? row.status : null;

  return Response.json(
    {
      ok: true,
      guest: {
        displayName: row.display_name,
        maxParty: Math.max(1, Number(row.max_party || row.expected_guests || 1)),
        allowedEvents: parseAllowedEvents(row.allowed_events),
        currentStatus,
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
  const { results } = await db
    .prepare(
      "SELECT code, display_name, expected_guests, max_party, active, host_notes, sent, status, total_guests, responded_at, updated_at " +
        "FROM guests WHERE archived = 0 ORDER BY created_at DESC, display_name ASC",
    )
    .all<
      Pick<
        GuestRow,
        | "code"
        | "display_name"
        | "expected_guests"
        | "max_party"
        | "active"
        | "host_notes"
        | "sent"
        | "status"
        | "total_guests"
        | "responded_at"
        | "updated_at"
      >
    >();

  let sent = 0;
  let yes = 0;
  let no = 0;
  let pending = 0;

  const guests = results.map((row) => {
    const isSent = Boolean(row.sent);
    const isActive = Boolean(row.active);
    const status =
      row.status === "yes" || row.status === "no" || row.status === "maybe" ? row.status : null;

    if (isSent) sent += 1;
    if (status === "yes") yes += 1;
    else if (status === "no") no += 1;
    else if (isActive) pending += 1;

    return {
      code: row.code,
      displayName: row.display_name,
      maxParty: Math.max(1, Number(row.expected_guests || row.max_party || 1)),
      active: isActive,
      notes: row.host_notes,
      sent: isSent,
      status,
      totalGuests: Number(row.total_guests || 0),
      updatedAt: row.responded_at || row.updated_at,
    };
  });

  return Response.json(
    {
      ok: true,
      guests,
      summary: {
        total: guests.length,
        sent,
        yes,
        no,
        pending,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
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
    const cleaned = String(raw ?? "").trim().replace(/\s+/g, " ");
    if (cleaned.length < 2 || cleaned.length > 120) continue;

    const normalized = normalizeGuestName(cleaned);
    if (existingNames.has(normalized)) {
      skippedDuplicates.push(cleaned);
      continue;
    }

    let code = generateGuestCode(12);
    while (usedCodes.has(code)) {
      code = generateGuestCode(12);
    }

    existingNames.add(normalized);
    usedCodes.add(code);
    added.push({ code, displayName: cleaned });

    statements.push(
      db
        .prepare(
          "INSERT INTO guests " +
            "(code, display_name, normalized_name, expected_guests, max_party, allowed_events, " +
            "active, archived, sent, status, total_guests, host_notes, created_at, updated_at) " +
            "VALUES (?, ?, ?, 1, 1, '[\"e1\",\"e2\",\"e3\"]', 1, 0, 0, 'pending', 0, '', ?, ?)",
        )
        .bind(code, cleaned, normalized, nowIso, nowIso),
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

export async function handleAdminUpdate(
  db: D1Database,
  payload: { code: string; sent?: unknown; active?: unknown },
): Promise<Response> {
  const code = payload.code.trim();
  const row = await db
    .prepare("SELECT code, sent, sent_at, active FROM guests WHERE code = ? AND archived = 0")
    .bind(code)
    .first<Pick<GuestRow, "code" | "sent" | "sent_at" | "active">>();

  if (!row) {
    return Response.json(
      { ok: false, error: "Guest invitation link not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const nextSent = typeof payload.sent === "boolean" ? payload.sent : Boolean(row.sent);
  const nextActive = typeof payload.active === "boolean" ? payload.active : Boolean(row.active);
  const nowIso = formatNowIstIso();
  const nextSentAt = nextSent ? (row.sent_at ?? nowIso) : null;

  await db
    .prepare(
      "UPDATE guests SET sent = ?, sent_at = ?, active = ?, updated_at = ? WHERE code = ?",
    )
    .bind(nextSent ? 1 : 0, nextSentAt, nextActive ? 1 : 0, nowIso, row.code)
    .run();

  return Response.json(
    { ok: true, code: row.code, sent: nextSent, active: nextActive },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
