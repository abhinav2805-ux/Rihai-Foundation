import { one, query, transaction, type Db } from "../config/db";
import { VISIT } from "../config/visit";
import { distanceKm, leaveFrom, type VisitStatus } from "../rules/visit";
import { newDigits } from "../utils/crypto";
import { conflict, invalid, notFoundError } from "../utils/errors";
import { notify } from "./notification.service";
import type { Auth } from "./session.service";
import { approvedSathi, type Point } from "./visit-nearby.service";
import { assertChange, lockVisit, releaseVisit, type LockedVisit } from "./visit-state.service";

const CODE_LENGTH = 6;

type MineRow = {
  id: string;
  case_id: string | null;
  case_code: string | null;
  status: VisitStatus;
  slot_start: Date;
  slot_end: Date;
  address: string | null;
  landmark: string | null;
  family_lat: number;
  family_lng: number;
  family_name: string | null;
  code_verified_at: Date | null;
};

/** The family's number is never part of a visit. On a sensitive matter the name is left out too. */
const MINE = `select v.id, v.case_id, c.case_code, v.status, v.slot_start, v.slot_end, v.address, v.landmark, v.family_lat, v.family_lng,
    case when t.is_sensitive then null else coalesce(c.contact_name, fp.full_name) end as family_name, v.code_verified_at
  from visits v
  left join cases c on c.id = v.case_id
  left join case_types t on t.code = c.case_type
  left join accounts fa on fa.id = v.family_account_id
  left join people fp on fp.id = fa.person_id
  where v.volunteer_account_id = $1`;

const NO_PLACE = { address: null, landmark: null, lat: null, lng: null, familyName: null };

/** Once a visit is over, the family's name and address are gone from the Seva Sathi's phone. */
function mineView(row: MineRow) {
  const over = row.status === "Done" || row.status === "Cancelled";
  const place = { address: row.address, landmark: row.landmark, lat: row.family_lat, lng: row.family_lng, familyName: row.family_name };
  return {
    id: row.id,
    caseId: row.case_code,
    status: row.status,
    slotStart: row.slot_start,
    slotEnd: row.slot_end,
    ...(over ? NO_PLACE : place),
    leaveFrom: leaveFrom(row.slot_start),
    codeVerified: !!row.code_verified_at,
    matterRegistered: !!row.case_id,
    positionEveryMs: VISIT.positionEveryMs,
  };
}

export async function listMine(auth: Auth) {
  const rows = await query<MineRow>(
    `${MINE} and v.status in ('Accepted','On the way','Arrived','On hold') order by v.slot_start`,
    [approvedSathi(auth)]
  );
  return rows.map(mineView);
}

export async function getMine(auth: Auth, visitId: string) {
  const row = await one<MineRow>(`${MINE} and v.id = $2`, [approvedSathi(auth), visitId]);
  if (!row) throw notFoundError("Visit not found");
  return mineView(row);
}

/** Runs on a locked visit that belongs to this Seva Sathi. The matter is locked first, as everywhere else. */
export async function onMine<T>(auth: Auth, visitId: string, work: (db: Db, visit: LockedVisit) => Promise<T>) {
  const accountId = approvedSathi(auth);
  const known = await one<{ case_id: string | null }>("select case_id from visits where id = $1 and volunteer_account_id = $2", [
    visitId,
    accountId,
  ]);
  if (!known) throw notFoundError("Visit not found");
  return transaction(accountId, async (db) => {
    if (known.case_id) await db.query("select 1 from cases where id = $1 for update", [known.case_id]);
    const visit = await lockVisit(db, visitId);
    if (visit.volunteer_account_id !== accountId) throw notFoundError("Visit not found");
    return work(db, visit);
  });
}

export async function leave(auth: Auth, visitId: string) {
  await onMine(auth, visitId, async (db, visit) => {
    assertChange(visit, "On the way", "volunteer");
    if (visit.slot_start && leaveFrom(visit.slot_start) > new Date())
      throw conflict("visit_early", "It is too early to leave for this visit");
    await db.query("update visits set status = 'On the way', started_at = now() where id = $1", [visitId]);
    await notify(db, {
      accountId: visit.family_id,
      caseId: visit.case_id,
      type: "general",
      title: "Seva Sathi is on the way",
      message: "The Seva Sathi has left for your home. See them on the map in the app. सेवा साथी निकल चुके हैं। ऐप में नक्शे पर देखें।",
    });
  });
  return getMine(auth, visitId);
}

