export interface Env {
  GAS_WEBAPP_URL?: string;
  ADMIN_KEY?: string;
  GAS_ADMIN_SECRET?: string;
}

export const TOKEN_RE = /^[A-Za-z0-9_-]{8,64}$/;

export async function callGas(
  env: Env,
  params: Record<string, string>,
  init?: RequestInit,
  cacheControl = "no-store",
): Promise<Response> {
  if (!env.GAS_WEBAPP_URL) {
    return Response.json(
      { ok: false, error: "RSVP service is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let url: URL;
  try {
    url = new URL(env.GAS_WEBAPP_URL);
  } catch {
    return Response.json(
      { ok: false, error: "RSVP service is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  let upstream: Response;
  try {
    upstream = await fetch(url.toString(), {
      ...init,
      redirect: "follow",
    });
  } catch {
    return Response.json(
      { ok: false, error: "RSVP service is temporarily unavailable." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  const raw = await upstream.text();
  if (!upstream.ok) {
    return Response.json(
      { ok: false, error: "RSVP service is temporarily unavailable." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return Response.json(
      { ok: false, error: "RSVP service returned an invalid response." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return Response.json(
      { ok: false, error: "RSVP service returned an invalid response." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  return new Response(JSON.stringify(parsed), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheControl,
    },
  });
}
