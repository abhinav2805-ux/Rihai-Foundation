import { apiRequest } from "@/services/api";
import { PREVIEW_MODE } from "@/services/config";
import type { LegalCase } from "@/types";

export async function listCases(): Promise<LegalCase[]> {
  if (PREVIEW_MODE) return [];
  return apiRequest<LegalCase[]>("/cases");
}
