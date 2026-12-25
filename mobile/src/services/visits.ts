import { apiRequest } from "@/services/api";

export type VisitSlots = {
  slots: string[];
  rules: { daysShown: number; slotHours: number; positionEveryMs?: number };
};

export type VisitStep = { key: string; at: string | null; done: boolean };

export type CaseVisit = {
  id: string;
  status: string;
  /** The visit was cancelled, or its time passed with nobody chosen. */
  askAgain: boolean;
  slotStart: string | null;
  slotEnd: string | null;
  house: string | null;
  area: string | null;
  landmark: string | null;
  pinCode: string | null;
  address: string | null;
  sathiName: string | null;
  holdReason: string | null;
  familyLat: number | null;
  familyLng: number | null;
  steps: VisitStep[];
  position: { lat: number; lng: number; at: string } | null;
  code: string | null;
};

export function listVisitSlots() {
  return apiRequest<VisitSlots>("/visit-slots");
}

export function getCaseVisit(ref: string) {
  return apiRequest<CaseVisit>(`/cases/${encodeURIComponent(ref)}/visit`);
}

export function cancelCaseVisit(ref: string, reason: string) {
  return apiRequest<{ status: string }>(`/cases/${encodeURIComponent(ref)}/visit/cancel`, {
    method: "POST",
    body: { reason },
  });
}

export function requestCaseVisit(
  ref: string,
  visit: { lat: number; lng: number; accuracy?: number; house: string; area: string; landmark: string; pinCode: string; slotStart: string }
) {
  return apiRequest<{ id: string }>(`/cases/${encodeURIComponent(ref)}/visit`, { method: "POST", body: visit });
}
