/** Sign-in rules shared by every auth screen. The server enforces the same rules. */

export const COUNTRY_CODE = "+91";
export const PHONE_LENGTH = 10;
/** Indian mobile numbers are 10 digits and start with 6-9. */
export const PHONE_PATTERN = /^[6-9]\d{9}$/;

export const PIN_MIN_LENGTH = 4;
export const PIN_MAX_LENGTH = 6;
export const STAFF_PIN_LENGTH = 6;
export const CODE_LENGTH = 6;

/** Used when the server does not say how long to wait before resending. */
export const DEFAULT_RESEND_SECONDS = 30;

/** The role this app signs in as. */
export const APP_ROLE = "client";

/** These roles verify the number first, then send that proof with the registration form. */
export function holdsRegisterCode(role: string) {
  return role === "trainee" || role === "advocate" || role === "volunteer";
}
