import { one, query, transaction, type Db } from "../config/db";
import { documentKindsFor, familyStatusMessage, needsAgreement, summaryHasPhone } from "../rules/team";
import { AppError, conflict, invalid, notFoundError } from "../utils/errors";
import { detectFileType, safeFileName } from "../utils/fileType";
import { newCode } from "../utils/crypto";
import { caseDetail, createCase, type NewCase } from "./case.service";
import { resolvePlace } from "./location.service";
import { notify } from "./notification.service";
import type { Auth } from "./session.service";
import { readFile, removeFiles, saveFileRow, uploadFiles } from "./storage.service";
import { findAccounts, getUser, upsertPerson } from "./user.service";

const REAL = "not c.is_test and c.deleted_at is null";

export async function stats() {
  const totals = await one(
    `select
       (select count(*) from cases c where ${REAL}) as cases,
       count(*) filter (where a.role = 'client') as families,
       count(*) filter (where a.role <> 'staff') as registrations,
       count(*) filter (where a.role = 'advocate') as advocates,
       count(*) filter (where a.role = 'volunteer') as volunteers,
       count(*) filter (where a.role = 'trainee') as trainees,
       count(*) filter (where a.approval = 'pending') as "pendingApprovals",
       (select count(*) from cases c where ${REAL} and c.status = 'New') as "newCases",
       (select count(*) from cases c where ${REAL} and c.status not in ('Closed','Declined')
          and not exists (select 1 from case_assignments a where a.case_id = c.id and a.role = 'volunteer' and a.status in ('offered','accepted'))) as "casesWithoutSathi",
       (select count(*) from leads l where l.deleted_at is null and l.status = 'new') as "newLeads",
       (select count(*) from leads l where l.deleted_at is null and l.next_follow_up <= (now() at time zone 'Asia/Kolkata')::date
          and l.status not in ('closed','declined','registered')) as "followUpsDue",
       (select count(*) from payments p where p.status = 'pending') as "pendingPayments",
       (select count(*) from notifications n join accounts a on a.id = n.account_id join people p on p.id = a.person_id
          where n.channel = 'whatsapp' and n.status = 'queued' and not p.do_not_contact) as "queuedMessages"
     from accounts a join people p on p.id = a.person_id
     where a.deleted_at is null and p.deleted_at is null and not p.is_test`
  );
  const byStatus = await query(`select status, count(*) as total from cases c where ${REAL} group by 1 order by 2 desc`);
  const bySource = await query(`select coalesce(source, 'direct') as source, count(*) as total from cases c where ${REAL} group by 1 order by 2 desc`);
  const districts = await query(
    `with x as (
       select c.district_id, 'cases' as k from cases c where ${REAL}
       union all
       select p.district_id, a.role from accounts a join people p on p.id = a.person_id
       where a.deleted_at is null and p.deleted_at is null and not p.is_test and p.district_id is not null and a.role <> 'staff')
     select s.name as state, d.name as district,
       count(*) filter (where k = 'cases') as cases, count(*) filter (where k = 'client') as families,
       count(*) filter (where k = 'advocate') as advocates, count(*) filter (where k = 'volunteer') as volunteers,
       count(*) filter (where k = 'trainee') as trainees
     from x join districts d on d.id = x.district_id join states s on s.code = d.state_code
     group by 1, 2 order by count(*) desc, 1, 2`
  );
  const months = await query(
    `with x as (
       select to_char(c.created_at at time zone 'Asia/Kolkata', 'YYYY-MM') as month, 1 as cases, 0 as users from cases c where ${REAL}
       union all
       select to_char(a.created_at at time zone 'Asia/Kolkata', 'YYYY-MM'), 0, 1 from accounts a join people p on p.id = a.person_id
       where a.deleted_at is null and not p.is_test and a.role <> 'staff')
     select month, sum(cases)::int as cases, sum(users)::int as users from x group by 1 order by 1 desc limit 12`
  );
  const traffic = await query(`select source, event, sum(total)::int as total from traffic_daily group by 1, 2 order by 1, 2`);
  return { totals, byStatus, bySource, districts, months: months.reverse(), traffic };
}

export type Page = { page: number; limit: number };
const offset = (p: Page) => (p.page - 1) * p.limit;

