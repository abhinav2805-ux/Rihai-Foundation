import { one, query, transaction, type Db } from "../config/db";
import { env } from "../config/env";
import { AppError, conflict, forbidden, invalid, notFoundError } from "../utils/errors";
import { listDriveFolder } from "./drive.service";
import { resolvePlace } from "./location.service";
import { notify, type NotificationType } from "./notification.service";
import { MAX_FILES, readFile, removeFiles, saveFileRow, uploadFiles } from "./storage.service";
import type { Auth } from "./session.service";
import { cancelCaseVisit, linkEarlyVisit } from "./visit-state.service";

const MAX_DOCUMENTS_PER_CASE = 20;

async function linkLead(db: Db, caseId: string, leadId: string, actor: string) {
  const lead = await db.query("select id from leads where id = $1 and deleted_at is null for update", [leadId]);
  if (!lead.rowCount) throw notFoundError("Enquiry not found");
  await db.query("update cases set lead_id = $2 where id = $1", [caseId, leadId]);
  await db.query("update leads set status = 'registered', handled_by = $2 where id = $1", [leadId, actor]);
}

export type AppStatus = "submitted" | "under_review" | "advocate_appointed" | "closed";

/** The phone app knows four states; the database keeps the detailed ones. */
export function appStatus(status: string): AppStatus {
  if (status === "New") return "submitted";
  if (status === "Under review") return "under_review";
  if (status === "Closed" || status === "Declined") return "closed";
  return "advocate_appointed";
}

const TODAY = "(now() at time zone 'Asia/Kolkata')::date";

/** Splits "BNS 318(4) (IPC 420), 115(2)" into one row per section. */
export function parseSections(text: string) {
  const result = new Map<string, { act: string; section: string }>();
  let act = "BNS";
  for (const part of text.split(/[,;\n]+/)) {
    const clean = part.replace(/\((?:IPC|CrPC)[^)]*\)/gi, "").trim();
    const match = clean.match(/^([A-Za-z][A-Za-z./ ]*?)?\s*(\d[\dA-Za-z()/]*)$/);
    if (!match) continue;
    act = match[1]?.trim() || act;
    result.set(`${act}|${match[2]}`, { act, section: match[2]! });
  }
  return [...result.values()];
}

export const firYear = (fir: string) => {
  const year = Number(fir.match(/^\s*\d+\s*\/\s*((?:19|20)\d\d)\s*$/)?.[1]);
  return Number.isInteger(year) && year >= 1950 ? year : null;
};

/** Replaces the searchable sections with those in the text. */
export async function saveSections(db: Db, caseId: string, text: string) {
  await db.query("delete from case_sections where case_id = $1", [caseId]);
  for (const s of parseSections(text)) {
    await db.query("insert into case_sections (case_id, act, section) values ($1,$2,$3) on conflict do nothing", [caseId, s.act, s.section]);
  }
}

export type NewCase = {
  caseType: string;
  personInCustody: string;
  relation?: string;
  state: string;
  district: string;
  policeStation?: string;
  firNumber?: string;
  sections?: string;
  description: string;
  courtName?: string;
  courtCaseNo?: string;
  cnrNumber?: string;
  nextDate?: string;
  inCustody?: "yes" | "no" | "not_sure";
  jailName?: string;
  guardianName?: string;
  alternatePhone?: string;
  source?: string;
};

