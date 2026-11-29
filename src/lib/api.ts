import type { EventId } from "../data/wedding";

export const TOKEN_RE = /^[A-Za-z0-9_-]{8,64}$/;

export interface StatsConfig {
  readonly banner: string;
  readonly rsvpOpen: boolean;
  readonly publicCounters: boolean;
  readonly wishesWallEnabled: boolean;
}

export interface StatsCounters {
  readonly householdsYes: number;
  readonly guestsYes: number;
  readonly events: Record<EventId, number>;
}

export interface WishEntry {
  readonly name: string;
  readonly city: string;
  readonly message: string;
  readonly at: string;
}

export interface StatsResponse {
  readonly ok: true;
  readonly serverNow: string;
  readonly config: StatsConfig;
  readonly counters: StatsCounters | null;
  readonly wall: readonly WishEntry[];
}

export interface GuestInfo {
  readonly displayName: string;
  readonly maxParty: number;
  readonly allowedEvents: readonly EventId[];
  readonly currentStatus?: "yes" | "maybe" | "no" | null;
}

export interface RsvpPayload {
  readonly inviteCode: string;
  readonly status: "yes" | "no";
  readonly name?: string;
  readonly phone?: string;
  readonly countryCode?: string;
  readonly events?: Record<EventId, boolean>;
  readonly adults?: number;
  readonly kids?: number;
  readonly consent?: boolean;
  readonly website: string;
  readonly elapsedMs: number;
  readonly submissionId: string;
  readonly source: string;
}

export interface RsvpSuccessResponse {
  readonly ok: true;
  readonly rsvpId: string;
  readonly mode: "created" | "updated";
  readonly deduplicated?: boolean;
}

export interface AdminGuestRecord {
  readonly code: string;
  readonly displayName: string;
  readonly maxParty: number;
  readonly active: boolean;
  readonly notes: string;
  readonly sent: boolean;
  readonly status: "yes" | "maybe" | "no" | null;
  readonly totalGuests: number;
  readonly updatedAt: string;
}

export interface AdminSummary {
  readonly total: number;
  readonly sent: number;
  readonly yes: number;
  readonly no: number;
  readonly pending: number;
}

export interface AdminListResponse {
  readonly ok: true;
  readonly guests: readonly AdminGuestRecord[];
  readonly summary: AdminSummary;
}

export interface AdminBulkAddResponse {
  readonly ok: true;
  readonly added: readonly { readonly code: string; readonly displayName: string }[];
  readonly skippedDuplicates: readonly string[];
}

export interface ApiErrorResponse {
  readonly ok: false;
  readonly error: string;
}

export class ApiRequestError extends Error {
  readonly retryable: boolean;
  readonly status: number;

  constructor(message: string, retryable: boolean, status = 0) {
    super(message);
    this.name = "ApiRequestError";
    this.retryable = retryable;
    this.status = status;
  }
}