export async function listCases(filter: Page & { id?: string; status?: string; districtId?: number; unassigned?: boolean; q?: string; state?: string; district?: string; missing?: string }) {
  return query(
    `select c.id, c.case_code as "caseId", c.case_type as "caseType", c.status, c.contact_name as "clientName",
            c.contact_phone as "clientPhone", c.person_concerned as "personConcerned", d.id as "districtId", d.name as district,
            s.name as state, c.police_station_text as "policeStation", c.fir_number as "firNumber", c.sections_text as sections,
            c.description, c.source, c.team_note as "teamNote", c.is_test as "isTest", c.created_at as created,
            (select json_object_agg(a.role, json_build_object('id', x.id, 'name', p.full_name, 'phone', p.phone, 'shareContact', a.share_contact))
             from case_assignments a join accounts x on x.id = a.account_id join people p on p.id = x.person_id
             where a.case_id = c.id and a.status in ('offered','accepted')) as assigned,
            count(*) over () as "totalCount"
     from cases c join districts d on d.id = c.district_id join states s on s.code = d.state_code
     where c.deleted_at is null
       and ($1::text is null or c.status = $1)
       and ($2::int is null or c.district_id = $2)
       and (not $3::boolean or not exists (select 1 from case_assignments a where a.case_id = c.id and a.status in ('offered','accepted')))
       and ($4::text is null or c.case_code ilike '%' || $4 || '%' or c.contact_name ilike '%' || $4 || '%' or c.contact_phone like '%' || $4 || '%')
       and ($7::uuid is null or c.id = $7)
       and ($8::text is null or lower(s.name) = lower($8))
       and ($9::text is null or lower(d.name) = lower($9))
       and ($10::text is null or not exists (select 1 from case_assignments a where a.case_id = c.id and a.role = $10 and a.status in ('offered','accepted')))
     order by c.created_at desc, c.id limit $5 offset $6`,
    [filter.status ?? null, filter.districtId ?? null, !!filter.unassigned, filter.q ?? null, filter.limit, offset(filter), filter.id ?? null, filter.state ?? null, filter.district ?? null, filter.missing ?? null]
  );
}

export async function listMembers(filter: Page & { role?: string; approval?: string; districtId?: number; q?: string; state?: string; district?: string; sort?: string }) {
  return query(
    `select a.id, a.user_code as code, a.role, a.approval, p.full_name as name, p.phone, d.name as district, s.name as state,
            a.team_note as "teamNote", a.created_at as created,
            (select count(*) from case_assignments x join cases c on c.id = x.case_id
              where x.account_id = a.id and x.status in ('offered','accepted')
                and c.deleted_at is null and c.status not in ('Closed','Declined')) as "activeCases",
            exists (select 1 from id_documents i where i.account_id = a.id and i.status <> 'rejected') as "hasId",
            case
              when not exists (select 1 from id_documents i where i.account_id = a.id and i.file_id is not null) then 'missing'
              when exists (select 1 from id_documents i where i.account_id = a.id and i.status = 'accepted') then 'accepted'
              when exists (select 1 from id_documents i where i.account_id = a.id and i.status = 'pending') then 'waiting'
              else 'rejected'
            end as "idStatus",
            count(*) over () as "totalCount"
     from accounts a join people p on p.id = a.person_id
     left join districts d on d.id = p.district_id left join states s on s.code = coalesce(d.state_code, p.state_code)
     where a.deleted_at is null and p.deleted_at is null and a.role in ('advocate','volunteer','trainee')
       and ($1::text is null or a.role = $1) and ($2::text is null or a.approval = $2) and ($3::int is null or p.district_id = $3)
       and ($4::text is null or p.full_name ilike '%' || $4 || '%' or p.phone like '%' || $4 || '%')
       and ($7::text is null or lower(s.name) = lower($7))
       and ($8::text is null or lower(d.name) = lower($8))
     order by case when $9 = 'fewest_cases' then (select count(*) from case_assignments x join cases c on c.id = x.case_id
              where x.account_id = a.id and x.status in ('offered','accepted') and c.deleted_at is null and c.status not in ('Closed','Declined')) end,
              a.created_at desc, a.id
     limit $5 offset $6`,
    [filter.role ?? null, filter.approval ?? null, filter.districtId ?? null, filter.q ?? null, filter.limit, offset(filter), filter.state ?? null, filter.district ?? null, filter.sort ?? "newest"]
  );
}

