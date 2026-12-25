export type TeamTotals = {
  cases: number;
  advocates: number;
  volunteers: number;
  trainees: number;
  pendingApprovals: number;
  newCases: number;
  casesWithoutSathi: number;
  newLeads: number;
  followUpsDue: number;
  pendingPayments: number;
  queuedMessages: number;
};

export type TeamDistrict = {
  state: string;
  district: string;
  cases: number;
  advocates: number;
  volunteers: number;
  trainees: number;
};

export type TeamStats = {
  totals: TeamTotals;
  districts: TeamDistrict[];
};

export type TeamCaseRow = {
  id: string;
  caseId: string;
  caseType: string;
  status: string;
  district: string;
  state: string;
  created: string;
  assigned: Record<string, unknown> | null;
  totalCount?: number;
};

export type TeamMemberRow = {
  id: string;
  name: string;
  role: string;
  approval: string;
  district: string | null;
  state: string | null;
  idStatus: "missing" | "waiting" | "accepted" | "rejected";
  activeCases: number;
  totalCount?: number;
};

export type TeamMemberDetail = {
  user: {
    id: string;
    role: string;
    name: string;
    phone: string;
    state: string | null;
    district: string | null;
    approval: string;
    teamNote: string | null;
    createdAt: string;
  };
  profile: Record<string, unknown> | null;
  documents: {
    id: string;
    kind: string;
    status: string;
    fileId: string | null;
    fileName: string | null;
    fileType: string | null;
  }[];
  consents: { kind: string; version: string; agreedAt: string }[];
  openCases: { id: string; caseId: string; district: string; state: string; status: string }[];
};

export type TeamLeadRow = {
  id: string;
  name: string | null;
  phone: string | null;
  status: string;
  wants: string;
  district: string | null;
  state: string | null;
  nextFollowUp: string | null;
  totalCount?: number;
};