export async function createCase(
  clientAccountId: string,
  input: NewCase,
  files: Express.Multer.File[],
  actor: string,
  leadId?: string
) {
  const type = await one<{ code: string; grp: string }>(
    "select code, grp from case_types where lower(code) = lower($1)",
    [input.caseType]
  );
  if (!type) throw invalid("Choose the type of matter from the list");
  if (type.grp === "criminal" && !input.policeStation?.trim()) throw invalid("Police station is required for a criminal matter");
  const place = await resolvePlace(input.state, input.district);
  if (!place.districtId) throw invalid("Choose a district from the list");
  const client = await one<{ full_name: string; phone: string }>(
    "select p.full_name, p.phone from accounts a join people p on p.id = a.person_id where a.id = $1",
    [clientAccountId]
  );
  if (!client) throw notFoundError("Account not found");

  // A double tap on Submit must not create two cases.
  const duplicate = () =>
    one<{ id: string; case_code: string }>(
      `select id, case_code from cases where client_account_id = $1 and case_type = $2 and person_concerned = $3
         and description = $4 and deleted_at is null and created_at > now() - interval '2 minutes'`,
      [clientAccountId, type.code, input.personInCustody, input.description]
    );
  const earlier = await duplicate();
  if (earlier) {
    if (leadId) await transaction(actor, (db) => linkLead(db, earlier.id, leadId, actor));
    return { id: earlier.id, caseId: earlier.case_code };
  }

  const stored = await uploadFiles(files, "case-documents", `${client.full_name} - ${client.phone.slice(-4)}`);
  try {
    return await transaction(actor, async (db) => {
      await db.query("select pg_advisory_xact_lock(hashtext($1))", [`case:${clientAccountId}`]);
      const again = await db.query<{ id: string; case_code: string }>(
        `select id, case_code from cases where client_account_id = $1 and case_type = $2 and person_concerned = $3
           and description = $4 and deleted_at is null and created_at > now() - interval '2 minutes'`,
        [clientAccountId, type.code, input.personInCustody, input.description]
      );
      if (again.rows[0]) {
        await removeFiles(stored);
        if (leadId) await linkLead(db, again.rows[0].id, leadId, actor);
        return { id: again.rows[0].id, caseId: again.rows[0].case_code };
      }
      const fir = input.firNumber?.trim() || null;
      const { rows } = await db.query<{ id: string; case_code: string }>(
        `insert into cases (client_account_id, contact_name, contact_phone, district_id, police_station_id, police_station_text,
           case_type, person_concerned, relation, in_custody, jail_name, fir_number, fir_year, sections_text, description,
           source, guardian_name, alt_phone, court_name, court_case_no, cnr_number, next_date)
         values ($1,$2,$3,$4,
           (select id from police_stations where district_id = $4 and lower(name) = lower($5::text) limit 1), $5,
           $6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
         returning id, case_code`,
        [
          clientAccountId, client.full_name, client.phone, place.districtId, input.policeStation?.trim() || null,
          type.code, input.personInCustody, input.relation || null,
          input.inCustody === "yes" ? true : input.inCustody === "no" ? false : null,
          input.jailName || null, fir, fir ? firYear(fir) : null, input.sections || null, input.description,
          input.source || "direct", input.guardianName || null, input.alternatePhone || null,
          input.courtName || null, input.courtCaseNo || null, input.cnrNumber || null, input.nextDate || null,
        ]
      );
      const created = rows[0]!;
      await saveSections(db, created.id, input.sections ?? "");
      for (const item of stored) {
        const fileId = await saveFileRow(db, item, clientAccountId);
        await db.query("insert into case_documents (case_id, file_id) values ($1, $2)", [created.id, fileId]);
      }
      await notify(db, {
        accountId: clientAccountId,
        caseId: created.id,
        type: "general",
        title: "Matter registered",
        message: `Your matter is registered. Case number: ${created.case_code}. आपका मामला दर्ज हो गया है।`,
      });
      if (leadId) await linkLead(db, created.id, leadId, actor);
      await linkEarlyVisit(db, clientAccountId, created.id);
      return { id: created.id, caseId: created.case_code };
    });
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
}

/** A family's own matters. The first six fields are what the phone app reads. */
export async function listClientCases(accountId: string) {
  const rows = await query(
    `select c.id, c.case_code, c.case_type, t.name_en, t.name_hi, c.person_concerned, c.contact_name, c.created_at, c.status,
            d.name as district, s.name as state, c.police_station_text, c.fir_number, c.sections_text, c.description,
            u.note as latest_note, u.created_at as last_update_at, h.next_hearing, adv.full_name as advocate_name,
            case when adv.share_contact then adv.phone end as advocate_phone
     from cases c
     join case_types t on t.code = c.case_type
     join districts d on d.id = c.district_id join states s on s.code = d.state_code
     left join lateral (select note, created_at from case_updates where case_id = c.id and visible_to_family
                        order by created_at desc limit 1) u on true
     left join lateral (select min(d) as next_hearing from (
                          select hearing_date as d from case_updates
                          where case_id = c.id and visible_to_family and hearing_date >= ${TODAY}
                          union all
                          select c.next_date where c.next_date >= ${TODAY}
                        ) dates) h on true
     left join lateral (select p.full_name, p.phone, a.share_contact from case_assignments a
                        join accounts x on x.id = a.account_id join people p on p.id = x.person_id
                        where a.case_id = c.id and a.role = 'advocate' and a.status in ('offered','accepted')) adv on true
     where c.client_account_id = $1 and c.deleted_at is null
     order by c.created_at desc`,
    [accountId]
  );
  return rows.map((r) => ({
    id: r.id,
    reference: r.case_code,
    title: r.name_en,
    beneficiaryName: r.person_concerned || r.contact_name,
    submittedAt: r.created_at,
    status: appStatus(r.status),
    statusLabel: r.status,
    caseType: r.case_type,
    titleHi: r.name_hi,
    district: r.district,
    state: r.state,
    policeStation: r.police_station_text,
    firNumber: r.fir_number,
    sections: r.sections_text,
    description: r.description,
    latestNote: r.latest_note,
    lastUpdateAt: r.last_update_at,
    nextHearing: r.next_hearing,
    advocate: r.advocate_name ? { name: r.advocate_name, phone: r.advocate_phone } : null,
  }));
}

/** Matters given to an advocate, Seva Sathi or trainee. What each may see differs. */
export async function listMemberCases(auth: Auth) {
  if (auth.approval !== "approved") return { pending: true, cases: [] };
  const rows = await query(
    `select m.case_id as id, m.case_code, m.case_type, m.is_sensitive, m.district, s.name as state, m.status, m.description,
            m.police_station, m.fir_number, m.sections_text, m.contact_name, m.contact_phone, c.created_at,
            m.allotment, h.next_hearing
     from member_cases m
     join cases c on c.id = m.case_id join districts d on d.id = c.district_id join states s on s.code = d.state_code
     left join lateral (select min(d) as next_hearing from (
                          select hearing_date as d from case_updates
                          where case_id = c.id and hearing_date >= ${TODAY}
                          union all
                          select c.next_date where c.next_date >= ${TODAY}
                        ) dates) h on true
     where m.account_id = $1 order by c.created_at desc`,
    [auth.accountId]
  );
  return {
    pending: false,
    cases: rows.map((r) => ({
      id: r.id,
      caseId: r.case_code,
      caseType: r.case_type,
      sensitive: r.is_sensitive,
      district: r.district,
      state: r.state,
      status: r.status,
      description: r.description,
      policeStation: r.police_station,
      firNumber: r.fir_number,
      sections: r.sections_text,
      clientName: r.contact_name,
      clientPhone: r.contact_phone,
      created: r.created_at,
      allotment: r.allotment,
      nextHearing: r.next_hearing,
    })),
  };
}

export type Viewer = "staff" | "family" | "advocate" | "volunteer" | "trainee";

/** Finds a case by its id or case number and decides what this person may do with it. */
export async function openCase(
  auth: Auth,
  ref: string
): Promise<{ row: any; viewer: Viewer; shareContact: boolean; allotment?: string }> {
  const row = await one(
    `select c.*, d.name as district, s.name as state from cases c
     join districts d on d.id = c.district_id join states s on s.code = d.state_code
     where (c.id::text = $1 or upper(c.case_code) = upper($1) or upper(c.old_case_code) = upper($1)) and c.deleted_at is null`,
    [ref]
  );
  const missing = () => notFoundError("Case not found");
  if (!row) throw missing();
  if (auth.role === "staff") return { row, viewer: "staff", shareContact: true };
  if (auth.role === "client" && row.client_account_id === auth.accountId) return { row, viewer: "family", shareContact: true };
  if (auth.accountId && auth.role && auth.role !== "client" && auth.approval === "approved") {
    const held = await one<{ share_contact: boolean; status: string }>(
      "select share_contact, status from case_assignments where case_id = $1 and account_id = $2 and status in ('offered','accepted')",
      [row.id, auth.accountId]
    );
    if (held) return { row, viewer: auth.role as Viewer, shareContact: held.share_contact, allotment: held.status };
  }
  throw missing(); // same answer as a case that does not exist
}

const seesDocuments = (viewer: Viewer) => viewer === "staff" || viewer === "family" || viewer === "advocate";

async function caseDocuments(row: any, viewer: Viewer) {
  if (!seesDocuments(viewer)) return [];
  const rows = await query(
    `select f.id, f.file_name as name, f.mime_type as type, f.created_at as time, cd.category,
            coalesce(a.role = 'advocate', false) as "fromAdvocate"
     from case_documents cd join files f on f.id = cd.file_id left join accounts a on a.id = f.uploaded_by
     where cd.case_id = $1 and f.deleted_at is null order by f.created_at`,
    [row.id]
  );
  // Cases registered before this backend keep their documents in one Google Drive folder.
  if (row.docs_folder_key && env.drive) {
    try {
      for (const f of await listDriveFolder(row.docs_folder_key)) {
        rows.push({ id: `drive_${f.id}`, name: f.name, type: f.mimeType, time: f.createdTime, category: "unsorted", fromAdvocate: false });
      }
    } catch (error) {
      console.error("Could not list the Drive folder:", (error as Error).message);
    }
  }
  return rows;
}

async function caseUpdates(caseId: string, viewer: Viewer) {
  if (viewer === "volunteer" || viewer === "trainee") return [];
  const rows = await query(
    `select u.id, u.type, u.hearing_date as "hearingDate", u.note, u.status_after as "statusAfter", u.created_at as time,
            u.visible_to_family as "visibleToFamily",
            coalesce((select json_agg(json_build_object('id', f.id, 'name', f.file_name, 'type', f.mime_type) order by f.file_name)
                      from case_update_files x join files f on f.id = x.file_id where x.update_id = u.id and f.deleted_at is null), '[]') as files
     from case_updates u where u.case_id = $1 and ($2 or u.visible_to_family) order by u.created_at desc`,
    [caseId, viewer !== "family"]
  );
  return rows;
}

export async function caseDetail(auth: Auth, ref: string) {
  const { row, viewer, shareContact, allotment } = await openCase(auth, ref);
  const advocate = await one(
    `select p.full_name as name, p.phone, a.share_contact from case_assignments a join accounts x on x.id = a.account_id
     join people p on p.id = x.person_id where a.case_id = $1 and a.role = 'advocate' and a.status in ('offered','accepted')`,
    [row.id]
  );
  const next = await one<{ d: string | null }>(
    `select min(d) as d from (
       select hearing_date as d from case_updates
       where case_id = $1 and ($2 or visible_to_family) and hearing_date >= ${TODAY}
       union all
       select next_date from cases where id = $1 and next_date >= ${TODAY}
     ) dates`,
    [row.id, viewer !== "family"]
  );
  const type = (await one<{ is_sensitive: boolean; name_en: string; name_hi: string }>(
    "select is_sensitive, name_en, name_hi from case_types where code = $1",
    [row.case_type]
  ))!;
  const sensitive = type.is_sensitive;
  const trainee = viewer === "trainee";
  const seesName = viewer === "staff" || viewer === "family" || viewer === "advocate" || (viewer === "volunteer" && !sensitive);
  return {
    caseInfo: {
      id: row.id,
      caseId: row.case_code,
      status: row.status,
      appStatus: appStatus(row.status),
      caseType: row.case_type,
      caseTypeName: type.name_en,
      caseTypeNameHi: type.name_hi,
      state: row.state,
      district: row.district,
      policeStation: trainee ? null : row.police_station_text,
      firNumber: trainee ? null : row.fir_number,
      sections: row.sections_text,
      courtName: trainee ? null : row.court_name,
      courtCaseNo: trainee ? null : row.court_case_no,
      cnrNumber: trainee ? null : row.cnr_number,
      nextDate: row.next_date,
      description: trainee ? row.trainee_summary : row.description,
      personConcerned: seesName ? row.person_concerned : null,
      clientName: seesName ? row.contact_name : null,
      clientPhone: !trainee && shareContact ? row.contact_phone : null,
      created: row.created_at,
      ...(viewer === "staff" ? { teamNote: row.team_note, traineeSummary: row.trainee_summary, source: row.source } : {}),
    },
    advocate:
      (viewer === "staff" || viewer === "family" || viewer === "advocate") && advocate
        ? { name: advocate.name, phone: viewer === "staff" || advocate.share_contact ? advocate.phone : null }
        : null,
    allotment: allotment ?? null,
    nextHearing: next?.d ?? null,
    updates: await caseUpdates(row.id, viewer),
    documents: await caseDocuments(row, viewer),
    hasOlderDocumentsInDrive: seesDocuments(viewer) && !!row.docs_folder_key && !env.drive,
  };
}

export async function addDocuments(auth: Auth, ref: string, files: Express.Multer.File[]) {
  const { row, viewer } = await openCase(auth, ref);
  if (!seesDocuments(viewer)) throw forbidden("You cannot add documents to this case");
  await saveCaseFiles(row, auth.accountId, files);
  return caseDocuments(row, viewer);
}

/** Uploads and saves files on a matter. `check` runs on the locked matter, before anything is saved. */
export async function saveCaseFiles(
  matter: { id: string; case_code: string },
  accountId: string | null,
  files: Express.Multer.File[],
  check?: (db: Db) => Promise<void>
) {
  if (!files.length) throw invalid("Choose at least one file");
  const count = async (db: Db) =>
    (await db.query<{ n: number }>("select count(*) as n from case_documents where case_id = $1", [matter.id])).rows[0]!.n;
  const stored = await uploadFiles(files, "case-documents", matter.case_code);
  try {
    await transaction(accountId, async (db) => {
      await db.query("select 1 from cases where id = $1 for update", [matter.id]);
      await check?.(db);
      if ((await count(db)) + stored.length > MAX_DOCUMENTS_PER_CASE)
        throw conflict("too_many", `A case can hold ${MAX_DOCUMENTS_PER_CASE} documents`);
      for (const item of stored) {
        const fileId = await saveFileRow(db, item, accountId);
        await db.query("insert into case_documents (case_id, file_id) values ($1, $2)", [matter.id, fileId]);
      }
    });
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
}

export type NewUpdate = {
  type: "hearing" | "order" | "bail" | "docs" | "general" | "closed";
  hearingDate?: string;
  note?: string;
  visibleToFamily?: boolean;
};

const UPDATE_TEXT: Record<NewUpdate["type"], { title: string; kind: NotificationType; status: string | null }> = {
  hearing: { title: "Hearing scheduled", kind: "hearing_scheduled", status: "Hearing scheduled" },
  order: { title: "Order / judgment", kind: "general", status: "In progress" },
  bail: { title: "Bail granted", kind: "general", status: "Bail granted" },
  docs: { title: "Documents needed", kind: "documents_required", status: null },
  general: { title: "Case update", kind: "general", status: null },
  closed: { title: "Matter closed", kind: "general", status: "Closed" },
};

export async function addUpdate(auth: Auth, ref: string, input: NewUpdate, files: Express.Multer.File[]) {
  const { row, viewer, allotment } = await openCase(auth, ref);
  if (viewer !== "advocate" && viewer !== "staff") throw forbidden("Only the advocate or the team can send updates");
  if (viewer === "advocate" && allotment !== "accepted") throw forbidden("Accept the matter before sending an update");
  if (viewer === "staff" && input.type === "closed") throw invalid("Close the matter with a reason from the team case screen");
  if (viewer !== "staff" && (row.status === "Closed" || row.status === "Declined")) throw conflict("closed", "This case is closed");
  if (input.type === "hearing" && !input.hearingDate) throw invalid("Choose the hearing date");
  if (input.type !== "hearing" && !input.note && !files.length) throw invalid("Write a short note or attach a document");
  if (files.length > MAX_FILES) throw invalid(`Up to ${MAX_FILES} files`);

  const text = UPDATE_TEXT[input.type];
  const visible = viewer === "staff" ? (input.visibleToFamily ?? true) : true;
  const stored = await uploadFiles(files, "case-updates", row.case_code);
  try {
    const id = await transaction(auth.accountId, async (db) => {
      const { rows } = await db.query<{ id: string }>(
        `insert into case_updates (case_id, by_account_id, type, hearing_date, note, status_after, visible_to_family)
         values ($1,$2,$3,$4,$5,$6,$7) returning id`,
        [row.id, auth.accountId, input.type, input.type === "hearing" ? input.hearingDate : null, input.note || null, text.status, visible]
      );
      for (const item of stored) {
        const fileId = await saveFileRow(db, item, auth.accountId);
        await db.query("insert into case_update_files (update_id, file_id) values ($1, $2)", [rows[0]!.id, fileId]);
      }
      if (text.status) await db.query("update cases set status = $2 where id = $1", [row.id, text.status]);
      if (input.type === "closed") await cancelCaseVisit(db, row.id);
      if (visible) {
        const date = input.type === "hearing" ? ` Hearing date: ${input.hearingDate!.split("-").reverse().join("-")}.` : "";
        await notify(db, {
          accountId: row.client_account_id,
          caseId: row.id,
          type: text.kind,
          title: text.title,
          message: `${row.case_code}: ${text.title}.${date}${input.note ? ` ${input.note}` : ""}`,
          whatsapp: true,
        });
      }
      return rows[0]!.id;
    });
    return { id, status: text.status ?? row.status };
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One place that serves every stored file, after checking that this person may see it. */
export async function openFile(auth: Auth, fileId: string) {
  const missing = () => notFoundError("File not found");
  if (!UUID.test(fileId)) throw missing();
  const file = await one(
    "select id, storage, storage_key, file_name, mime_type, uploaded_by from files where id = $1 and deleted_at is null",
    [fileId]
  );
  if (!file) throw missing();
  const own =
    auth.accountId &&
    (await one(
      `select 1 from id_documents where file_id = $1 and account_id = $2
       union all
       -- A Seva Sathi may look at a paper they added, until they finish that visit.
       select 1 from case_documents cd join files f on f.id = cd.file_id join visits v on v.case_id = cd.case_id
       where f.id = $1 and f.uploaded_by = $2 and v.volunteer_account_id = $2 and v.status = 'Arrived' and v.code_verified_at is not null`,
      [fileId, auth.accountId]
    ));
  if (auth.role !== "staff" && !own) {
    const links = await query<{ case_id: string; family: boolean }>(
      `select case_id, true as family from case_documents where file_id = $1
       union all select u.case_id, u.visible_to_family from case_update_files x join case_updates u on u.id = x.update_id where x.file_id = $1`,
      [fileId]
    );
    let allowed = false;
    for (const link of links) {
      try {
        const { viewer } = await openCase(auth, link.case_id);
        if (viewer === "advocate" || (viewer === "family" && link.family)) allowed = true;
      } catch (error) {
        if (!(error instanceof AppError)) throw error;
      }
    }
    if (!allowed) throw missing();
  }
  return { name: file.file_name, mime: file.mime_type ?? "application/octet-stream", data: await readFile(file.storage, file.storage_key) };
}

export async function openDriveDocument(auth: Auth, ref: string, driveId: string) {
  const { row, viewer } = await openCase(auth, ref);
  if (!seesDocuments(viewer) || !row.docs_folder_key) throw notFoundError("File not found");
  // The file must really be inside this case's folder.
  const found = (await listDriveFolder(row.docs_folder_key)).find((f) => f.id === driveId);
  if (!found) throw notFoundError("File not found");
  return { name: found.name, mime: found.mimeType, data: await readFile("drive", found.id) };
}

export async function getCaseReview(auth: Auth, ref: string) {
  if (auth.role !== "trainee") throw forbidden("Only an intern can open a review");
  const { row, viewer } = await openCase(auth, ref);
  if (viewer !== "trainee") throw notFoundError("Case not found");
  return (
    (await one<{ id: string; summary: string | null; status: string }>(
      `select id, summary, status from case_reviews where case_id = $1 and trainee_account_id = $2 order by updated_at desc limit 1`,
      [row.id, auth.accountId]
    )) ?? { id: null, summary: null, status: null }
  );
}

export async function saveCaseReview(auth: Auth, ref: string, summary: string, file?: Express.Multer.File) {
  if (auth.role !== "trainee") throw forbidden("Only an intern can submit a review");
  const { row, viewer } = await openCase(auth, ref);
  if (viewer !== "trainee") throw notFoundError("Case not found");
  const stored = file ? await uploadFiles([file], "case-reviews", `${row.case_code} - review`) : [];
  try {
    return await transaction(auth.accountId, async (db) => {
      let fileId: string | null = null;
      if (stored[0]) fileId = await saveFileRow(db, stored[0], auth.accountId);
      const existing = (
        await db.query<{ id: string }>(
          "select id from case_reviews where case_id = $1 and trainee_account_id = $2 order by updated_at desc limit 1",
          [row.id, auth.accountId]
        )
      ).rows[0];
      if (existing) {
        await db.query(
          `update case_reviews set summary = $2, file_id = coalesce($3, file_id), status = 'submitted', updated_at = now() where id = $1`,
          [existing.id, summary, fileId]
        );
        return { id: existing.id, status: "submitted" };
      }
      const created = await db.query<{ id: string }>(
        `insert into case_reviews (case_id, trainee_account_id, summary, file_id, status) values ($1,$2,$3,$4,'submitted') returning id`,
        [row.id, auth.accountId, summary, fileId]
      );
      return { id: created.rows[0]!.id, status: "submitted" };
    });
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
}

/** An advocate accepts or declines a matter the team offered. */
export async function respondToAssignment(auth: Auth, ref: string, status: "accepted" | "declined") {
  if (auth.role !== "advocate") throw forbidden("Only an advocate can accept or decline a matter");
  const { row, viewer, allotment } = await openCase(auth, ref);
  if (viewer !== "advocate") throw notFoundError("Case not found");
  if (allotment !== "offered") throw conflict("already_answered", "This matter has already been answered");
  await transaction(auth.accountId, async (db) => {
    await db.query(
      `update case_assignments set status = $3, responded_at = now(), ended_at = case when $3 = 'declined' then now() else ended_at end
       where case_id = $1 and account_id = $2 and role = 'advocate' and status = 'offered'`,
      [row.id, auth.accountId, status]
    );
    if (status === "declined" && row.status === "Advocate assigned") {
      await db.query("update cases set status = 'Under review' where id = $1", [row.id]);
    }
  });
  return { status };
}
