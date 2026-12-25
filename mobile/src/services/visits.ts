import { apiRequest } from "@/services/api";

export type VisitSlots = {
  slots: string[];
  rules: { daysShown: number; slotHours: number; positionEveryMs?: number };
};

export type VisitStep = { key: string; at: string | null; done: boolean };

export type HomeVisit = {
  id: string;
  /** Null until the matter is registered. */
  caseId: string | null;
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
  /** Set only while the Seva Sathi is at the door and the code is not verified. */
  codeState: "valid" | "expired" | "locked" | null;
};

export function listVisitSlots() {
  return apiRequest<VisitSlots>("/visit-slots");
}

type VisitRequest = {
  lat: number;
  lng: number;
  accuracy?: number;
  house: string;
  area: string;
  landmark: string;
  pinCode: string;
  slotStart: string;
};

/** Asks for a visit for a matter, or before any matter is registered when `caseId` is null. */
export function requestVisit(caseId: string | null, visit: VisitRequest) {
  const path = caseId ? `/cases/${encodeURIComponent(caseId)}/visit` : "/visits";
  return apiRequest<{ id: string }>(path, { method: "POST", body: visit });
}

export function getVisit(id: string) {
  return apiRequest<HomeVisit>(`/visits/${encodeURIComponent(id)}`);
}

export function getCaseVisit(caseId: string) {
  return apiRequest<HomeVisit>(`/cases/${encodeURIComponent(caseId)}/visit`);
}

/** The open visit asked for before a matter was registered. */
export async function getEarlyVisit() {
  return (await apiRequest<{ visit: HomeVisit | null }>("/visits/current")).visit;
}

export function cancelVisit(id: string, reason: string) {
  return apiRequest<{ status: string }>(`/visits/${encodeURIComponent(id)}/cancel`, { method: "POST", body: { reason } });
}

export function newVisitCode(id: string) {
  return apiRequest<{ made: boolean }>(`/visits/${encodeURIComponent(id)}/new-code`, { method: "POST" });
}
