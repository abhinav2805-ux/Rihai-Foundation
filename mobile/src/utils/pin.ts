import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from "@/constants/auth";

export type PinProblem = "format" | "weak" | null;

/** Mirrors the server's PIN policy so the user hears about it before a request (or an SMS code) is spent. */
export function pinProblem(pin: string, length?: number): PinProblem {
  const min = length ?? PIN_MIN_LENGTH;
  const max = length ?? PIN_MAX_LENGTH;
  if (pin.length < min || pin.length > max || !/^\d+$/.test(pin)) return "format";
  const digits = [...pin].map(Number);
  const steps = digits.slice(1).map((digit, index) => digit - digits[index]);
  const guessable = [0, 1, -1].some((step) => steps.every((s) => s === step));
  return guessable ? "weak" : null;
}
