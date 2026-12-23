import { apiRequest } from "@/services/api";
import { PREVIEW_MODE } from "@/services/config";
import type { Session } from "@/types";

export async function sendOtp(phone: string): Promise<void> {
  if (PREVIEW_MODE) return;
  await apiRequest("/auth/otp/send", { method: "POST", body: { phone } });
}

/** Returns a session; `profile` is null for numbers that have not registered. */
export async function verifyOtp(phone: string, code: string): Promise<Session> {
  if (PREVIEW_MODE) return { token: "preview", phone, profile: null };
  return apiRequest<Session>("/auth/otp/verify", { method: "POST", body: { phone, code } });
}