export function generateSubmissionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<{ status: number; data: unknown }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
    });
    let data: unknown;
    try {
      data = await res.json();
    } catch {
      throw new ApiRequestError(
        "We couldn't confirm your reply. Please try again.",
        res.status >= 500 || res.status === 0,
        res.status,
      );
    }
    return { status: res.status, data };
  } catch (err) {
    if (err instanceof ApiRequestError) throw err;
    throw new ApiRequestError(
      "Network connection timed out or failed. Please try again.",
      true,
      0,
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchStats(): Promise<StatsResponse> {
  const { status, data } = await fetchJsonWithTimeout(
    "/api/stats",
    { method: "GET", headers: { Accept: "application/json" } },
    12_000,
  );

  if (status >= 500 || !data || typeof data !== "object") {
    throw new ApiRequestError("Unable to load updates right now.", true, status);
  }

  const record = data as Partial<StatsResponse> & Partial<ApiErrorResponse>;
  if (record.ok !== true || !record.config) {
    throw new ApiRequestError(
      record.error || "Unable to load updates right now.",
      status >= 500,
      status,
    );
  }

  return record as StatsResponse;
}

export async function fetchGuest(code: string): Promise<GuestInfo | null> {
  const trimmed = code.trim();
  if (!TOKEN_RE.test(trimmed)) {
    return null;
  }

  const { status, data } = await fetchJsonWithTimeout(
    `/api/guest?code=${encodeURIComponent(trimmed)}`,
    { method: "GET", headers: { Accept: "application/json" } },
    12_000,
  );

  if (status >= 500 || !data || typeof data !== "object") {
    throw new ApiRequestError("Unable to verify invitation link right now.", true, status);
  }

  const record = data as { ok?: boolean; guest?: GuestInfo | null; error?: string };
  if (record.ok !== true) {
    throw new ApiRequestError(
      record.error || "Unable to verify invitation link.",
      status >= 500,
      status,
    );
  }

  return record.guest ?? null;
}

export async function submitRsvp(payload: RsvpPayload): Promise<RsvpSuccessResponse> {
  const sendOnce = async (): Promise<RsvpSuccessResponse> => {
    const { status, data } = await fetchJsonWithTimeout(
      "/api/rsvp",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      20_000,
    );

    if (status >= 500) {
      const msg =
        data && typeof data === "object" && "error" in data
          ? String((data as ApiErrorResponse).error)
          : "RSVP service is temporarily unavailable.";
      throw new ApiRequestError(msg, true, status);
    }

    if (!data || typeof data !== "object") {
      throw new ApiRequestError("Unexpected server response.", true, status);
    }

    const record = data as Partial<RsvpSuccessResponse> & Partial<ApiErrorResponse>;
    if (record.ok !== true) {
      throw new ApiRequestError(
        record.error || "Please try again.",
        false,
        status,
      );
    }

    return record as RsvpSuccessResponse;
  };

  try {
    return await sendOnce();
  } catch (err) {
    if (err instanceof ApiRequestError && err.retryable) {
      await new Promise((resolve) => window.setTimeout(resolve, 750));
      return await sendOnce();
    }
    throw err;
  }
}

export async function fetchAdminGuests(adminKey: string): Promise<AdminListResponse> {
  const { status, data } = await fetchJsonWithTimeout(
    "/api/admin",
    {
      method: "GET",
      headers: { Accept: "application/json", "X-Admin-Key": adminKey },
    },
    15_000,
  );

  if (!data || typeof data !== "object") {
    throw new ApiRequestError("Unable to load guest list.", status >= 500, status);
  }
  const record = data as Partial<AdminListResponse> & Partial<ApiErrorResponse>;
  if (status >= 400 || record.ok !== true) {
    throw new ApiRequestError(
      record.error || "Unable to authorize admin access.",
      status >= 500,
      status,
    );
  }
  return record as AdminListResponse;
}

export async function adminBulkAddGuests(
  adminKey: string,
  names: string[],
): Promise<AdminBulkAddResponse> {
  const { status, data } = await fetchJsonWithTimeout(
    "/api/admin",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": adminKey,
      },
      body: JSON.stringify({ action: "admin_bulk_add", names }),
    },
    20_000,
  );

  if (!data || typeof data !== "object") {
    throw new ApiRequestError("Unable to create invite links.", status >= 500, status);
  }
  const record = data as Partial<AdminBulkAddResponse> & Partial<ApiErrorResponse>;
  if (status >= 400 || record.ok !== true) {
    throw new ApiRequestError(
      record.error || "Unable to add guests.",
      status >= 500,
      status,
    );
  }
  return record as AdminBulkAddResponse;
}

export async function adminUpdateGuest(
  adminKey: string,
  payload: { code: string; sent?: boolean; active?: boolean },
): Promise<{ ok: true; code: string; sent: boolean; active: boolean }> {
  const { status, data } = await fetchJsonWithTimeout(
    "/api/admin",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": adminKey,
      },
      body: JSON.stringify({ action: "admin_update", ...payload }),
    },
    15_000,
  );

  if (!data || typeof data !== "object") {
    throw new ApiRequestError("Unable to update guest status.", status >= 500, status);
  }
  const record = data as { ok?: boolean; error?: string; code?: string; sent?: boolean; active?: boolean };
  if (status >= 400 || record.ok !== true) {
    throw new ApiRequestError(record.error || "Unable to update guest.", status >= 500, status);
  }
  return record as { ok: true; code: string; sent: boolean; active: boolean };
}
