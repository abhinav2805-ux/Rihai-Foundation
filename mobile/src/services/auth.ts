import { APP_ROLE, DEFAULT_RESEND_SECONDS } from "@/constants/auth";
import { apiRequest } from "@/services/api";
import type { AccountState, Session } from "@/types";

type OtpPurpose = "login" | "reset_pin";
type SignedIn = AccountState & { token: string };

/** Keeps only what the app stores; the server also sends `user`. */
function toSession({ token, phone, profile, hasPin }: SignedIn): Session {
  return { token, phone, profile, hasPin };
}

/** Returns how many seconds to wait before another code may be asked for. */
export async function sendOtp(phone: string, purpose: OtpPurpose): Promise<number> {
  const result = await apiRequest<{ resendAfterSeconds?: number }>("/auth/otp/send", {
    method: "POST",
    body: { phone, purpose },
  });
  return result.resendAfterSeconds ?? DEFAULT_RESEND_SECONDS;
}

/** Signs in by SMS code. `profile` is null for numbers that have not registered. */
export async function verifyOtp(phone: string, code: string): Promise<Session> {
  return toSession(await apiRequest<SignedIn>("/auth/otp/verify", { method: "POST", body: { phone, code } }));
}

export async function signInWithPin(phone: string, pin: string): Promise<Session> {
  return toSession(
    await apiRequest<SignedIn>("/auth/login", { method: "POST", body: { role: APP_ROLE, phone, pin } })
  );
}

/** Forgot PIN. Signs out other devices and returns a new session. */
export async function resetPin(phone: string, code: string, pin: string): Promise<Session> {
  return toSession(
    await apiRequest<SignedIn>("/auth/pin/reset", {
      method: "POST",
      body: { role: APP_ROLE, phone, otp: code, pin },
    })
  );
}

/** Sets the first PIN of a signed-in member who has none. */
export async function setPin(pin: string): Promise<void> {
  await apiRequest("/auth/pin", { method: "POST", body: { pin } });
}

export async function getAccountState(): Promise<AccountState> {
  const { phone, profile, hasPin } = await apiRequest<AccountState>("/auth/me");
  return { phone, profile, hasPin };
}

/** Ends the session on the server so the token can no longer be used. */
export async function endSession(): Promise<void> {
  await apiRequest("/auth/logout", { method: "POST" });
}
