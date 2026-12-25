import { one, transaction, type Db } from "../config/db";
import { conflict, notFoundError } from "../utils/errors";
import { listCases } from "./admin.service";
import { notify } from "./notification.service";
import { followCaseVolunteer } from "./visit-state.service";

export type Assignment = { advocateId?: string | null; volunteerId?: string | null; traineeId?: string | null; shareContact?: boolean };

/**
 * The one place where a matter is given to a member. The caller owns the transaction.
 * `forVisit`: chosen for a home visit, so the number stays hidden and the visit's own message is enough.
 */
export async function assignIn(db: Db, staffId: string, caseId: string, input: Assignment, forVisit = false) {
  const { rows } = await db.query(
    `select c.*, d.name as district, t.is_sensitive from cases c join districts d on d.id = c.district_id
     join case_types t on t.code = c.case_type where c.id = $1 for update of c`,
    [caseId]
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
    const share = role === "advocate" ? !!input.shareContact : role === "volunteer" ? !forVisit && (!c.is_sensitive || !!input.shareContact) : false;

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
    if (!forVisit) {
      await notify(db, {
        accountId: id,
        caseId: c.id,
        type: "general",
        title: "New matter for you",
        message: `${c.case_code} (${c.case_type}, ${c.district}) has been shared with you. Please open the app.`,
        whatsapp: true,
      });
    }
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
  if (input.volunteerId !== undefined) await followCaseVolunteer(db, c.id, input.volunteerId);
}

export async function assign(staffId: string, ref: string, input: Assignment) {
  const found = await one<{ id: string }>(
    "select id from cases where (id::text = $1 or upper(case_code) = upper($1)) and deleted_at is null",
    [ref]
  );
  if (!found) throw notFoundError("Case not found");
  await transaction(staffId, (db) => assignIn(db, staffId, found.id, input));
  return (await listCases({ page: 1, limit: 1, id: found.id }))[0];
}
