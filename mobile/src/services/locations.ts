import { apiRequest } from "@/services/api";
import { PREVIEW_MODE } from "@/services/config";

/** District names for a state. Empty until the backend provides them. */
export async function listDistricts(state: string): Promise<string[]> {
  if (PREVIEW_MODE) return [];
  return apiRequest<string[]>(`/locations/districts?state=${encodeURIComponent(state)}`);
}
