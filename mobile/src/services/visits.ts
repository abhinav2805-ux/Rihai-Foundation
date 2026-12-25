import { apiRequest } from "@/services/api";

export type VisitSlots = {
  slots: string[];
  rules: { daysShown: number; slotHours: number };
};

export type CaseVisit = {
  id: string;
  status: string;
  slotStart: string | null;
};

export function listVisitSlots() {
  return apiRequest<VisitSlots>("/visit-slots");
}

export function getCaseVisit(ref: string) {
  return apiRequest<CaseVisit>(`/cases/${encodeURIComponent(ref)}/visit`);
}

export function requestCaseVisit(
  ref: string,
  visit: { lat: number; lng: number; accuracy?: number; house: string; area: string; landmark: string; pinCode: string; slotStart: string }
) {
  return apiRequest<{ id: string }>(`/cases/${encodeURIComponent(ref)}/visit`, { method: "POST", body: visit });
}
