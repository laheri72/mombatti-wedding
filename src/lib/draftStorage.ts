import type { RsvpFormValues } from "./rsvpSchema";

const DRAFT_KEY = "mwf_rsvp_temp_draft_v1";
const DRAFT_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface StoredDraft {
  readonly values: RsvpFormValues;
  readonly inviteCode: string;
  readonly submissionId: string;
  readonly isEdit: boolean;
  readonly expiresAt: number;
}

export function generateSubmissionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sub-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function saveTempDraft(
  draft: Omit<StoredDraft, "expiresAt">,
  nowMs = Date.now(),
): boolean {
  if (typeof window === "undefined") return false;
  try {
    const payload: StoredDraft = {
      ...draft,
      expiresAt: nowMs + DRAFT_TTL_MS,
    };
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    return true;
  } catch {
    // Storage disabled or quota exceeded; form still works online.
    return false;
  }
}

export function loadTempDraft(nowMs = Date.now()): StoredDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (
      !parsed ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= nowMs ||
      !parsed.values ||
      typeof parsed.submissionId !== "string"
    ) {
      window.localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return parsed as StoredDraft;
  } catch {
    return null;
  }
}

export function clearTempDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}
