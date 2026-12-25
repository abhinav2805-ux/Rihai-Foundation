/** Pure team-panel rules. The services call these before they change a row. */

export type MemberRole = "advocate" | "volunteer" | "trainee";
export type PaymentStatus = "pending" | "verified" | "failed" | "refunded";

const DOCUMENT_KINDS: Record<MemberRole, readonly string[]> = {
  advocate: ["bar_council_id"],
  volunteer: ["aadhaar", "driving_licence", "photo_id"],
  trainee: ["college_id"],
};

export function documentKindsFor(role: string): readonly string[] {
  return role === "advocate" || role === "volunteer" || role === "trainee" ? DOCUMENT_KINDS[role] : [];
}

export function needsAgreement(role: string) {
  return role === "volunteer";
}

/** The old Sheet keeps times as "25/12/2026 14:05:09", in India. Anything else is not a time we can trust. */
export function sheetTime(text: string | undefined) {
  const found = text?.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!found) return null;
  const [, day, month, year, hour = "0", minute = "0", second = "0"] = found;
  const two = (value: string) => value.padStart(2, "0");
  const date = `${year}-${two(month!)}-${two(day!)}`;
  const at = new Date(`${date}T${two(hour)}:${two(minute)}:${two(second)}+05:30`);
  if (Number.isNaN(at.getTime())) return null;
  // 31/02 must not quietly become 3 March.
  return new Date(at.getTime() + 5.5 * 3_600_000).toISOString().startsWith(date) ? at : null;
}

/** A date with no time from the old Sheet, "25/12/2026" or "2026-12-25", as YYYY-MM-DD. */
export function sheetDay(text: string | undefined) {
  const value = text?.trim() ?? "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return Number.isNaN(Date.parse(value)) ? null : value;
  const at = sheetTime(value);
  return at ? new Date(at.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10) : null;
}

const UPDATE_TYPES = ["hearing", "order", "bail", "docs", "general", "closed"];

/** An update from the old app as this app keeps it. A hearing without a date is kept as a plain note. */
export function oldUpdate(type: string | undefined, hearingDate: string | null) {
  const known = type?.trim().toLowerCase() ?? "";
  if (!UPDATE_TYPES.includes(known) || (known === "hearing" && !hearingDate)) return { type: "general", hearingDate };
  return { type: known, hearingDate };
}

/** An ID may be marked correct only after an image has loaded or a PDF has been opened. */
export function idFileSeen(fileType: string | null | undefined, imageLoaded: boolean, pdfOpened: boolean) {
  if (!fileType) return false;
  if (fileType.startsWith("image/")) return imageLoaded;
  if (fileType === "application/pdf") return pdfOpened;
  return false;
}

/** True when the summary still contains an Indian mobile number, with or without spaces or a country code. */
export function summaryHasPhone(text: string) {
  const plain = text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/(?<!\d)\d{1,2}([-./])\d{1,2}\1(?:\d{4}|\d{2})(?!\d)/g, "#"); // dates are not numbers to call
  return /(?<!\d)(?:(?:\+|00)?91[\s().-]*|0)?[6-9](?:[\s.-]{0,2}\d){9}(?!\d)/.test(plain);
}

const PAYMENT_STEPS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  pending: ["verified", "failed"],
  verified: ["refunded"],
  failed: [],
  refunded: [],
};

export function paymentStepAllowed(from: string, to: string) {
  return (PAYMENT_STEPS[from as PaymentStatus] ?? []).includes(to as PaymentStatus);
}

export const FAMILY_STATUS: Record<string, string> = {
  New: "Your matter has been received. आपका मामला मिल गया है।",
  "Under review": "Your matter is under review. आपका मामला समीक्षा में है।",
  "Advocate assigned": "Your matter has been shared for discussion. आपका मामला चर्चा के लिए साझा किया गया है।",
  "In progress": "Work on your matter is in progress. आपके मामले पर काम चल रहा है।",
  "Hearing scheduled": "A hearing date has been set. सुनवाई की तारीख तय हो गई है।",
  "Bail granted": "Bail has been granted. ज़मानत मिल गई है।",
  Closed: "Your matter has been closed. आपका मामला बंद कर दिया गया है।",
  Declined: "Your matter was not taken up. आपका मामला नहीं लिया गया।",
};

export function familyStatusMessage(caseId: string, status: string) {
  return `${caseId}: ${FAMILY_STATUS[status] ?? "Your matter has been updated. आपका मामला अपडेट हो गया है।"}`;
}