export async function getMember(id: string) {
  const user = await getUser(id);
  if (!user || user.role === "staff") throw notFoundError("Member not found");
  const extra = await one<{ team_note: string | null; created_at: Date }>(
    "select team_note, created_at from accounts where id = $1 and deleted_at is null",
    [id]
  );
  if (!extra) throw notFoundError("Member not found");
  const profile = await memberProfile(id, user.role);
  const documents = await query<{
    id: string;
    kind: string;
    status: string;
    fileId: string | null;
    fileName: string | null;
    fileType: string | null;
    receivedNote: string | null;
    createdAt: Date;
  }>(
    `select i.id, i.kind, i.status, i.file_id as "fileId", f.file_name as "fileName", f.mime_type as "fileType",
            i.received_note as "receivedNote", i.created_at as "createdAt"
     from id_documents i left join files f on f.id = i.file_id
     where i.account_id = $1 order by i.created_at desc, i.id`,
    [id]
  );
  await fillMissingIdTypes(documents);
  const consents = await query(
    `select kind, version, agreed_at as "agreedAt" from consents where account_id = $1 order by agreed_at, kind`,
    [id]
  );
  const openCases = await query(
    `select c.id, c.case_code as "caseId", d.name as district, s.name as state, c.status
     from case_assignments a join cases c on c.id = a.case_id
     join districts d on d.id = c.district_id join states s on s.code = d.state_code
     where a.account_id = $1 and a.status in ('offered','accepted')
       and c.deleted_at is null and c.status not in ('Closed','Declined')
     order by c.created_at desc, c.id`,
    [id]
  );
  return {
    user: { ...user, teamNote: extra.team_note, createdAt: extra.created_at },
    profile,
    documents,
    consents,
    openCases,
  };
}

/** Old Sheet copies have a file with no type. Read it once, save the type, and leave the row if that fails. */
async function fillMissingIdTypes(
  documents: { fileId: string | null; fileName: string | null; fileType: string | null }[]
) {
  for (const doc of documents) {
    if (!doc.fileId || doc.fileType) continue;
    try {
      const file = await one<{ storage: string; storage_key: string; file_name: string }>(
        "select storage, storage_key, file_name from files where id = $1 and deleted_at is null",
        [doc.fileId]
      );
      if (!file) continue;
      const type = detectFileType(await readFile(file.storage, file.storage_key));
      if (!type) {
        console.error("Could not tell the type of an ID file");
        continue;
      }
      const fileName = safeFileName(file.file_name, type.ext);
      await query("update files set mime_type = $2, file_name = $3 where id = $1 and mime_type is null", [
        doc.fileId,
        type.mime,
        fileName,
      ]);
      doc.fileType = type.mime;
      doc.fileName = fileName;
    } catch {
      console.error("Could not read an ID file to find its type");
    }
  }
}

async function memberProfile(id: string, role: string) {
  if (role === "advocate") {
    return one(
      `select bar_council_state as "barCouncilState", enrollment_no as "enrollmentNo", batch_year as "batchYear",
              designation, practice_areas as "practiceAreas", courts, max_open_cases as "maxOpenCases"
       from advocate_profiles where account_id = $1`,
      [id]
    );
  }
  if (role === "volunteer") {
    return one(
      `select occupation, hours_per_week as "hoursPerWeek", skills, upi_id as "upiId",
              home_lat as "homeLat", home_lng as "homeLng", is_district_head as "isDistrictHead"
       from volunteer_profiles where account_id = $1`,
      [id]
    );
  }
  if (role === "trainee") {
    return one(
      `select college, course, graduation_year as "graduationYear" from trainee_profiles where account_id = $1`,
      [id]
    );
  }
  return null;
}

