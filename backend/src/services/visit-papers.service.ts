import { one, query, type Db } from "../config/db";
import { conflict, invalid } from "../utils/errors";
import { firYear, saveCaseFiles, saveSections } from "./case.service";
import { notify } from "./notification.service";
import type { Auth } from "./session.service";
import { getMine, onMine } from "./visit-journey.service";
import type { LockedVisit } from "./visit-state.service";

/** Papers and details open after the family's code is right, and close when the visit is finished. */
function assertVerified(visit: LockedVisit) {
  if (visit.status !== "Arrived" || !visit.code_verified_at) throw conflict("visit_locked", "Check the family's code first");
}

function matterOf(visit: LockedVisit) {
  assertVerified(visit);
  if (!visit.case_id) throw conflict("matter_needed", "The family has to register the matter first");
  return visit.case_id;
}

/** Files this Seva Sathi added during this visit. They see no other papers. */
const OWN_PAPERS = `from case_documents cd join files f on f.id = cd.file_id join visits v on v.case_id = cd.case_id
  where v.id = $1 and f.uploaded_by = $2 and f.created_at >= v.code_verified_at and f.deleted_at is null`;

export async function getPapers(auth: Auth, visitId: string) {
  const caseId = await onMine(auth, visitId, async (_db, visit) => matterOf(visit));
  const documents = await query(
    `select f.id, f.file_name as name, f.mime_type as type, f.created_at as time ${OWN_PAPERS} order by f.created_at`,
    [visitId, auth.accountId]
  );
  const details = await one(
    `select s.name as state, d.name as district, c.police_station_text as "policeStation", c.fir_number as "firNumber",
            c.sections_text as sections, c.court_name as "courtName", c.court_case_no as "courtCaseNo", c.cnr_number as "cnrNumber",
            c.next_date as "nextDate", c.description
     from cases c join districts d on d.id = c.district_id join states s on s.code = d.state_code where c.id = $1`,
    [caseId]
  );
  return { documents, details };
}

export async function addPapers(auth: Auth, visitId: string, files: Express.Multer.File[]) {
  const matter = await onMine(auth, visitId, async (db, visit) => {
    const { rows } = await db.query<{ id: string; case_code: string }>("select id, case_code from cases where id = $1", [matterOf(visit)]);
    return rows[0]!;
  });
  // Uploading takes time, so the visit is checked again on the locked row before anything is saved.
  await saveCaseFiles(matter, auth.accountId, files, async (db) => {
    const still = await db.query(
      `select 1 from visits where id = $1 and volunteer_account_id = $2 and status = 'Arrived' and code_verified_at is not null for update`,
      [visitId, auth.accountId]
    );
    if (!still.rowCount) throw conflict("visit_locked", "This visit has moved on. Please look again");
  });
  return getPapers(auth, visitId);
}

export type VisitDetails = {
  policeStation?: string;
  firNumber?: string;
  sections?: string;
  courtName?: string;
  courtCaseNo?: string;
  cnrNumber?: string;
  nextDate?: string;
  description?: string;
};

const COLUMNS: Record<keyof VisitDetails, string> = {
  policeStation: "police_station_text",
  firNumber: "fir_number",
  sections: "sections_text",
  courtName: "court_name",
  courtCaseNo: "court_case_no",
  cnrNumber: "cnr_number",
  nextDate: "next_date",
  description: "description",
};

/** Empty values never reach here, so nothing that is already saved can be emptied. */
export async function saveDetails(auth: Auth, visitId: string, input: VisitDetails) {
  const keys = (Object.keys(COLUMNS) as (keyof VisitDetails)[]).filter((key) => input[key] !== undefined);
  if (!keys.length) throw invalid("Nothing to change");
  await onMine(auth, visitId, async (db, visit) => {
    const caseId = matterOf(visit);
    const sets = keys.map((key, index) => `${COLUMNS[key]} = $${index + 2}`);
    await db.query(`update cases set ${sets.join(", ")} where id = $1`, [caseId, ...keys.map((key) => input[key])]);
    if (input.firNumber) await db.query("update cases set fir_year = $2 where id = $1", [caseId, firYear(input.firNumber)]);
    if (input.policeStation) {
      await db.query(
        `update cases c set police_station_id =
           (select id from police_stations p where p.district_id = c.district_id and lower(p.name) = lower($2) limit 1)
         where c.id = $1`,
        [caseId, input.policeStation]
      );
    }
    if (input.sections) await saveSections(db, caseId, input.sections);
  });
  return getPapers(auth, visitId);
}

/** Ends the visit. Without papers, or without a registered matter, a reason is needed. */
export async function finish(auth: Auth, visitId: string, reason?: string) {
  await onMine(auth, visitId, async (db, visit) => {
    assertVerified(visit);
    const papers = await countPapers(db, visitId, auth.accountId!);
    if (!papers && !reason) throw invalid("Write why there are no papers", "papers_reason");
    await db.query("update visits set status = 'Done', done_at = now(), docs_count = $2, note = $3 where id = $1", [
      visitId,
      papers,
      papers ? null : reason,
    ]);
    await db.query("delete from visit_live where visit_id = $1", [visitId]);
    await notify(db, {
      accountId: visit.family_id,
      caseId: visit.case_id,
      type: "general",
      title: "Visit finished",
      message: "The home visit is finished. Our team will look at your matter. मुलाकात पूरी हो गई है। हमारी टीम आपका मामला देखेगी।",
    });
  });
  return getMine(auth, visitId);
}

async function countPapers(db: Db, visitId: string, accountId: string) {
  const { rows } = await db.query<{ total: number }>(`select count(*) as total ${OWN_PAPERS}`, [visitId, accountId]);
  return rows[0]!.total;
}
