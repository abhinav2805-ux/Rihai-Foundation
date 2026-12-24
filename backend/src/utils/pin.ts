import { AppError } from "./errors";
import type { Role } from "../services/user.service";

export const PIN_MIN = 4;
export const PIN_MAX = 6;
// The team login opens everyone's details, so it needs the longer PIN.
export const STAFF_PIN_LENGTH = 6;

/** Same digit throughout, or a straight run up or down (1234, 4321). */
function isGuessable(pin: string) {
  const digits = [...pin].map(Number);
  const steps = digits.slice(1).map((d, i) => d - digits[i]!);
  return steps.every((s) => s === 0) || steps.every((s) => s === 1) || steps.every((s) => s === -1);
}

/** The one PIN policy for every route that sets a PIN. Call it before an SMS code is used up. */
export function assertPinAllowed(pin: string, role: Role) {
  if (role === "staff" && !new RegExp(`^\\d{${STAFF_PIN_LENGTH}}$`).test(pin)) {
    throw new AppError(422, "pin_format", `Team accounts need a ${STAFF_PIN_LENGTH}-digit PIN`);
  }
  if (!new RegExp(`^\\d{${PIN_MIN},${PIN_MAX}}$`).test(pin)) {
    throw new AppError(422, "pin_format", `PIN must be ${PIN_MIN} to ${PIN_MAX} digits`);
  }
  if (isGuessable(pin)) {
    throw new AppError(422, "pin_weak", "This PIN is too easy to guess. Avoid repeated digits and sequences like 1234.");
  }
}
