import { handleSubmitRsvp, requireDb, type Env } from "../_lib/db";

const NO_STORE = { "Cache-Control": "no-store" };

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const raw = await request.text();
  if (!raw) {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 400, headers: NO_STORE },
    );
  }
  if (raw.length > 16000) {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 413, headers: NO_STORE },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 400, headers: NO_STORE },
    );
  }

  const db = requireDb(env);
  if (db instanceof Response) return db;

  try {
    return await handleSubmitRsvp(db, payload as Record<string, unknown>);
  } catch {
    return Response.json(
      { ok: false, error: "RSVP service is temporarily unavailable." },
      { status: 502, headers: NO_STORE },
    );
  }
};
