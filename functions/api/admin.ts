import {
  buildSessionCookieHeader,
  createSessionToken,
  isAdminAuthorized,
  timingSafeEquals,
} from "../_lib/adminAuth";
import {
  handleAdminBulkAdd,
  handleAdminConfig,
  handleAdminDeleteArchived,
  handleAdminHistory,
  handleAdminList,
  handleAdminUpdate,
  requireDb,
  TOKEN_RE,
  type Env,
} from "../_lib/db";

const NO_STORE = { "Cache-Control": "no-store" } as const;

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const auth = await isAdminAuthorized(request, env);
  if (auth === "unconfigured") {
    return Response.json(
      { ok: false, error: "Admin key is not configured on the server." },
      { status: 503, headers: NO_STORE },
    );
  }
  if (auth !== "ok") {
    return Response.json(
      { ok: false, error: "Invalid admin passcode." },
      { status: 401, headers: NO_STORE },
    );
  }

  const db = requireDb(env);
  if (db instanceof Response) return db;

  try {
    return await handleAdminList(db);
  } catch {
    return Response.json(
      { ok: false, error: "Unable to load guest list." },
      { status: 502, headers: NO_STORE },
    );
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400, headers: NO_STORE },
    );
  }

  const rec = body as Record<string, unknown>;
  const action = String(rec.action ?? "");

  if (action === "admin_logout") {
    return Response.json(
      { ok: true },
      {
        status: 200,
        headers: {
          ...NO_STORE,
          "Set-Cookie": buildSessionCookieHeader(request, "", 0),
        },
      },
    );
  }

  if (action === "admin_login") {
    const expected = (env.ADMIN_KEY ?? "").trim();
    if (!expected) {
      return Response.json(
        { ok: false, error: "Admin key is not configured on the server." },
        { status: 503, headers: NO_STORE },
      );
    }

    const passcode = typeof rec.passcode === "string" ? rec.passcode.trim() : "";
    if (!passcode || !timingSafeEquals(passcode, expected)) {
      await sleep(200);
      return Response.json(
        { ok: false, error: "Invalid admin passcode." },
        { status: 401, headers: NO_STORE },
      );
    }

    const token = await createSessionToken(env);
    if (!token) {
      return Response.json(
        { ok: false, error: "Unable to establish admin session." },
        { status: 500, headers: NO_STORE },
      );
    }

    return Response.json(
      { ok: true },
      {
        status: 200,
        headers: {
          ...NO_STORE,
          "Set-Cookie": buildSessionCookieHeader(request, token),
        },
      },
    );
  }

  const auth = await isAdminAuthorized(request, env);
  if (auth === "unconfigured") {
    return Response.json(
      { ok: false, error: "Admin key is not configured on the server." },
      { status: 503, headers: NO_STORE },
    );
  }
  if (auth !== "ok") {
    return Response.json(
      { ok: false, error: "Invalid admin passcode." },
      { status: 401, headers: NO_STORE },
    );
  }

  const db = requireDb(env);
  if (db instanceof Response) return db;

  if (action === "admin_bulk_add") {
    if (!Array.isArray(rec.names) || rec.names.length === 0 || rec.names.length > 200) {
      return Response.json(
        { ok: false, error: "Provide between 1 and 200 guest names." },
        { status: 400, headers: NO_STORE },
      );
    }

    try {
      return await handleAdminBulkAdd(db, rec.names);
    } catch {
      return Response.json(
        { ok: false, error: "Unable to generate personal links." },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  if (action === "admin_config") {
    try {
      return await handleAdminConfig(db, {
        rsvpOpen: rec.rsvpOpen,
        banner: rec.banner,
        publicCounters: rec.publicCounters,
      });
    } catch {
      return Response.json(
        { ok: false, error: "Unable to save event settings." },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  const code = String(rec.code ?? "").trim();
  if (
    action === "admin_update" ||
    action === "admin_history" ||
    action === "admin_delete"
  ) {
    if (!TOKEN_RE.test(code)) {
      return Response.json(
        { ok: false, error: "Invalid guest token code." },
        { status: 400, headers: NO_STORE },
      );
    }
  } else {
    return Response.json(
      { ok: false, error: "Unsupported admin action." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (action === "admin_history") {
    try {
      return await handleAdminHistory(db, code);
    } catch {
      return Response.json(
        { ok: false, error: "Unable to load reply history." },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  if (action === "admin_delete") {
    try {
      return await handleAdminDeleteArchived(db, code);
    } catch {
      return Response.json(
        { ok: false, error: "Unable to delete guest entry." },
        { status: 502, headers: NO_STORE },
      );
    }
  }

  try {
    return await handleAdminUpdate(db, {
      code,
      displayName: rec.displayName,
      expectedGuests: rec.expectedGuests,
      notes: rec.notes,
      sent: rec.sent,
      active: rec.active,
      archived: rec.archived,
      status: rec.status,
    });
  } catch {
    return Response.json(
      { ok: false, error: "Unable to update guest status." },
      { status: 502, headers: NO_STORE },
    );
  }
};
