/** Fixed visit numbers. The app reads these from the server, never from its own copy. */
export const VISIT = {
  timeZone: "Asia/Kolkata",
  slotHours: 1,
  noticeHours: 3,
  firstSlotHour: 9,
  lastSlotEndHour: 18,
  daysShown: 4,
  minKm: 1,
  maxKm: 10,
  defaultKm: 4,
  leaveEarlyMinutes: 90,
  arriveMetres: 150,
  positionEveryMs: 10_000,
  positionOldMs: 60_000,
  codeMinutes: 15,
  maxWrongTries: 5,
} as const;

export const OPEN_VISIT_STATUSES = ["Open", "Accepted", "On the way", "Arrived", "On hold"] as const;
