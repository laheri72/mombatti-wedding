import { callGas, TOKEN_RE, type Env } from "../_lib/gas";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const raw = await request.text();
  if (!raw) {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (raw.length > 16000) {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 413, headers: { "Cache-Control": "no-store" } },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return Response.json(
      { ok: false, error: "Please check your response." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const record = payload as Record<string, unknown>;
  if (
    record.inviteCode !== undefined &&
    record.inviteCode !== null &&
    String(record.inviteCode).trim() !== ""
  ) {
    const code = String(record.inviteCode).trim();
    if (!TOKEN_RE.test(code)) {
      return Response.json(
        {
          ok: false,
          error: "This invitation link is invalid or inactive. Please contact the family.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  return callGas(env, {}, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify(payload),
  });
};
