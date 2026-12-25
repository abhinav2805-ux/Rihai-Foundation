export type TeamTotals = {
  cases: number;
  advocates: number;
  volunteers: number;
  trainees: number;
  pendingApprovals: number;
  newCases: number;
  casesWithoutSathi: number;
  visitsToConfirm: number;
  visitAlerts: number;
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

export type TeamHolder = {
  id: string;
  name: string;
  phone: string;
  status: string;
  shareContact: boolean;
};

export type TeamCaseDetail = {
  caseInfo: {
    id: string;
    caseId: string;
    status: string;
    caseType: string;
    caseTypeName: string;
    caseTypeNameHi: string;
    state: string;
    district: string;
    policeStation: string | null;
    firNumber: string | null;
    sections: string | null;
    courtName: string | null;
    courtCaseNo: string | null;
    cnrNumber: string | null;
    nextDate: string | null;
    description: string | null;
    personConcerned: string | null;
    clientName: string | null;
    clientPhone: string | null;
    created: string;
    teamNote?: string | null;
    traineeSummary?: string | null;
    source?: string | null;
    relation: string | null;
    inCustody: boolean | null;
    jailName: string | null;
    guardianName: string | null;
    alternatePhone: string | null;
    courtLevel: string | null;
    closeReason: string | null;
    isTest: boolean;
    sensitive: boolean;
  };
  updates: { id: string; type: string; note: string | null; time: string; visibleToFamily: boolean }[];
  documents: { id: string; name: string; type: string }[];
  holders: { advocate: TeamHolder | null; volunteer: TeamHolder | null; trainee: TeamHolder | null };
  pastHolders: TeamHolder[];
  review: {
    id: string;
    summary: string | null;
    status: string;
    note: string | null;
    fileId: string | null;
    fileName: string | null;
    fileType: string | null;
  } | null;
};

export type TeamMemberRow = {
  id: string;
  name: string;
  phone: string;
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
  leadNo?: string;
  name: string | null;
  phone: string | null;
  status: string;
  wants: string;
  channel?: string;
  message?: string | null;
  district: string | null;
  state: string | null;
  nextFollowUp: string | null;
  declineReason?: string | null;
  created?: string;
  totalCount?: number;
};

export type TeamPaymentRow = {
  id: string;
  receiptNo: string;
  name: string;
  amount: number | string;
  utr: string | null;
  status: string;
  created: string;
  teamNote: string | null;
  totalCount?: number;
};

export type TeamOutboxRow = {
  id: string;
  name: string | null;
  phone: string | null;
  message: string;
  whatsappLink: string | null;
  status: string;
  created: string;
  totalCount?: number;
};

export type TeamLeadDetail = TeamLeadRow & {
  channel: string;
  message: string | null;
  email: string | null;
  page: string | null;
  declineReason: string | null;
  created: string;
};
