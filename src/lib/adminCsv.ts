import type { AdminGuestRecord } from "./api";

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

function csvCell(raw: string | number | boolean): string {
  let str = String(raw);
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/** Formats an ISO timestamp in explicit Asia/Kolkata IST for host console display. */
export function formatIstTimestamp(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

/** Downloads the current guest list as an Excel-safe UTF-8 CSV file. */
export function downloadGuestsCsv(
  guests: readonly AdminGuestRecord[],
  origin: string,
): void {
  const headers = [
    "Display Name",
    "Code",
    "Invite Link",
    "Sent",
    "Status",
    "Expected Guests",
    "Confirmed Guests",
    "Active",
    "Archived",
    "Reply Source",
    "Responded At (IST)",
    "Personal Envelope Note",
  ];

  const lines = [headers.map(csvCell).join(",")];
  for (const g of guests) {
    lines.push(
      [
        g.displayName,
        g.code,
        `${origin}/?g=${g.code}`,
        g.sent ? "Yes" : "No",
        g.status ?? "pending",
        g.expectedGuests,
        g.totalGuests,
        g.active ? "Yes" : "No",
        g.archived ? "Yes" : "No",
        g.replySource ?? "",
        formatIstTimestamp(g.respondedAt),
        g.notes,
      ]
        .map(csvCell)
        .join(","),
    );
  }

  const csv = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const todayIst = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
  a.href = url;
  a.download = `mombatti-wedding-guests-${todayIst}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
