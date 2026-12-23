/** 10-digit Indian mobile number, however it was typed (+91 94667 96823, 0946..., 91946...). Null if it is not one. */
export function normalizePhone(value: unknown): string | null {
  const text = String(value ?? "").trim();
  let digits = text.replace(/\D/g, "").replace(/^00/, "");
  if (text.startsWith("+") || digits.length === 12) {
    if (!/^91\d{10}$/.test(digits)) return null;
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
