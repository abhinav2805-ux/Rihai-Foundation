import { VISIT } from "../config/visit";

export type VisitStatus = "Open" | "Accepted" | "On the way" | "Arrived" | "Done" | "On hold" | "Cancelled";
export type VisitActor = "family" | "volunteer" | "staff";
export type CodeState = "valid" | "expired" | "locked";

const STATUS_CHANGES: Record<VisitActor, Partial<Record<VisitStatus, readonly VisitStatus[]>>> = {
  family: {
    Open: ["Cancelled"],
    Accepted: ["Cancelled"],
    "On hold": ["Cancelled"],
  },
  volunteer: {
    Accepted: ["On the way", "Open"],
    "On the way": ["Arrived", "Open"],
    Arrived: ["Done"],
  },
  staff: {
    Open: ["Accepted", "On hold", "Cancelled"],
    Accepted: ["Open", "On hold", "Cancelled"],
    "On the way": ["Open", "On hold", "Cancelled"],
    Arrived: ["On hold", "Cancelled"],
    "On hold": ["Open", "Accepted", "Cancelled"],
  },
};

type IndiaClock = { ymd: string; hour: number; minute: number; second: number };

function indiaClock(at: Date): IndiaClock {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: VISIT.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    ymd: `${value("year")}-${value("month")}-${value("day")}`,
    hour: Number(value("hour")),
    minute: Number(value("minute")),
    second: Number(value("second")),
  };
}

function addIndiaDays(ymd: string, days: number) {
  const [year, month, day] = ymd.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

/** A slot is one hour, on the hour, from 9 am, ending by 6 pm, at least 3 hours ahead, in the next 4 India days. */
export function slotAllowed(slotStart: Date, now: Date) {
  if (Number.isNaN(slotStart.getTime()) || Number.isNaN(now.getTime())) return false;
  const slot = indiaClock(slotStart);
  const today = indiaClock(now);
  if (slot.minute !== 0 || slot.second !== 0) return false;
  if (slot.hour < VISIT.firstSlotHour || slot.hour + VISIT.slotHours > VISIT.lastSlotEndHour) return false;
  if (slotStart.getTime() < now.getTime() + VISIT.noticeHours * 60 * 60 * 1000) return false;
  const lastDay = addIndiaDays(today.ymd, VISIT.daysShown - 1);
  return slot.ymd >= today.ymd && slot.ymd <= lastDay;
}

export function visitStatusChangeAllowed(from: VisitStatus, to: VisitStatus, actor: VisitActor) {
  return STATUS_CHANGES[actor][from]?.includes(to) ?? false;
}

/** Nobody was chosen before the visit time came, so the family may ask for a new time. */
export function visitExpired(status: VisitStatus, slotStart: Date | null, now: Date) {
  return status === "Open" && !!slotStart && slotStart.getTime() <= now.getTime();
}

/** A Seva Sathi may set out from 90 minutes before the visit. Being late is not refused. */
export function leaveFrom(slotStart: Date) {
  return new Date(slotStart.getTime() - VISIT.leaveEarlyMinutes * 60 * 1000);
}

/** The team may choose, or change, the Seva Sathi until they are at the door. A visit on hold is resumed first. */
export function canChooseSathi(status: VisitStatus) {
  return status === "Open" || status === "Accepted" || status === "On the way";
}

/** Straight-line distance in kilometres. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function roundHalfKm(km: number) {
  return Math.round(km * 2) / 2;
}

/** The only distance a Seva Sathi or the team sees. Half a kilometre is the least, so it never points at a door. */
export function shownKm(km: number) {
  return Math.max(0.5, roundHalfKm(km));
}

/** A square that holds every point within `km`, to narrow the search before measuring. */
export function boxAround(lat: number, lng: number, km: number) {
  const latStep = km / 110;
  const lngStep = latStep / Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  return { south: lat - latStep, north: lat + latStep, west: lng - lngStep, east: lng + lngStep };
}

export function visitCodeState(expiresAt: Date | null, wrongTries: number, now: Date): CodeState {
  if (wrongTries >= VISIT.maxWrongTries) return "locked";
  if (!expiresAt || expiresAt.getTime() <= now.getTime()) return "expired";
  return "valid";
}

/** Rough box around India, used only to refuse a pin that is clearly elsewhere. */
export function inIndia(lat: number, lng: number) {
  return lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98;
}

export function pinCodeOk(pin: string) {
  return /^[0-9]{6}$/.test(pin);
}

export function listOpenSlots(now: Date) {
  const slots: string[] = [];
  const start = indiaClock(now).ymd;
  for (let day = 0; day < VISIT.daysShown; day++) {
    const ymd = addIndiaDays(start, day);
    for (let hour = VISIT.firstSlotHour; hour + VISIT.slotHours <= VISIT.lastSlotEndHour; hour++) {
      const slot = new Date(`${ymd}T${String(hour).padStart(2, "0")}:00:00+05:30`);
      if (slotAllowed(slot, now)) slots.push(slot.toISOString());
    }
  }
  return slots;
}
