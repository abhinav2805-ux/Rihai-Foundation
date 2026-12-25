import { apiRequest } from "@/services/api";
import { appendFiles } from "@/services/files";
import type { Attachment, CaseDetail, CaseDraft, CaseType, LegalCase } from "@/types";

export async function listCases(): Promise<LegalCase[]> {
  return apiRequest<LegalCase[]>("/cases");
}

export async function getCase(ref: string): Promise<CaseDetail> {
  return apiRequest<CaseDetail>(`/cases/${encodeURIComponent(ref)}`);
}

export async function listCaseTypes(): Promise<CaseType[]> {
  return apiRequest<CaseType[]>("/case-types");
}

/** `id` opens the case; `caseId` is the case number shown to the family. */
export async function submitCase(
  draft: CaseDraft,
  documents: Attachment[]
): Promise<{ id: string; caseId: string }> {
  const { applicant, beneficiary, incident } = draft;
  const forSelf = draft.beneficiaryKind === "myself";
  if (!applicant || !incident || (!forSelf && !beneficiary)) {
    throw new Error("Please complete the earlier steps first.");
  }

  const fields: Record<string, string | undefined> = {
    caseType: incident.caseType,
    state: incident.state,
    district: incident.district,
    policeStation: incident.policeStation,
    firNumber: incident.firNumber,
    sections: incident.sections,
    description: incident.description,
    courtName: incident.courtName,
    courtCaseNo: incident.courtCaseNo,
    cnrNumber: incident.cnrNumber,
    nextDate: incident.nextDate,
    alternatePhone: applicant.alternatePhone,
    source: "mobile_app",
    ...(forSelf || !beneficiary
      ? { personInCustody: applicant.fullName, relation: "Self" }
      : {
          personInCustody: beneficiary.fullName,
          relation:
            beneficiary.relationship === "Other"
              ? beneficiary.otherRelationship
              : beneficiary.relationship,
          guardianName: beneficiary.guardianName,
          inCustody: beneficiary.custody ?? undefined,
          jailName: beneficiary.custody === "yes" ? beneficiary.facility : undefined,
        }),
  };

  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value?.trim()) form.append(key, value.trim());
  }
  await appendFiles(form, "documents", documents);
  if (draft.visit?.slotStart) {
    form.append(
      "visit",
      JSON.stringify({
        lat: draft.visit.lat,
        lng: draft.visit.lng,
        accuracy: draft.visit.accuracy,
        house: draft.visit.house,
        area: draft.visit.area,
        landmark: draft.visit.landmark,
        pinCode: draft.visit.pinCode,
        slotStart: draft.visit.slotStart,
      })
    );
  }

  return apiRequest("/cases", { method: "POST", body: form });
}

export async function uploadCaseDocuments(ref: string, documents: Attachment[]): Promise<void> {
  const form = new FormData();
  await appendFiles(form, "files", documents);
  await apiRequest(`/cases/${encodeURIComponent(ref)}/documents`, { method: "POST", body: form });
}
