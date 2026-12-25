import type { Db } from "../config/db";
import { OPEN_VISIT_STATUSES } from "../config/visit";
import { visitExpired, visitStatusChangeAllowed, type VisitActor, type VisitStatus } from "../rules/visit";
import { conflict, notFoundError } from "../utils/errors";
import { notify } from "./notification.service";

/** Every change of a visit's status happens here, on a locked row, inside the caller's transaction. */

export type LockedVisit = {
  id: string;
  case_id: string | null;
  status: VisitStatus;
  slot_start: Date | null;
  volunteer_account_id: string | null;
  code_verified_at: Date | null;
  family_id: string;
};

const LOCKED = `select v.id, v.case_id, v.status, v.slot_start, v.volunteer_account_id, v.code_verified_at,
    coalesce(c.client_account_id, v.family_account_id) as family_id
  from visits v left join cases c on c.id = v.case_id`;

export async function lockVisit(db: Db, visitId: string) {
  const { rows } = await db.query<LockedVisit>(`${LOCKED} where v.id = $1 for update of v`, [visitId]);
  if (!rows[0]) throw notFoundError("Visit not found");
  return rows[0];
}

async function lockCaseVisit(db: Db, caseId: string) {
  const { rows } = await db.query<LockedVisit>(`${LOCKED} where v.case_id = $1 and v.status = any($2::text[]) for update of v`, [
    caseId,
    OPEN_VISIT_STATUSES,
  ]);
  return rows[0] ?? null;
}

export function assertChange(visit: LockedVisit, to: VisitStatus, actor: VisitActor) {
  if (!visitStatusChangeAllowed(visit.status, to, actor)) throw conflict("visit_locked", "This visit has moved on. Please look again");
}

const tell = (db: Db, accountId: string, visit: LockedVisit, title: string, message: string, whatsapp = false) =>
  notify(db, { accountId, caseId: visit.case_id, type: "general", title, message, whatsapp });

const clearLive = (db: Db, visitId: string) => db.query("delete from visit_live where visit_id = $1", [visitId]);

/** One Seva Sathi is confirmed. Everyone else who offered is not chosen. */
export async function acceptVisit(db: Db, visit: LockedVisit, accountId: string) {
  await db.query(
    `insert into visit_requests (visit_id, account_id, status) values ($1, $2, 'chosen')
     on conflict (visit_id, account_id) do update set status = 'chosen', note = null`,
    [visit.id, accountId]
  );
  await db.query(
    "update visit_requests set status = 'not_chosen' where visit_id = $1 and account_id <> $2 and status in ('asked','chosen')",
    [visit.id, accountId]
  );
  await db.query(
    `update visits set status = 'Accepted', volunteer_account_id = $2, accepted_at = now(), started_at = null, hold_reason = null,
       distance_km = (select distance_km from visit_requests where visit_id = $1 and account_id = $2)
     where id = $1`,
    [visit.id, accountId]
  );
  await clearLive(db, visit.id);
  if (visit.volunteer_account_id && visit.volunteer_account_id !== accountId) await tellReplaced(db, visit);
  await tell(db, visit.family_id, visit, "Seva Sathi chosen", "A Seva Sathi will visit you at the time you chose. आपके चुने हुए समय पर सेवा साथी घर आएँगे।", true);
  await tell(db, accountId, visit, "Visit confirmed", "The team has confirmed you for a home visit. Please open the app. टीम ने आपको घर की मुलाकात के लिए पक्का किया है। कृपया ऐप खोलें।", true);
}

const tellReplaced = (db: Db, visit: LockedVisit) =>
  tell(db, visit.volunteer_account_id!, visit, "Visit changed", "You no longer need to go for this home visit. अब आपको इस मुलाकात के लिए नहीं जाना है।", true);

/** Back to looking for someone. Those who had also offered are asked again. */
export async function releaseVisit(db: Db, visit: LockedVisit) {
  await db.query(
    `update visit_requests set status = case when status = 'chosen' then 'withdrawn' else 'asked' end
     where visit_id = $1 and status in ('chosen','not_chosen')`,
    [visit.id]
  );
  await db.query(
    `update visits set status = 'Open', volunteer_account_id = null, accepted_at = null, started_at = null,
       distance_km = null, hold_reason = null where id = $1`,
    [visit.id]
  );
  await clearLive(db, visit.id);
  await tell(db, visit.family_id, visit, "Looking for another Seva Sathi", "We are looking for another Seva Sathi for your visit. आपकी मुलाकात के लिए दूसरे सेवा साथी खोज रहे हैं।");
}

