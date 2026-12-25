import { one, transaction } from "../config/db";
import { VISIT } from "../config/visit";
import { listOpenSlots, visitExpired, visitStatusChangeAllowed, type VisitStatus } from "../rules/visit";
import { conflict, forbidden, invalid, notFoundError } from "../utils/errors";
import { openCase } from "./case.service";
import type { Auth } from "./session.service";
import { checkVisitInput, insertVisit, OPEN_VISIT, type VisitInput } from "./visit-write.service";

export type { VisitInput };

export function visitSlots(now = new Date()) {
  return { slots: listOpenSlots(now), rules: VISIT };
}

async function loadVisit(caseId: string) {
  return one<{
    id: string;
    status: VisitStatus;
    slot_start: Date | null;
    slot_end: Date | null;
    house: string | null;
    area: string | null;
    landmark: string | null;
    pin_code: string | null;
    address: string | null;
    volunteer_account_id: string | null;
    family_lat: number | null;
    family_lng: number | null;
    created_at: Date;
    accepted_at: Date | null;
    started_at: Date | null;
    code_verified_at: Date | null;
    done_at: Date | null;
    hold_reason: string | null;
  }>(
    `select id, status, slot_start, slot_end, house, area, landmark, pin_code, address, volunteer_account_id,
            family_lat, family_lng, created_at, accepted_at, started_at, code_verified_at, done_at, hold_reason
     from visits where case_id = $1 order by created_at desc limit 1`,
    [caseId]
  );
}

function stepsOf(visit: NonNullable<Awaited<ReturnType<typeof loadVisit>>>, caseCreated: Date) {
  // A visit can be put on hold before anyone was chosen.
  const assigned =
    ["Accepted", "On the way", "Arrived", "Done"].includes(visit.status) ||
    (visit.status === "On hold" && !!visit.volunteer_account_id);
  return [
    { key: "registered", at: caseCreated, done: true },
    { key: assigned ? "assigned" : "searching", at: visit.accepted_at, done: assigned },
    { key: "on_the_way", at: visit.started_at, done: ["On the way", "Arrived", "Done"].includes(visit.status) },
    { key: "arrived", at: null, done: ["Arrived", "Done"].includes(visit.status) },
    { key: "code", at: visit.code_verified_at, done: !!visit.code_verified_at },
    { key: "papers", at: visit.done_at, done: visit.status === "Done" },
  ];
}

export async function getVisit(auth: Auth, ref: string) {
  const { row, viewer } = await openCase(auth, ref);
  if (viewer !== "family" && viewer !== "staff") throw forbidden();
  const visit = await loadVisit(row.id);
  if (!visit) throw notFoundError("Visit not found");
  const sathi = visit.volunteer_account_id
    ? await one<{ name: string }>(
        "select p.full_name as name from accounts a join people p on p.id = a.person_id where a.id = $1",
        [visit.volunteer_account_id]
      )
    : null;
  return {
    id: visit.id,
    status: visit.status,
    askAgain: visit.status === "Cancelled" || visitExpired(visit.status, visit.slot_start, new Date()),
    slotStart: visit.slot_start,
    slotEnd: visit.slot_end,
    house: visit.house,
    area: visit.area,
    landmark: visit.landmark,
    pinCode: visit.pin_code,
    address: visit.address,
    sathiName: sathi?.name ?? null,
    holdReason: visit.hold_reason,
    familyLat: visit.family_lat,
    familyLng: visit.family_lng,
    steps: stepsOf(visit, row.created_at),
    position: null,
    code: null,
  };
}

export async function requestVisit(auth: Auth, ref: string, input: VisitInput) {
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

export async function cancelVisit(auth: Auth, ref: string, reason: string) {
  if (auth.role !== "client") throw forbidden();
  const { row, viewer } = await openCase(auth, ref);
  if (viewer !== "family") throw notFoundError("Case not found");
  const text = reason.trim();
  if (!text || text.length > 500) throw invalid("Write a short reason");
  return transaction(auth.accountId, async (db) => {
    const visit = (
      await db.query<{ id: string; status: VisitStatus }>(
        `select id, status from visits where case_id = $1 order by created_at desc limit 1 for update`,
        [row.id]
      )
    ).rows[0];
    if (!visit) throw notFoundError("Visit not found");
    if (!visitStatusChangeAllowed(visit.status, "Cancelled", "family"))
      throw conflict("visit_locked", "This visit can no longer be cancelled");
    await db.query("update visits set status = 'Cancelled', note = $2 where id = $1", [visit.id, text]);
    return { status: "Cancelled" as const };
  });
}

export { OPEN_VISIT };
