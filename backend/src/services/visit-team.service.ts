import { one, query, transaction, type Db } from "../config/db";
import { canChooseSathi, distanceKm, shownKm, visitExpired, type VisitStatus } from "../rules/visit";
import { conflict, notFoundError } from "../utils/errors";
import type { Page } from "./admin.service";
import { assignIn } from "./assignment.service";
import { acceptVisit, assertChange, cancelVisitIn, holdVisit, lockVisit, resumeVisit, type LockedVisit } from "./visit-state.service";

export type VisitListView = "waiting" | "confirmed" | "missed" | "hold" | "help" | "done";

const VIEWS: Record<VisitListView, { where: string; order: string }> = {
  waiting: { where: "v.status = 'Open' and v.slot_start > now()", order: "v.slot_start" },
  confirmed: { where: "v.status in ('Accepted','On the way','Arrived')", order: "v.slot_start" },
  missed: { where: "v.status = 'Open' and v.slot_start <= now()", order: "v.slot_start desc" },
  hold: { where: "v.status = 'On hold'", order: "v.slot_start" },
  done: { where: "v.status = 'Done'", order: "v.done_at desc" },
  help: { where: "exists (select 1 from visit_alerts h where h.visit_id = v.id and h.handled_at is null)", order: "v.slot_start" },
};

const FROM = `from visits v
  left join cases c on c.id = v.case_id
  left join case_types t on t.code = c.case_type
  join accounts fa on fa.id = coalesce(c.client_account_id, v.family_account_id)
  join people fp on fp.id = fa.person_id
  left join districts d on d.id = coalesce(c.district_id, fp.district_id)
  left join states s on s.code = d.state_code
  left join accounts va on va.id = v.volunteer_account_id
  left join people vp on vp.id = va.person_id`;

const ROW = `v.id, c.case_code as "caseId", v.status, v.slot_start as "slotStart", v.slot_end as "slotEnd",
  v.area, d.name as district, s.name as state, coalesce(t.is_sensitive, false) as sensitive, vp.full_name as "sathiName",
  (select count(*) from visit_requests r where r.visit_id = v.id and r.status = 'asked') as offers`;

export function listVisits(filter: Page & { view: VisitListView }) {
  const view = VIEWS[filter.view];
  return query(
    `select ${ROW}, count(*) over () as "totalCount" ${FROM}
     where ${view.where} and c.deleted_at is null
     order by ${view.order}, v.id limit $1 offset $2`,
    [filter.limit, (filter.page - 1) * filter.limit]
  );
}

export async function visitDetail(id: string) {
  const visit = await one<{ status: VisitStatus; slotStart: Date | null }>(
    `select ${ROW}, c.id as "caseRef", v.address, v.landmark, coalesce(c.contact_name, fp.full_name) as "familyName",
            coalesce(c.contact_phone, fp.phone) as "familyPhone", v.volunteer_account_id as "sathiId", vp.phone as "sathiPhone",
            v.distance_km as "distanceKm", v.accepted_at as "acceptedAt", v.started_at as "startedAt",
            v.arrived_distance_m as "arrivedDistanceM", v.code_verified_at as "codeVerifiedAt", v.done_at as "doneAt", v.docs_count as "papers",
            v.arrival_note as "arrivalNote", v.hold_reason as "holdReason", v.note, v.created_at as created
     ${FROM} where v.id = $1 and c.deleted_at is null`,
    [id]
  );
  if (!visit) throw notFoundError("Visit not found");
  const offers = await query(
    `select r.account_id as id, p.full_name as name, p.phone, d.name as district, r.distance_km as km, r.created_at as "offeredAt",
            (select count(*) from case_assignments x join cases c on c.id = x.case_id
              where x.account_id = r.account_id and x.status in ('offered','accepted')
                and c.deleted_at is null and c.status not in ('Closed','Declined')) as "openCases"
     from visit_requests r join accounts a on a.id = r.account_id join people p on p.id = a.person_id
     left join districts d on d.id = p.district_id
     where r.visit_id = $1 and r.status = 'asked' and a.approval = 'approved' and a.deleted_at is null
     order by r.distance_km nulls last, r.created_at`,
    [id]
  );
  const alert = await one(
    `select lat, lng, created_at as at from visit_alerts where visit_id = $1 and handled_at is null`,
    [id]
  );
  const refusals = await query(
    `select p.full_name as name, r.note from visit_requests r join accounts a on a.id = r.account_id join people p on p.id = a.person_id
     where r.visit_id = $1 and r.status = 'withdrawn' and r.note is not null order by r.created_at`,
    [id]
  );
  return { ...visit, alert, refusals, missed: visitExpired(visit.status, visit.slotStart, new Date()), offers };
}

