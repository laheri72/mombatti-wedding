import { handleStats, requireDb, type Env } from "../_lib/db";

const NO_STORE = { "Cache-Control": "no-store" };

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const db = requireDb(env);
  if (db instanceof Response) return db;

  try {
    return await handleStats(db);
  } catch {
    return Response.json(
      { ok: false, error: "Unable to load updates right now." },
      { status: 502, headers: NO_STORE },
    );
  }
};
