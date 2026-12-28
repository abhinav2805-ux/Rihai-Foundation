/**
 * Shapes the app expects from the backend.
 * Build the API and database models to match these.
 */

import type { LanguageCode } from "@/constants/languages";

export type Language = LanguageCode;

export type Role = "client" | "advocate" | "volunteer" | "trainee" | "staff";

export type Approval = "not_needed" | "pending" | "approved" | "rejected" | "suspended";

export type UserProfile = {
  fullName: string;
  state: string;
  district: string;
};

export type Session = {
  token: string;
  /** 10-digit mobile number without the country code. */
  phone: string;
  /** Null until registration is completed. */
  profile: UserProfile | null;
  /** False for members who registered before PINs existed; they are asked to set one. */
  hasPin: boolean;
  /** Null until the number has registered. */
  role: Role | null;
  approval: Approval | null;
};

/** What `/auth/me` returns; sign-in routes return the same with a `token`. */
export type AccountState = {
  phone: string;
  profile: UserProfile | null;
  hasPin: boolean;
  role: Role | null;
  approval: Approval | null;
  /** False when a Seva Sathi still has to accept the agreement. */
  agreed: boolean;
};

export type InternDetails = {
  fullName: string;
  state: string;
  district: string;
  college: string;
  course: string;
  trainingLanguage: Language;
  agree: boolean;
};

export type AdvocateDetails = {
  fullName: string;
  state: string;
  district: string;
  barState: string;
  enrollment: string;
  idCard: Attachment | null;
  agree: boolean;
};

/** Where the phone is, and what it calls the state and district there. */
export type SathiPlace = { lat: number; lng: number; state: string; districtNames: string[] };

export type SathiDetails = {
  fullName: string;
  place: SathiPlace;
  trainingLanguage: Language;
  idKind: "aadhaar" | "driving_licence";
  idCard: Attachment;
  agree: true;
};

export type StateOption = { code: string; name: string };

export type Consent = {
  termsVersion: string;
  privacyAccepted: boolean;
  whatsappUpdates: boolean;
};

export type CaseStatus = "submitted" | "under_review" | "advocate_appointed" | "closed";

export type LegalCase = {
  id: string;
  /** Human readable case number. */
  reference: string;
  title: string;
  titleHi?: string;
  beneficiaryName: string;
  /** ISO 8601 date. */
  submittedAt: string;
  status: CaseStatus;
  advocate: { name: string; phone: string } | null;
};

export type NotificationType =
  | "advocate_appointed"
  | "documents_required"
  | "hearing_scheduled"
  | "case_under_review"
  | "general";

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  /** ISO 8601 date-time. */
  createdAt: string;
  read: boolean;
  /** Set when the notification is about a specific case. */
  caseId?: string;
};

export type BeneficiaryKind = "myself" | "someone_else";

export type CustodyStatus = "yes" | "no" | "not_sure";

export type CaseDraft = {
  beneficiaryKind: BeneficiaryKind | null;
  applicant: {
    fullName: string;
    alternatePhone: string;
    state: string;
    district: string;
  } | null;
  beneficiary: {
    fullName: string;
    relationship: string;
    otherRelationship: string;
    guardianName: string;
    custody: CustodyStatus | null;
    facility: string;
  } | null;
  incident: {
    caseType: string;
    state: string;
    district: string;
    policeStation: string;
    firNumber: string;
    sections: string;
    description: string;
    courtName: string;
    courtCaseNo: string;
    cnrNumber: string;
    nextDate: string;
  } | null;
  /** Files chosen for this draft. On the phone they are copied into app storage. */
  documents?: Attachment[];
};

export type CaseType = { code: string; nameEn: string; nameHi: string; group: "criminal" | "civil_family"; isSensitive: boolean };

/** A file chosen on the phone and not yet uploaded. */
export type Attachment = {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
  /** Set in the browser only. */
  file?: File;
};

export type CaseFile = { id: string; name: string; type: string };

export type CaseUpdate = {
  id: string;
  type: "hearing" | "order" | "bail" | "docs" | "general" | "closed";
  /** YYYY-MM-DD */
  hearingDate: string | null;
  note: string | null;
  time: string;
  files: CaseFile[];
};

export type CaseDetail = {
  caseInfo: {
    id: string;
    /** Case number shown to the family. */
    caseId: string;
    /** The team's wording, for example "Hearing scheduled". */
    status: string;
    appStatus: CaseStatus;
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
    clientPhone?: string | null;
    created: string;
  };
  advocate: { name: string; phone: string | null } | null;
  allotment?: "offered" | "accepted" | null;
  nextHearing: string | null;
  updates: CaseUpdate[];
  documents: CaseFile[];
  hasOlderDocumentsInDrive: boolean;
};
