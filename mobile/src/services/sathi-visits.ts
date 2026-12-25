import { apiRequest } from "@/services/api";

export type Point = { lat: number; lng: number };

export type NearbyVisit = {
  id: string;
  /** Null when the family has not registered a matter yet. */
  caseId: string | null;
  km: number;
  slotStart: string;
  slotEnd: string;
  offered: boolean;
};

export type NearbyResult = {
  visits: NearbyVisit[];
  rules: { minKm: number; maxKm: number; defaultKm: number };
};

export type MyVisit = {
  id: string;
  /** Null when the family has not registered a matter yet. */
  caseId: string | null;
  status: "Accepted" | "On the way" | "Arrived" | "On hold" | "Done" | "Cancelled";
  slotStart: string;
  slotEnd: string;
  address: string | null;
  landmark: string | null;
  lat: number;
  lng: number;
  /** Hidden on a sensitive matter. */
  familyName: string | null;
  leaveFrom: string;
  codeVerified: boolean;
  matterRegistered: boolean;
  positionEveryMs: number;
};

const path = (id: string) => `/member/visits/${encodeURIComponent(id)}`;

/** Without `km` the server uses its own starting distance. */
export function listNearbyVisits(from: Point, km?: number) {
  return apiRequest<NearbyResult>("/member/visits/nearby", { method: "POST", body: { ...from, km } });
}

export function offerVisit(id: string, from: Point) {
  return apiRequest<{ offered: boolean }>(`${path(id)}/offer`, { method: "POST", body: from });
}

export function withdrawVisit(id: string) {
  return apiRequest<{ offered: boolean }>(`${path(id)}/withdraw`, { method: "POST" });
}

export function listMyVisits() {
  return apiRequest<MyVisit[]>("/member/visits");
}

export function getMyVisit(id: string) {
  return apiRequest<MyVisit>(path(id));
}

export function leaveForVisit(id: string) {
  return apiRequest<MyVisit>(`${path(id)}/leave`, { method: "POST" });
}

export function sendVisitPosition(id: string, at: Point) {
  return apiRequest<{ saved: boolean }>(`${path(id)}/position`, { method: "POST", body: at });
}

/** `arrived` is false, with the distance, when the phone is not at the house and no reason was given. */
export function arriveAtVisit(id: string, at: Partial<Point> & { reason?: string }) {
  return apiRequest<{ arrived: boolean; metres: number | null }>(`${path(id)}/arrive`, { method: "POST", body: at });
}

export function cannotGoToVisit(id: string, reason: string) {
  return apiRequest<{ released: boolean }>(`${path(id)}/cannot-go`, { method: "POST", body: { reason } });
}

export function askForVisitHelp(id: string, at: Partial<Point>) {
  return apiRequest<{ sent: boolean }>(`${path(id)}/help`, { method: "POST", body: at });
}

export type CodeCheck = { verified: boolean; state?: "valid" | "expired" | "locked"; triesLeft?: number };

export function checkVisitCode(id: string, code: string) {
  return apiRequest<CodeCheck>(`${path(id)}/code`, { method: "POST", body: { code } });
}
