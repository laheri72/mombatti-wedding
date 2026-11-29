export const SESSION_COOKIE_NAME = "mwf_admin_session";
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

export interface AuthEnv {
  ADMIN_KEY?: string;
  ADMIN_SESSION_SECRET?: string;
}

export function timingSafeEquals(a: string, b: string): boolean {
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

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

async function importSigningKey(env: AuthEnv): Promise<CryptoKey | null> {
  const rawSecret = (env.ADMIN_SESSION_SECRET || env.ADMIN_KEY || "").trim();
  if (!rawSecret) return null;
  const enc = new TextEncoder();
  const material = enc.encode(`mwf-admin-session-v1:${rawSecret}`);
  return crypto.subtle.importKey(
    "raw",
    material,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(env: AuthEnv, nowMs = Date.now()): Promise<string | null> {
  const key = await importSigningKey(env);
  if (!key) return null;

  const payload = JSON.stringify({ v: 1, exp: nowMs + SESSION_TTL_SECONDS * 1000 });
  const encodedPayload = toBase64Url(new TextEncoder().encode(payload));
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPayload),
  );
  const encodedSig = toBase64Url(new Uint8Array(sigBuf));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySessionToken(
  token: string,
  env: AuthEnv,
  nowMs = Date.now(),
): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return false;

  const key = await importSigningKey(env);
  if (!key) return false;

  const sigBytes = fromBase64Url(encodedSig);
  if (!sigBytes) return false;

  const validSig = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    new TextEncoder().encode(encodedPayload),
  );
  if (!validSig) return false;

  const payloadBytes = fromBase64Url(encodedPayload);
  if (!payloadBytes) return false;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      v?: unknown;
      exp?: unknown;
    };
    return parsed.v === 1 && typeof parsed.exp === "number" && parsed.exp > nowMs;
  } catch {
    return false;
  }
}

export function readCookie(request: Request, name: string): string {
  const header = request.headers.get("Cookie");
  if (!header) return "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return "";
}

export function buildSessionCookieHeader(request: Request, token: string, maxAgeSeconds = SESSION_TTL_SECONDS): string {
  const isHttps = (() => {
    try {
      return new URL(request.url).protocol === "https:";
    } catch {
      return true;
    }
  })();

  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/api/admin",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

export async function isAdminAuthorized(request: Request, env: AuthEnv): Promise<"ok" | "unconfigured" | "denied"> {
  const expected = (env.ADMIN_KEY ?? "").trim();
  if (!expected) return "unconfigured";

  const headerKey = (request.headers.get("X-Admin-Key") ?? "").trim();
  if (headerKey && timingSafeEquals(headerKey, expected)) {
    return "ok";
  }

  const cookieToken = readCookie(request, SESSION_COOKIE_NAME);
  if (cookieToken && (await verifySessionToken(cookieToken, env))) {
    return "ok";
  }

  return "denied";
}
