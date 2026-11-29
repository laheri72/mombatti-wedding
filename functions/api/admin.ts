import { callGas, TOKEN_RE, type Env } from "../_lib/gas";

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

export const onRequestGet: PagesFunction<Env> = ({ request, env }) => {
  const denied = authorize(request, env);
  if (denied) return denied;

  const params: Record<string, string> = { action: "admin_list" };
  if (env.GAS_ADMIN_SECRET) params.secret = env.GAS_ADMIN_SECRET;
  return callGas(env, params, undefined, "no-store");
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

  if (action === "admin_bulk_add") {
    if (!Array.isArray(rec.names) || rec.names.length === 0 || rec.names.length > 200) {
      return Response.json(
        { ok: false, error: "Provide between 1 and 200 guest names." },
        { status: 400, headers: NO_STORE },
      );
    }
  } else if (!TOKEN_RE.test(String(rec.code ?? "").trim())) {
    return Response.json(
      { ok: false, error: "Invalid guest token code." },
      { status: 400, headers: NO_STORE },
    );
  }

  const forwarded = env.GAS_ADMIN_SECRET
    ? { ...rec, secret: env.GAS_ADMIN_SECRET }
    : rec;

  return callGas(env, {}, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify(forwarded),
  });
};
