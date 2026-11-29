import { handleGetGuest, requireDb, TOKEN_RE, type Env } from "../_lib/db";

const NO_STORE = { "Cache-Control": "no-store" };

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const code = (new URL(request.url).searchParams.get("code") ?? "").trim();
  if (!TOKEN_RE.test(code)) {
    return Response.json({ ok: true, guest: null }, { status: 200, headers: NO_STORE });
  }

  const db = requireDb(env);
  if (db instanceof Response) return db;

  try {
    return await handleGetGuest(db, code);
  } catch {
    return Response.json(
      { ok: false, error: "Unable to verify invitation link right now." },
      { status: 502, headers: NO_STORE },
    );
  }
};
