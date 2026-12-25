export type TeamVisitView = "waiting" | "confirmed" | "missed" | "hold" | "help" | "done";

export type TeamVisitRow = {
  id: string;
  /** Null when no matter is registered yet. */
  caseId: string | null;
  status: string;
  slotStart: string | null;
  slotEnd: string | null;
  area: string | null;
  district: string | null;
  state: string | null;
  sensitive: boolean;
  sathiName: string | null;
  offers: number;
  totalCount?: number;
};

export type TeamVisitOffer = {
  id: string;
  name: string;
  phone: string;
  district: string | null;
  km: number | null;
  openCases: number;
};

export type NearestSathi = {
  id: string;
  name: string;
  /** Null when their phone's place was never read. */
  km: number | null;
  locatedAt: string | null;
  openCases: number;
};

export type TeamVisitDetail = Omit<TeamVisitRow, "offers"> & {
  caseRef: string | null;
  address: string | null;
  familyName: string;
  familyPhone: string;
  sathiId: string | null;
  sathiPhone: string | null;
  distanceKm: number | null;
  arrivedDistanceM: number | null;
  /** Given when the phone did not show them at the house. */
  arrivalNote: string | null;
  papers: number | null;
  alert: { lat: number | null; lng: number | null; at: string } | null;
  refusals: { name: string; note: string }[];
  holdReason: string | null;
  note: string | null;
  missed: boolean;
  offers: TeamVisitOffer[];
};
