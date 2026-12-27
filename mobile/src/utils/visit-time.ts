import type { Language } from "@/types";

const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const DAYS: Record<"en" | "hi", string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  hi: ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"],
};
const MONTHS: Record<"en" | "hi", string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
};

/** Visit times are always Indian time, whatever the phone is set to. Read the result with the getUTC methods. */
const india = (iso: string) => new Date(new Date(iso).getTime() + INDIA_OFFSET_MS);

/** The length of a visit the family sees before it is saved. The server decides and saves the real end time. */
export const SLOT_HOURS = 1;

/** YYYY-MM-DD in India, for grouping slots by day. */
export const visitDayKey = (iso: string) => india(iso).toISOString().slice(0, 10);

/** Dates are written in English or Hindi. */
const written = (language: Language) => (language === "en" ? "en" : "hi");

/** "Sat, 26 Dec" or "शनि, 26 दिसंबर". */
export function visitDayLabel(iso: string, language: Language) {
  const at = india(iso);
  return `${DAYS[written(language)][at.getUTCDay()]}, ${at.getUTCDate()} ${MONTHS[written(language)][at.getUTCMonth()]}`;
}

/** "8:30 AM" or "सुबह 8:30", in India. */
export function visitClock(iso: string, language: Language) {
  const at = india(iso);
  const hour = at.getUTCHours();
  const time = `${hour % 12 || 12}:${String(at.getUTCMinutes()).padStart(2, "0")}`;
  if (language === "en") return `${time} ${hour < 12 ? "AM" : "PM"}`;
  return `${partOfDay(hour)} ${time}`;
}

const partOfDay = (hour: number) => (hour < 12 ? "सुबह" : hour < 16 ? "दोपहर" : "शाम");

/** How long a visit lasts, from the times the server saved. */
export function visitHours(visit: { slotStart: string | null; slotEnd: string | null }) {
  if (!visit.slotStart || !visit.slotEnd) return SLOT_HOURS;
  return Math.round((new Date(visit.slotEnd).getTime() - new Date(visit.slotStart).getTime()) / 3_600_000);
}

/** "9 AM to 10 AM" or "सुबह 9 से 10 बजे". Slots start on the hour. */
export function visitSlotLabel(iso: string, slotHours: number, language: Language) {
  const from = india(iso).getUTCHours();
  const to = from + slotHours;
  const twelve = (hour: number) => hour % 12 || 12;
  if (language === "en") {
    const half = (hour: number) => (hour % 24 < 12 ? "AM" : "PM");
    return `${twelve(from)} ${half(from)} to ${twelve(to)} ${half(to)}`;
  }
  return `${partOfDay(from)} ${twelve(from)} से ${twelve(to)} बजे`;
}
