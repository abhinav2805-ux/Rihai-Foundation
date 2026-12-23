import { apiRequest } from "@/services/api";
import type { Session } from "@/types";

export async function sendOtp(phone: string): Promise<void> {
  await apiRequest("/auth/otp/send", { method: "POST", body: { phone } });
}

/** Returns a session; `profile` is null for numbers that have not registered. */
export async function verifyOtp(phone: string, code: string): Promise<Session> {
  return apiRequest<Session>("/auth/otp/verify", { method: "POST", body: { phone, code } });
}

/** Ends the session on the server so the token can no longer be used. */
export async function endSession(): Promise<void> {
  await apiRequest("/auth/logout", { method: "POST" });
}
