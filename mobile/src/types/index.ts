/**
 * Shapes the app expects from the backend.
 * Build the API and database models to match these.
 */

export type Language = "hi" | "en";

export type Role = "client" | "advocate";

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
};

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
  beneficiaryName: string;
  /** ISO 8601 date. */
  submittedAt: string;
  status: CaseStatus;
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
};
