import {
  handleAdminBulkAdd,
  handleAdminList,
  handleAdminUpdate,
  requireDb,
  TOKEN_RE,
  type Env,
} from "../_lib/db";

const NO_STORE = { "Cache-Control": "no-store" };

function timingSafeEquals(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

function authorize(request: Request, env: Env): Response | null {
  const expected = (env.ADMIN_KEY ?? "").trim();
  if (!expected) {
    return Response.json(
      { ok: false, error: "Admin key is not configured on the server." },
      { status: 503, headers: NO_STORE },
    );
  }

  const provided = (request.headers.get("X-Admin-Key") ?? "").trim();
  if (!provided || !timingSafeEquals(provided, expected)) {
    return Response.json(
      { ok: false, error: "Invalid admin passcode." },
      { status: 401, headers: NO_STORE },
    );
  }

  return null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const denied = authorize(request, env);
  if (denied) return denied;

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
  const denied = authorize(request, env);
  if (denied) return denied;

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
  if (action !== "admin_bulk_add" && action !== "admin_update") {
    return Response.json(
      { ok: false, error: "Unsupported admin action." },
      { status: 400, headers: NO_STORE },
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

  const code = String(rec.code ?? "").trim();
  if (!TOKEN_RE.test(code)) {
    return Response.json(
      { ok: false, error: "Invalid guest token code." },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    return await handleAdminUpdate(db, {
      code,
      sent: rec.sent,
      active: rec.active,
    });
  } catch {
    return Response.json(
      { ok: false, error: "Unable to update guest status." },
      { status: 502, headers: NO_STORE },
    );
  }
};
