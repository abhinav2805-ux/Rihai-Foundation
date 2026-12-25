import { one, transaction } from "../config/db";
import { VISIT } from "../config/visit";
import { listOpenSlots, visitExpired, visitStatusChangeAllowed, type VisitStatus } from "../rules/visit";
import { conflict, forbidden, notFoundError } from "../utils/errors";
import { openCase } from "./case.service";
import type { Auth } from "./session.service";
import { checkVisitInput, insertVisit, OPEN_VISIT, type VisitInput } from "./visit-write.service";

export type { VisitInput };

export function visitSlots(now = new Date()) {
  return { slots: listOpenSlots(now), rules: VISIT };
}

type VisitRow = {
  id: string;
  case_id: string | null;
  family_account_id: string | null;
  status: VisitStatus;
  slot_start: Date | null;
  slot_end: Date | null;
  house: string | null;
  area: string | null;
  landmark: string | null;
  pin_code: string | null;
  address: string | null;
  family_lat: number | null;
  family_lng: number | null;
  accepted_at: Date | null;
  started_at: Date | null;
  code_verified_at: Date | null;
  done_at: Date | null;
  hold_reason: string | null;
  case_created_at: Date | null;
  sathi_name: string | null;
};

const VISIT_ROW = `
  select v.id, v.case_id, v.family_account_id, v.status, v.slot_start, v.slot_end, v.house, v.area, v.landmark,
         v.pin_code, v.address, v.family_lat, v.family_lng, v.accepted_at, v.started_at, v.code_verified_at,
         v.done_at, v.hold_reason, c.created_at as case_created_at, p.full_name as sathi_name
  from visits v
  left join cases c on c.id = v.case_id
  left join accounts a on a.id = v.volunteer_account_id
  left join people p on p.id = a.person_id`;

/** The family that owns the matter, or that asked for the visit before a matter existed. */
const OWN_VISIT = "coalesce(c.client_account_id, v.family_account_id) = $1 and c.deleted_at is null";

function stepsOf(visit: VisitRow) {
  // A visit can be put on hold before anyone was chosen.
  const assigned =
    ["Accepted", "On the way", "Arrived", "Done"].includes(visit.status) ||
    (visit.status === "On hold" && !!visit.sathi_name);
  const registered = { key: "registered", at: visit.case_created_at, done: !!visit.case_id };
  const steps = [
    { key: assigned ? "assigned" : "searching", at: visit.accepted_at, done: assigned },
    { key: "on_the_way", at: visit.started_at, done: ["On the way", "Arrived", "Done"].includes(visit.status) },
    { key: "arrived", at: null, done: ["Arrived", "Done"].includes(visit.status) },
    { key: "code", at: visit.code_verified_at, done: !!visit.code_verified_at },
    { key: "papers", at: visit.done_at, done: visit.status === "Done" },
  ];
  // When the visit came first, the matter is registered with the Seva Sathi's help, after the code.
  steps.splice(visit.family_account_id ? 4 : 0, 0, registered);
  return steps;
}

function visitView(visit: VisitRow) {
  return {
    id: visit.id,
    caseId: visit.case_id,
    status: visit.status,
    askAgain: visit.status === "Cancelled" || visitExpired(visit.status, visit.slot_start, new Date()),
    slotStart: visit.slot_start,
    slotEnd: visit.slot_end,
    house: visit.house,
    area: visit.area,
    landmark: visit.landmark,
    pinCode: visit.pin_code,
    address: visit.address,
    sathiName: visit.sathi_name,
    holdReason: visit.hold_reason,
    familyLat: visit.family_lat,
    familyLng: visit.family_lng,
    steps: stepsOf(visit),
    position: null,
    code: null,
  };
}

/** The latest visit of a matter. */
export async function getCaseVisit(auth: Auth, ref: string) {
  const { row, viewer } = await openCase(auth, ref);
  if (viewer !== "family" && viewer !== "staff") throw forbidden();
  const visit = await one<VisitRow>(`${VISIT_ROW} where v.case_id = $1 order by v.created_at desc limit 1`, [row.id]);
  if (!visit) throw notFoundError("Visit not found");
  return visitView(visit);
}

/** The open visit a family asked for before registering a matter, or null. */
export async function getEarlyVisit(accountId: string) {
  const visit = await one<VisitRow>(
    `${VISIT_ROW} where v.family_account_id = $1 and v.case_id is null and v.status = any($2::text[])`,
    [accountId, OPEN_VISIT]
  );
  return { visit: visit ? visitView(visit) : null };
}

export async function getOwnVisit(accountId: string, visitId: string) {
  const visit = await one<VisitRow>(`${VISIT_ROW} where v.id = $2 and ${OWN_VISIT}`, [accountId, visitId]);
  if (!visit) throw notFoundError("Visit not found");
  return visitView(visit);
}

export async function requestCaseVisit(auth: Auth, ref: string, input: VisitInput) {
  if (auth.role !== "client") throw forbidden();
  const { row, viewer } = await openCase(auth, ref);
  if (viewer !== "family") throw notFoundError("Case not found");
  if (row.status === "Closed" || row.status === "Declined") throw conflict("closed", "This matter is closed");
  checkVisitInput(input);
  return transaction(auth.accountId, async (db) => {
    await db.query("select id from cases where id = $1 for update", [row.id]);
    return { id: await insertVisit(db, row.id, auth.accountId!, input) };
  });
}

export async function requestEarlyVisit(accountId: string, input: VisitInput) {
  checkVisitInput(input);
  return transaction(accountId, async (db) => {
    // A double tap on Confirm must not create two visits.
    await db.query("select pg_advisory_xact_lock(hashtext($1))", [`visit:${accountId}`]);
    return { id: await insertVisit(db, null, accountId, input) };
  });
}

export async function cancelVisit(accountId: string, visitId: string, reason: string) {
  return transaction(accountId, async (db) => {
    const visit = (
      await db.query<{ id: string; status: VisitStatus }>(
        `select v.id, v.status from visits v left join cases c on c.id = v.case_id
         where v.id = $2 and ${OWN_VISIT} for update of v`,
        [accountId, visitId]
      )
    ).rows[0];
    if (!visit) throw notFoundError("Visit not found");
    if (!visitStatusChangeAllowed(visit.status, "Cancelled", "family"))
      throw conflict("visit_locked", "This visit can no longer be cancelled");
    await db.query("update visits set status = 'Cancelled', note = $2 where id = $1", [visit.id, reason]);
    return { status: "Cancelled" as const };
  });
}