/** Only the latest position is kept, and only on the way. */
export async function savePosition(auth: Auth, visitId: string, at: Point) {
  const rows = await query(
    `insert into visit_live (visit_id, lat, lng, position_at)
     select id, $3, $4, now() from visits where id = $1 and volunteer_account_id = $2 and status = 'On the way'
     on conflict (visit_id) do update set lat = excluded.lat, lng = excluded.lng, position_at = excluded.position_at
     returning visit_id`,
    [visitId, approvedSathi(auth), at.lat, at.lng]
  );
  if (!rows.length) throw conflict("visit_locked", "This visit has moved on. Please look again");
  return { saved: true };
}

/**
 * Arriving makes the code that the family shows. Further away than allowed, nothing changes and the distance comes back,
 * unless the Seva Sathi gives a reason (a wrong pin or a weak signal), which the team can see.
 */
export async function arrive(auth: Auth, visitId: string, input: { lat?: number; lng?: number; reason?: string }) {
  return onMine(auth, visitId, async (db, visit) => {
    assertChange(visit, "Arrived", "volunteer");
    const home = (
      await db.query<{ family_lat: number; family_lng: number }>("select family_lat, family_lng from visits where id = $1", [visitId])
    ).rows[0]!;
    const known = input.lat !== undefined && input.lng !== undefined;
    if (!known && !input.reason) throw invalid("Your location is needed");
    const metres = known ? Math.round(distanceKm(input.lat!, input.lng!, home.family_lat, home.family_lng) * 1000) : null;
    const near = metres !== null && metres <= VISIT.arriveMetres;
    if (!near && !input.reason) return { arrived: false, metres };
    await db.query("update visits set status = 'Arrived', arrived_distance_m = $2, arrival_note = $3 where id = $1", [
      visitId,
      metres,
      near ? null : input.reason,
    ]);
    await saveCode(db, visitId);
    await notify(db, {
      accountId: visit.family_id,
      caseId: visit.case_id,
      type: "general",
      title: "Seva Sathi has arrived",
      message: "Open the visit in the app to see your code. Give it only at your door. ऐप में मुलाकात खोलकर कोड देखें। कोड सिर्फ़ दरवाज़े पर बताएँ।",
    });
    return { arrived: true, metres };
  });
}

/** A new code. The last position is wiped in the same step. */
export async function saveCode(db: Db, visitId: string) {
  await db.query(
    `insert into visit_live (visit_id, code, code_expires_at) values ($1, $2, now() + make_interval(mins => $3))
     on conflict (visit_id) do update set code = excluded.code, code_expires_at = excluded.code_expires_at,
       wrong_tries = 0, lat = null, lng = null, position_at = null`,
    [visitId, newDigits(CODE_LENGTH), VISIT.codeMinutes]
  );
}

export async function cannotGo(auth: Auth, visitId: string, reason: string) {
  await onMine(auth, visitId, async (db, visit) => {
    assertChange(visit, "Open", "volunteer");
    await releaseVisit(db, visit);
    await db.query("update visit_requests set note = $3 where visit_id = $1 and account_id = $2", [visitId, auth.accountId, reason]);
    if (visit.case_id) {
      await db.query(
        `update case_assignments set status = 'removed', ended_at = now()
         where case_id = $1 and account_id = $2 and role = 'volunteer' and status in ('offered','accepted')`,
        [visit.case_id, auth.accountId]
      );
    }
  });
  return { released: true };
}

/** Shown at the top of the team's home until someone there marks it handled. */
export async function askForHelp(auth: Auth, visitId: string, at: { lat?: number; lng?: number }) {
  await onMine(auth, visitId, async (db, visit) => {
    if (!["Accepted", "On the way", "Arrived"].includes(visit.status)) throw conflict("visit_locked", "This visit is not running");
    await db.query(
      `insert into visit_alerts (visit_id, account_id, lat, lng) values ($1, $2, $3, $4)
       on conflict (visit_id) where handled_at is null
       do update set lat = coalesce(excluded.lat, visit_alerts.lat), lng = coalesce(excluded.lng, visit_alerts.lng), created_at = now()`,
      [visitId, auth.accountId, at.lat ?? null, at.lng ?? null]
    );
  });
  return { sent: true };
}