export async function holdVisit(db: Db, visit: LockedVisit, reason: string) {
  // A visit that starts again needs a new code.
  await db.query(
    "update visits set status = 'On hold', hold_reason = $2, started_at = null, code_verified_at = null where id = $1",
    [visit.id, reason]
  );
  await clearLive(db, visit.id);
  await tell(db, visit.family_id, visit, "Visit on hold", "Your home visit is on hold for now. आपकी मुलाकात अभी रोकी गई है।");
  if (visit.volunteer_account_id)
    await tell(db, visit.volunteer_account_id, visit, "Visit on hold", "The home visit is on hold. Please do not go now. मुलाकात अभी रोकी गई है। कृपया अभी न जाएँ।", true);
}

export async function resumeVisit(db: Db, visit: LockedVisit) {
  const status = visit.volunteer_account_id ? "Accepted" : "Open";
  await db.query("update visits set status = $2, hold_reason = null where id = $1", [visit.id, status]);
  const text = "The home visit will go ahead. Please check the time in the app. मुलाकात अब होगी। समय ऐप में देखें।";
  await tell(db, visit.family_id, visit, "Visit going ahead", text);
  if (visit.volunteer_account_id) await tell(db, visit.volunteer_account_id, visit, "Visit going ahead", text, true);
}

export async function cancelVisitIn(db: Db, visit: LockedVisit, reason: string, by: VisitActor) {
  await db.query("update visits set status = 'Cancelled', note = $2 where id = $1", [visit.id, reason]);
  await db.query("update visit_requests set status = 'not_chosen' where visit_id = $1 and status = 'asked'", [visit.id]);
  await clearLive(db, visit.id);
  if (by !== "family") await tell(db, visit.family_id, visit, "Visit cancelled", "Your home visit was cancelled. आपकी मुलाकात रद्द हो गई है।");
  if (visit.volunteer_account_id)
    await tell(db, visit.volunteer_account_id, visit, "Visit cancelled", "The home visit was cancelled. Please do not go. मुलाकात रद्द हो गई है। कृपया न जाएँ।", true);
}

/** The team changed the matter's Seva Sathi, so its open visit follows. */
export async function followCaseVolunteer(db: Db, caseId: string, accountId: string | null) {
  const visit = await lockCaseVisit(db, caseId);
  if (!visit || visit.volunteer_account_id === accountId || visitExpired(visit.status, visit.slot_start, new Date())) return;
  if (visit.status === "Arrived") throw conflict("visit_started", "The Seva Sathi is at the family's home. Put the visit on hold first");
  if (visit.status === "On hold") {
    await db.query("update visits set volunteer_account_id = $2 where id = $1", [visit.id, accountId]);
    return;
  }
  if (accountId) return acceptVisit(db, visit, accountId);
  await tellReplaced(db, visit);
  await releaseVisit(db, visit);
}

/** A closed matter needs no visit. */
export async function cancelCaseVisit(db: Db, caseId: string) {
  const visit = await lockCaseVisit(db, caseId);
  if (visit) await cancelVisitIn(db, visit, "Matter closed", "staff");
}

/** A Seva Sathi who is rejected or suspended loses their visits at once. */
export async function releaseVisitsOf(db: Db, accountId: string) {
  const { rows } = await db.query<LockedVisit>(
    `${LOCKED} where v.volunteer_account_id = $1 and v.status = any($2::text[]) for update of v`,
    [accountId, OPEN_VISIT_STATUSES]
  );
  for (const visit of rows) {
    if (visit.status === "Accepted" || visit.status === "On the way") {
      await releaseVisit(db, visit);
      continue;
    }
    const alone = { ...visit, volunteer_account_id: null };
    if (visit.status === "Arrived") await holdVisit(db, alone, "The Seva Sathi is no longer approved");
    await db.query("update visits set volunteer_account_id = null where id = $1", [visit.id]);
  }
}

/**
 * The family registered the matter during a visit they had asked for first. The visit now belongs to that matter,
 * and so does the Seva Sathi at the door.
 */
export async function linkEarlyVisit(db: Db, familyId: string, caseId: string) {
  const { rows } = await db.query<LockedVisit>(
    `${LOCKED} where v.family_account_id = $1 and v.case_id is null and v.status = 'Arrived' and v.code_verified_at is not null
     for update of v`,
    [familyId]
  );
  const visit = rows[0];
  if (!visit) return;
  await db.query("update visits set case_id = $2 where id = $1", [visit.id, caseId]);
  if (visit.volunteer_account_id) {
    await db.query(
      `insert into case_assignments (case_id, account_id, role, status, share_contact) values ($1, $2, 'volunteer', 'accepted', false)`,
      [caseId, visit.volunteer_account_id]
    );
  }
}
