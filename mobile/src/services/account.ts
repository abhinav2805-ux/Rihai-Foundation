import { apiRequest } from "@/services/api";

/** Asks the team to delete the signed-in person's account and data. */
export function requestAccountDeletion(): Promise<{ requested: boolean }> {
  return apiRequest("/account/deletion-request", { method: "POST" });
}
