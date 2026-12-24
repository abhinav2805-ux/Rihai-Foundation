import { apiRequest } from "@/services/api";
import type { Consent, UserProfile } from "@/types";

/** Completes registration. The PIN is only sent here, never stored on the phone. */
export async function registerProfile(
  profile: UserProfile,
  consent: Consent,
  pin: string
): Promise<{ profile: UserProfile; hasPin: boolean }> {
  return apiRequest("/profile", { method: "POST", body: { ...profile, consent, pin } });
}

export async function updateProfile(profile: UserProfile): Promise<UserProfile> {
  return apiRequest<UserProfile>("/profile", { method: "PUT", body: profile });
}

export async function getWhatsappUpdates(): Promise<{ whatsappUpdates: boolean }> {
  return apiRequest("/profile/whatsapp");
}

export async function setWhatsappUpdates(whatsappUpdates: boolean): Promise<{ whatsappUpdates: boolean }> {
  return apiRequest("/profile/whatsapp", { method: "PUT", body: { whatsappUpdates } });
}