export async function addMemberDocument(staffId: string, id: string, kind: string, file: Express.Multer.File | undefined) {
  if (!file) throw invalid("Add a photo of the ID card", "idcard");
  const member = await one<{ role: string; phone: string }>(
    `select a.role, p.phone from accounts a join people p on p.id = a.person_id
     where a.id = $1 and a.role in ('advocate','volunteer','trainee') and a.deleted_at is null and p.deleted_at is null`,
    [id]
  );
  if (!member) throw notFoundError("Member not found");
  if (!documentKindsFor(member.role).includes(kind)) throw invalid("This document does not fit this role");
  const stored = await uploadFiles([file], "id-documents", `${member.role} - ${member.phone}`);
  try {
    await transaction(staffId, async (db) => {
      const locked = await db.query(
        "select 1 from accounts where id = $1 and deleted_at is null for update",
        [id]
      );
      if (!locked.rowCount) throw notFoundError("Member not found");
      const fileId = await saveFileRow(db, stored[0]!, staffId);
      await db.query("insert into id_documents (account_id, kind, file_id) values ($1, $2, $3)", [id, kind, fileId]);
    });
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
  return getMember(id);
}

export async function staffCaseDetail(auth: Auth, ref: string) {
  const detail = await caseDetail(auth, ref);
  const extra = await one<{
    relation: string | null;
    in_custody: boolean | null;
    jail_name: string | null;
    guardian_name: string | null;
    alt_phone: string | null;
    court_level: string | null;
    close_reason: string | null;
    is_test: boolean;
    is_sensitive: boolean;
  }>(
    `select c.relation, c.in_custody, c.jail_name, c.guardian_name, c.alt_phone, c.court_level, c.close_reason, c.is_test,
            t.is_sensitive
     from cases c join case_types t on t.code = c.case_type
     where c.id = $1`,
    [detail.caseInfo.id]
  );
  const holders = await query(
    `select a.role, a.status, a.share_contact as "shareContact", a.assigned_at as "assignedAt", a.ended_at as "endedAt",
            x.id, p.full_name as name, p.phone
     from case_assignments a join accounts x on x.id = a.account_id join people p on p.id = x.person_id
     where a.case_id = $1
     order by a.assigned_at desc, a.id`,
    [detail.caseInfo.id]
  );
  const current: Record<string, (typeof holders)[number] | null> = { advocate: null, volunteer: null, trainee: null };
  const past = [];
  for (const row of holders) {
    if ((row.status === "offered" || row.status === "accepted") && !current[row.role]) current[row.role] = row;
    else past.push(row);
  }
  const review = await one(
    `select r.id, r.summary, r.status, r.note, r.created_at as "createdAt", r.updated_at as "updatedAt",
            f.id as "fileId", f.file_name as "fileName", f.mime_type as "fileType"
     from case_reviews r left join files f on f.id = r.file_id
     where r.case_id = $1 order by r.updated_at desc, r.id desc limit 1`,
    [detail.caseInfo.id]
  );
  return {
    ...detail,
    caseInfo: {
      ...detail.caseInfo,
      relation: extra?.relation ?? null,
      inCustody: extra?.in_custody ?? null,
      jailName: extra?.jail_name ?? null,
      guardianName: extra?.guardian_name ?? null,
      alternatePhone: extra?.alt_phone ?? null,
      courtLevel: extra?.court_level ?? null,
      closeReason: extra?.close_reason ?? null,
      isTest: extra?.is_test ?? false,
      sensitive: extra?.is_sensitive ?? true,
    },
    holders: current,
    pastHolders: past,
    review,
  };
}

export async function checkReview(staffId: string, id: string, status: "checked" | "returned", note?: string) {
  if (status === "returned" && !note?.trim()) throw invalid("A note is required", "req");
  const row = await transaction(staffId, async (db) => {
    const current = (
      await db.query<{ id: string; status: string; trainee_account_id: string; case_id: string; case_code: string }>(
        `select r.id, r.status, r.trainee_account_id, r.case_id, c.case_code
         from case_reviews r join cases c on c.id = r.case_id
         where r.id = $1 for update of r`,
        [id]
      )
    ).rows[0];
    if (!current) throw notFoundError("Review not found");
    if (current.status !== "submitted") throw conflict("bad_state", "This review is not waiting to be checked");
    const saved = await db.query(
      `update case_reviews set status = $2, note = $3, checked_by = $4, updated_at = now()
       where id = $1 returning id, status, note`,
      [id, status, note?.trim() || null, staffId]
    );
    if (status === "returned") {
      await notify(db, {
        accountId: current.trainee_account_id,
        caseId: current.case_id,
        type: "general",
        title: "Review returned",
        message: `${current.case_code}: ${note!.trim()}`,
      });
    }
    return saved.rows[0];
  });
  return row;
}

export async function setApproval(staffId: string, id: string, approval: "approved" | "pending" | "rejected" | "suspended", note?: string) {
  if ((approval === "rejected" || approval === "suspended") && !note?.trim()) throw invalid("A note is required", "req");
  try {
    await transaction(staffId, async (db) => {
      const current = (
        await db.query<{ role: string; approval: string }>(
          "select role, approval from accounts where id = $1 and role in ('client','advocate','volunteer','trainee') and deleted_at is null for update",
          [id]
        )
      ).rows[0];
      if (!current) throw notFoundError("Member not found");
      if (approval === "approved" && current.approval !== "approved") await assertCanApprove(db, id, current.role);
      await db.query(
        `update accounts set approval = $2, team_note = coalesce($3, team_note),
           approved_by = case when $2 = 'approved' then $4::uuid else approved_by end,
           approved_at = case when $2 = 'approved' then now() else approved_at end
         where id = $1`,
        [id, approval, note ?? null, staffId]
      );
      if (approval === "rejected" || approval === "suspended") {
        const open = await db.query<{ case_id: string }>(
          `update case_assignments set status = 'removed', ended_at = now()
           where account_id = $1 and status in ('offered','accepted') returning case_id`,
          [id]
        );
        if (current.role === "advocate" && open.rowCount) {
          await db.query(
            `update cases set status = 'Under review'
             where id = any($1::uuid[]) and status = 'Advocate assigned' and deleted_at is null`,
            [open.rows.map((row) => row.case_id)]
          );
        }
        await db.query("update id_cards set revoked_at = now() where account_id = $1 and revoked_at is null", [id]);
      }
      if (approval === "suspended") await db.query("delete from sessions where account_id = $1", [id]);
      if (approval === "approved" && current.approval !== "approved") {
        await notify(db, {
          accountId: id,
          caseId: null,
          type: "general",
          title: "Registration confirmed",
          message:
            "Your registration with Rihai Foundation is confirmed. Please open the app. आपका पंजीकरण मंज़ूर हो गया है। कृपया ऐप खोलें।",
          whatsapp: true,
        });
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P0001") {
      const text = (error as Error).message;
      if (text.includes("agreement")) throw conflict("agreement_required", "The Seva Sathi agreement is required before approval");
      throw conflict("id_required", "An accepted ID document is required before approval");
    }
    throw error;
  }
  return getUser(id);
}

async function assertCanApprove(db: Db, id: string, role: string) {
  const kinds = documentKindsFor(role);
  if (!kinds.length) return;
  const doc = await db.query(
    `select 1 from id_documents where account_id = $1 and kind = any($2::text[]) and file_id is not null and status = 'accepted'`,
    [id, kinds]
  );
  if (!doc.rowCount) throw conflict("id_required", "An accepted ID document is required before approval");
  if (needsAgreement(role)) {
    const agreed = await db.query("select 1 from consents where account_id = $1 and kind = 'volunteer_agreement'", [id]);
    if (!agreed.rowCount) throw conflict("agreement_required", "The Seva Sathi agreement is required before approval");
  }
}

export async function reviewDocument(staffId: string, documentId: string, status: "accepted" | "rejected", last4?: string) {
  const row = await transaction(staffId, async (db) => {
    const locked = await db.query<{ id: string; file_id: string | null }>(
      "select id, file_id from id_documents where id = $1 for update",
      [documentId]
    );
    if (!locked.rowCount) return null;
    if (status === "accepted" && !locked.rows[0]!.file_id) throw conflict("id_required", "A file is needed before this ID can be accepted");
    const result = await db.query(
      `update id_documents set status = $2, reviewed_by = $3, reviewed_at = now(), number_last4 = coalesce($4, number_last4)
       where id = $1 returning id, status`,
      [documentId, status, staffId, last4 ?? null]
    );
    return result.rows[0];
  });
  if (!row) throw notFoundError("Document not found");
  return row;
}

export async function issueIdCard(staffId: string, accountId: string) {
  await transaction(staffId, async (db) => {
    const member = await db.query(
      "select 1 from accounts where id = $1 and role = 'volunteer' and approval = 'approved' and deleted_at is null for update",
      [accountId]
    );
    if (!member.rowCount) throw conflict("not_approved", "Only an approved Seva Sathi can be given an ID card");
    await db.query("update id_cards set revoked_at = now() where account_id = $1 and revoked_at is null", [accountId]);
    await db.query(
      `insert into id_cards (account_id, card_no) select $1, 'RF/VOL/' || lpad(n::text, greatest(4, length(n::text)), '0')
       from (select nextval('id_card_serial') as n) s`,
      [accountId]
    );
  });
  return (await getUser(accountId))!.card;
}

export type Assignment = { advocateId?: string | null; volunteerId?: string | null; traineeId?: string | null; shareContact?: boolean };

export async function assign(staffId: string, ref: string, input: Assignment) {
  const found = await one<{ id: string }>(
    "select id from cases where (id::text = $1 or upper(case_code) = upper($1)) and deleted_at is null",
    [ref]
  );
  if (!found) throw notFoundError("Case not found");

  await transaction(staffId, async (db) => {
    const { rows } = await db.query(
      `select c.*, d.name as district, t.is_sensitive from cases c join districts d on d.id = c.district_id
       join case_types t on t.code = c.case_type where c.id = $1 for update of c`,
      [found.id]
    );
    const c = rows[0]!;
    if (c.status === "Closed" || c.status === "Declined") throw conflict("case_closed", "This case is closed");
    const wanted = { advocate: input.advocateId, volunteer: input.volunteerId, trainee: input.traineeId };
    let status: string = c.status;

    for (const role of ["advocate", "volunteer", "trainee"] as const) {
      const id = wanted[role];
      if (id === undefined) continue;
      const current = (
        await db.query<{ id: string; account_id: string }>(
          "select id, account_id from case_assignments where case_id = $1 and role = $2 and status in ('offered','accepted')",
          [c.id, role]
        )
      ).rows[0];
      // Volunteers need the number to visit; on sensitive matters only when the team ticks it. Trainees never get it.
      const share = role === "advocate" ? !!input.shareContact : role === "volunteer" ? !c.is_sensitive || !!input.shareContact : false;

      if (current && current.account_id === id) {
        if (input.shareContact !== undefined && role !== "trainee")
          await db.query("update case_assignments set share_contact = $2 where id = $1", [current.id, share]);
        continue;
      }
      if (current) await db.query("update case_assignments set status = 'removed', ended_at = now() where id = $1", [current.id]);
      if (!id) {
        if (role === "advocate" && status === "Advocate assigned") status = "Under review";
        continue;
      }
      const member = await db.query(
        "select 1 from accounts where id = $1 and role = $2 and approval = 'approved' and deleted_at is null",
        [id, role]
      );
      if (!member.rowCount) throw conflict("not_approved", `That member is not an approved ${role}`);
      if (role === "trainee" && !String(c.trainee_summary ?? "").trim()) throw conflict("summary_required", "Write the intern summary first");
      await db.query(
        "insert into case_assignments (case_id, account_id, role, status, share_contact, assigned_by) values ($1,$2,$3,$4,$5,$6)",
        [c.id, id, role, role === "advocate" ? "offered" : "accepted", share, staffId]
      );
      await notify(db, {
        accountId: id,
        caseId: c.id,
        type: "general",
        title: "New matter for you",
        message: `${c.case_code} (${c.case_type}, ${c.district}) has been shared with you. Please open the app.`,
        whatsapp: true,
      });
      if (role === "advocate") {
        if (status === "New" || status === "Under review") status = "Advocate assigned";
        await notify(db, {
          accountId: c.client_account_id,
          caseId: c.id,
          type: "advocate_appointed",
          title: "Shared with a panel advocate",
          message: `${c.case_code}: your matter has been shared with a panel advocate for discussion. आपका मामला चर्चा के लिए पैनल अधिवक्ता को भेजा गया है।`,
          whatsapp: true,
        });
      }
    }
    if (status !== c.status) await db.query("update cases set status = $2 where id = $1", [c.id, status]);
  });
  return (await listCases({ page: 1, limit: 1, id: found.id }))[0];
}

export type CasePatch = {
  status?: string;
  teamNote?: string;
  traineeSummary?: string;
  courtLevel?: string;
  courtName?: string;
  courtCaseNo?: string;
  cnrNumber?: string;
  closeReason?: string;
  isTest?: boolean;
};

const PATCHABLE: Record<keyof CasePatch, string> = {
  status: "status",
  teamNote: "team_note",
  traineeSummary: "trainee_summary",
  courtLevel: "court_level",
  courtName: "court_name",
  courtCaseNo: "court_case_no",
  cnrNumber: "cnr_number",
  closeReason: "close_reason",
  isTest: "is_test",
};

export async function updateCase(staffId: string, ref: string, patch: CasePatch) {
  const keys = (Object.keys(patch) as (keyof CasePatch)[]).filter((k) => patch[k] !== undefined);
  if (!keys.length) throw invalid("Nothing to change");
  if (patch.status === "Advocate assigned") throw invalid("Only allotment can share a matter for discussion", "req");
  if ((patch.status === "Closed" || patch.status === "Declined") && !patch.closeReason?.trim())
    throw invalid("A close reason is required", "req");
  if (patch.traineeSummary !== undefined && summaryHasPhone(patch.traineeSummary))
    throw invalid("Remove phone numbers from the intern summary", "summary_private");
  return transaction(staffId, async (db) => {
    const before = (
      await db.query("select * from cases where (id::text = $1 or upper(case_code) = upper($1)) and deleted_at is null for update", [ref])
    ).rows[0];
    if (!before) throw notFoundError("Case not found");
    if (patch.traineeSummary !== undefined && !patch.traineeSummary.trim()) {
      const held = await db.query(
        "select 1 from case_assignments where case_id = $1 and role = 'trainee' and status in ('offered','accepted')",
        [before.id]
      );
      if (held.rowCount) throw conflict("summary_required", "Write the intern summary first");
    }
    const sets = keys.map((k, i) => `${PATCHABLE[k]} = $${i + 2}`);
    const { rows } = await db.query(
      `update cases set ${sets.join(", ")} where id = $1
       returning id, case_code as "caseId", status, team_note as "teamNote", trainee_summary as "traineeSummary",
         court_level as "courtLevel", court_name as "courtName", court_case_no as "courtCaseNo", cnr_number as "cnrNumber",
         close_reason as "closeReason", is_test as "isTest"`,
      [before.id, ...keys.map((k) => patch[k])]
    );
    if (patch.status && patch.status !== before.status) {
      await notify(db, {
        accountId: before.client_account_id,
        caseId: before.id,
        type: patch.status === "Under review" ? "case_under_review" : "general",
        title: patch.status === "Under review" ? "Case under review" : "Case status changed",
        message: familyStatusMessage(before.case_code, patch.status),
      });
    }
    return rows[0];
  });
}

/** The team registers a matter for a family that called or messaged. The family can later set a PIN and see it. */
export async function registerForFamily(
  staffId: string,
  input: NewCase & { name: string; phone: string; leadId?: string },
  files: Express.Multer.File[]
) {
  const place = await resolvePlace(input.state, input.district);
  if (!place.districtId) throw invalid("Choose a district from the list");
  if (input.leadId) {
    const lead = await one("select id from leads where id = $1 and deleted_at is null", [input.leadId]);
    if (!lead) throw notFoundError("Enquiry not found");
  }
  const existing = (await findAccounts(input.phone)).find((a) => a.role === "client");
  if (existing?.approval === "suspended") throw new AppError(409, "suspended", "This family's account is suspended");
  const accountId =
    existing?.id ??
    (await transaction(staffId, async (db) => {
      const known = await db.query<{ id: string }>("select id from people where phone = $1", [input.phone]);
      const personId = known.rows[0]
        ? known.rows[0].id
        : await upsertPerson(db, {
            phone: input.phone,
            name: input.name,
            districtId: place.districtId,
            districtOther: null,
            stateCode: place.stateCode,
          });
      if (known.rows[0]) await db.query("update people set deleted_at = null where id = $1 and deleted_at is not null", [personId]);
      const { rows } = await db.query<{ id: string }>(
        `insert into accounts (person_id, role, user_code, approval, source) values ($1, 'client', $2, 'not_needed', $3)
         on conflict (person_id, role) do update set deleted_at = null returning id`,
        [personId, newCode("A"), input.source || "team"]
      );
      return rows[0]!.id;
    }));
  return createCase(accountId, input, files, staffId, input.leadId);
}

const LEAD_SELECT = `select l.id, l.lead_no as "leadNo", l.channel, l.wants, l.full_name as name, l.phone, l.email, l.message, l.page,
            coalesce(d.name, l.district_text) as district, coalesce(s.name, l.state_text) as state, l.status, l.decline_reason as "declineReason",
            l.next_follow_up as "nextFollowUp", l.created_at as created`;

export async function listLeads(filter: Page & { status?: string; wants?: string; q?: string; state?: string; district?: string; due?: boolean }) {
  return query(
    `${LEAD_SELECT}, count(*) over () as "totalCount"
     from leads l
     left join districts d on d.id = l.district_id
     left join states s on s.code = d.state_code
     where l.deleted_at is null and ($1::text is null or l.status = $1) and ($2::text is null or l.wants = $2)
       and ($3::text is null or l.full_name ilike '%' || $3 || '%' or l.phone like '%' || $3 || '%')
       and ($6::text is null or lower(coalesce(s.name, l.state_text)) = lower($6))
       and ($7::text is null or lower(coalesce(d.name, l.district_text)) = lower($7))
       and (not $8::boolean or (l.next_follow_up is not null and l.next_follow_up <= (now() at time zone 'Asia/Kolkata')::date
            and l.status not in ('closed','declined','registered')))
     order by l.created_at desc, l.id limit $4 offset $5`,
    [filter.status ?? null, filter.wants ?? null, filter.q ?? null, filter.limit, offset(filter), filter.state ?? null, filter.district ?? null, !!filter.due]
  );
}

export async function getLead(id: string) {
  const row = await one(
    `${LEAD_SELECT}
     from leads l
     left join districts d on d.id = l.district_id
     left join states s on s.code = d.state_code
     where l.id = $1 and l.deleted_at is null`,
    [id]
  );
  if (!row) throw notFoundError("Enquiry not found");
  return row;
}

export async function createLead(
  staffId: string,
  input: { channel: string; wants: string; name?: string; phone?: string; message?: string; state?: string; district?: string }
) {
  let districtId: number | null = null;
  let stateText = input.state?.trim() || null;
  let districtText = input.district?.trim() || null;
  if (input.state && input.district) {
    const place = await resolvePlace(input.state, input.district);
    districtId = place.districtId;
    stateText = input.state.trim();
    districtText = input.district.trim();
  }
  return transaction(staffId, async (db) => {
    const { rows } = await db.query(
      `insert into leads (channel, wants, full_name, phone, message, district_id, state_text, district_text, handled_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       returning id, lead_no as "leadNo", channel, wants, full_name as name, phone, message, status,
                 state_text as state, district_text as district, created_at as created`,
      [input.channel, input.wants, input.name ?? null, input.phone ?? null, input.message ?? null, districtId, stateText, districtText, staffId]
    );
    return rows[0];
  });
}

export async function updateLead(
  staffId: string,
  id: string,
  patch: { status?: string; declineReason?: string; nextFollowUp?: string | null }
) {
  if (patch.status === "declined" && !patch.declineReason?.trim()) throw invalid("A reason is required", "req");
  const row = await transaction(staffId, async (db) => {
    const locked = await db.query("select id from leads where id = $1 and deleted_at is null for update", [id]);
    if (!locked.rowCount) return null;
    const result = await db.query(
      `update leads set status = coalesce($2, status), decline_reason = coalesce($3, decline_reason),
         next_follow_up = case when $4::boolean then $5::date else next_follow_up end, handled_by = $6
       where id = $1
       returning id, status, decline_reason as "declineReason", next_follow_up as "nextFollowUp"`,
      [id, patch.status ?? null, patch.declineReason ?? null, patch.nextFollowUp !== undefined, patch.nextFollowUp ?? null, staffId]
    );
    return result.rows[0];
  });
  if (!row) throw notFoundError("Enquiry not found");
  return row;
}

export async function listOutbox(filter: Page & { status: "queued" | "sent" | "failed" }) {
  return query(
    `select n.id, n.to_name as name, n.to_phone as phone, n.message, n.whatsapp_link as "whatsappLink", n.status,
            n.created_at as created, n.sent_at as "sentAt", count(*) over () as "totalCount"
     from notifications n
     left join accounts a on a.id = n.account_id
     left join people p on p.id = a.person_id
     where n.channel = 'whatsapp' and n.status = $1
       and (p.id is null or not p.do_not_contact)
     order by n.created_at desc, n.id limit $2 offset $3`,
    [filter.status, filter.limit, offset(filter)]
  );
}

export async function markSent(staffId: string, id: string) {
  return markOutbox(staffId, id, "sent");
}

export async function markFailed(staffId: string, id: string) {
  return markOutbox(staffId, id, "failed");
}

async function markOutbox(staffId: string, id: string, status: "sent" | "failed") {
  const row = await transaction(staffId, async (db) => {
    const result = await db.query(
      `update notifications set status = $2, sent_at = case when $2 = 'sent' then coalesce(sent_at, now()) else sent_at end
       where id = $1 and channel = 'whatsapp' and status = 'queued' returning id, status`,
      [id, status]
    );
    return result.rows[0];
  });
  if (!row) throw notFoundError("Message not found");
  return row;
}