const NEAREST_SHOWN = 50;

/** Every approved Seva Sathi, nearest to this home first, by where their phone last was. */
export async function nearestSathis(visitId: string) {
  const home = await one<{ lat: number | null; lng: number | null }>("select family_lat as lat, family_lng as lng from visits where id = $1", [
    visitId,
  ]);
  if (!home) throw notFoundError("Visit not found");
  const rows = await query<{
    id: string;
    name: string;
    lat: number | null;
    lng: number | null;
    locatedAt: Date | null;
    openCases: number;
  }>(
    `select a.id, p.full_name as name, vp.last_lat as lat, vp.last_lng as lng, vp.last_located_at as "locatedAt",
            (select count(*) from case_assignments x join cases c on c.id = x.case_id
              where x.account_id = a.id and x.status in ('offered','accepted')
                and c.deleted_at is null and c.status not in ('Closed','Declined')) as "openCases"
     from accounts a join people p on p.id = a.person_id left join volunteer_profiles vp on vp.account_id = a.id
     where a.role = 'volunteer' and a.approval = 'approved' and a.deleted_at is null and p.deleted_at is null
     order by p.full_name, a.id`
  );
  return rows
    .map(({ lat, lng, ...row }) => ({
      ...row,
      km: lat === null || lng === null || home.lat === null || home.lng === null ? null : shownKm(distanceKm(home.lat, home.lng, lat, lng)),
    }))
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || a.openCases - b.openCases)
    .slice(0, NEAREST_SHOWN);
}

/** Confirms one Seva Sathi. A registered matter goes through the usual allotment, so there is one rule, not two. */
export async function confirmSathi(staffId: string, visitId: string, accountId: string) {
  const known = await one<{ case_id: string | null }>("select case_id from visits where id = $1", [visitId]);
  if (!known) throw notFoundError("Visit not found");
  await transaction(staffId, async (db) => {
    // The matter is always locked before its visit, here and everywhere else.
    if (known.case_id) await db.query("select 1 from cases where id = $1 for update", [known.case_id]);
    const visit = await lockVisit(db, visitId);
    if (!canChooseSathi(visit.status)) throw conflict("visit_locked", "This visit has moved on. Please look again");
    if (visit.volunteer_account_id === accountId) return;
    if (visitExpired(visit.status, visit.slot_start, new Date()))
      throw conflict("visit_expired", "The time of this visit has passed. The family has to choose a new time");
    if (visit.case_id) await assignIn(db, staffId, visit.case_id, { volunteerId: accountId }, true);
    else await acceptEarly(db, visit, accountId);
  });
  return visitDetail(visitId);
}

async function acceptEarly(db: Db, visit: LockedVisit, accountId: string) {
  const member = await db.query(
    "select 1 from accounts where id = $1 and role = 'volunteer' and approval = 'approved' and deleted_at is null",
    [accountId]
  );
  if (!member.rowCount) throw conflict("not_approved", "That member is not an approved volunteer");
  await acceptVisit(db, visit, accountId);
}

async function change(staffId: string, visitId: string, work: (db: Db, visit: LockedVisit) => Promise<void>) {
  await transaction(staffId, async (db) => work(db, await lockVisit(db, visitId)));
  return visitDetail(visitId);
}

export const hold = (staffId: string, visitId: string, reason: string) =>
  change(staffId, visitId, async (db, visit) => {
    assertChange(visit, "On hold", "staff");
    await holdVisit(db, visit, reason);
  });

/** The team has dealt with a request for help. The place it came from is no longer needed. */
export async function handleAlert(staffId: string, visitId: string) {
  const rows = await query(
    `update visit_alerts set handled_at = now(), handled_by = $2, lat = null, lng = null
     where visit_id = $1 and handled_at is null returning id`,
    [visitId, staffId]
  );
  if (!rows.length) throw notFoundError("Nothing is waiting");
  return visitDetail(visitId);
}

export const resume = (staffId: string, visitId: string) =>
  change(staffId, visitId, async (db, visit) => {
    if (visit.status !== "On hold") throw conflict("visit_locked", "This visit is not on hold");
    await resumeVisit(db, visit);
  });

export const cancel = (staffId: string, visitId: string, reason: string) =>
  change(staffId, visitId, async (db, visit) => {
    assertChange(visit, "Cancelled", "staff");
    await cancelVisitIn(db, visit, reason, "staff");
  });
