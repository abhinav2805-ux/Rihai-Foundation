import { apiRequest } from "@/services/api";
import { PREVIEW_MODE } from "@/services/config";
import type { Consent, UserProfile } from "@/types";

export async function registerProfile(
  profile: UserProfile,
  consent: Consent
): Promise<UserProfile> {
  if (PREVIEW_MODE) return profile;
  return apiRequest<UserProfile>("/profile", { method: "POST", body: { ...profile, consent } });
}

export async function updateProfile(profile: UserProfile): Promise<UserProfile> {
  if (PREVIEW_MODE) return profile;
  return apiRequest<UserProfile>("/profile", { method: "PUT", body: profile });
}
