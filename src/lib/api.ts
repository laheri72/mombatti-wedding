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
  readonly note?: string;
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
  readonly expectedGuests: number;
  readonly maxParty: number;
  readonly active: boolean;
  readonly archived: boolean;
  readonly notes: string;
  readonly sent: boolean;
  readonly sentAt: string | null;
  readonly status: "yes" | "maybe" | "no" | null;
  readonly totalGuests: number;
  readonly respondedAt: string | null;
  readonly replySource: "guest" | "admin" | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminSummary {
  readonly total: number;
  readonly sent: number;
  readonly yes: number;
  readonly no: number;
  readonly pending: number;
  readonly archived?: number;
  readonly expectedHeadcount?: number;
  readonly confirmedHeadcount?: number;
}

export interface AdminConfig {
  readonly rsvpOpen: boolean;
  readonly banner: string;
  readonly publicCounters: boolean;
}

export interface AdminListResponse {
  readonly ok: true;
  readonly guests: readonly AdminGuestRecord[];
  readonly summary: AdminSummary;
  readonly config?: AdminConfig;
}

export interface AdminHistoryEntry {
  readonly id: string;
  readonly oldStatus: string | null;
  readonly newStatus: string;
  readonly totalGuests: number;
  readonly actor: "guest" | "admin";
  readonly note: string;
  readonly createdAt: string;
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

async function adminPost<T extends { ok: true }>(
  body: Record<string, unknown>,
  fallbackError: string,
  timeoutMs = 15_000,
): Promise<T> {
  const { status, data } = await fetchJsonWithTimeout(
    "/api/admin",
    {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    timeoutMs,
  );

  if (!data || typeof data !== "object") {
    throw new ApiRequestError(fallbackError, status >= 500, status);
  }
  const record = data as Partial<T> & Partial<ApiErrorResponse>;
  if (status >= 400 || record.ok !== true) {
    throw new ApiRequestError(record.error || fallbackError, status >= 500, status);
  }
  return record as unknown as T;
}

export async function adminLogin(passcode: string): Promise<{ ok: true }> {
  return adminPost<{ ok: true }>(
    { action: "admin_login", passcode },
    "Unable to verify admin passcode.",
  );
}

export async function adminLogout(): Promise<{ ok: true }> {
  return adminPost<{ ok: true }>(
    { action: "admin_logout" },
    "Unable to sign out.",
  );
}

export async function fetchAdminGuests(): Promise<AdminListResponse> {
  const { status, data } = await fetchJsonWithTimeout(
    "/api/admin",
    {
      method: "GET",
      credentials: "same-origin",
      headers: { Accept: "application/json" },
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

export async function adminBulkAddGuests(names: string[]): Promise<AdminBulkAddResponse> {
  return adminPost<AdminBulkAddResponse>(
    { action: "admin_bulk_add", names },
    "Unable to add guests.",
    20_000,
  );
}

export async function adminUpdateGuest(payload: {
  code: string;
  displayName?: string;
  expectedGuests?: number;
  notes?: string;
  sent?: boolean;
  active?: boolean;
  archived?: boolean;
  status?: "yes" | "no" | "pending";
}): Promise<{ ok: true; code: string; sent: boolean; active: boolean; guest?: AdminGuestRecord }> {
  return adminPost<{
    ok: true;
    code: string;
    sent: boolean;
    active: boolean;
    guest?: AdminGuestRecord;
  }>({ action: "admin_update", ...payload }, "Unable to update guest.");
}

export async function fetchAdminHistory(
  code: string,
): Promise<{ ok: true; code: string; history: readonly AdminHistoryEntry[] }> {
  return adminPost<{ ok: true; code: string; history: readonly AdminHistoryEntry[] }>(
    { action: "admin_history", code },
    "Unable to load reply history.",
  );
}

export async function adminSaveConfig(payload: {
  rsvpOpen?: boolean;
  banner?: string;
  publicCounters?: boolean;
}): Promise<{ ok: true; config: AdminConfig }> {
  return adminPost<{ ok: true; config: AdminConfig }>(
    { action: "admin_config", ...payload },
    "Unable to save event settings.",
  );
}

export async function adminDeleteGuest(
  code: string,
): Promise<{ ok: true; deletedCode: string }> {
  return adminPost<{ ok: true; deletedCode: string }>(
    { action: "admin_delete", code },
    "Unable to delete guest.",
  );
}
