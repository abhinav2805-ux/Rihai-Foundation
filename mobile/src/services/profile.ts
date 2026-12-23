import { apiRequest } from "@/services/api";
import type { Consent, UserProfile } from "@/types";

export async function registerProfile(
  profile: UserProfile,
  consent: Consent
): Promise<UserProfile> {
  return apiRequest<UserProfile>("/profile", { method: "POST", body: { ...profile, consent } });
}

export async function updateProfile(profile: UserProfile): Promise<UserProfile> {
  return apiRequest<UserProfile>("/profile", { method: "PUT", body: profile });
}
