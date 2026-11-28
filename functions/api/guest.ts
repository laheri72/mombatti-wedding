import { callGas, TOKEN_RE, type Env } from "../_lib/gas";

export const onRequestGet: PagesFunction<Env> = ({ request, env }) => {
  const code = (new URL(request.url).searchParams.get("code") ?? "").trim();
  if (!TOKEN_RE.test(code)) {
    return Response.json(
      { ok: true, guest: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  return callGas(env, { action: "guest", code });
};
