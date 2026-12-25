import { pool, query, transaction, type Db } from "../config/db";
import { VISIT } from "../config/visit";
import { boxAround, distanceKm, shownKm } from "../rules/visit";
import { conflict, notFoundError } from "../utils/errors";
import type { Auth } from "./session.service";

export type Point = { lat: number; lng: number };

type NearbyRow = {
  id: string;
  case_code: string | null;
  slot_start: Date;
  slot_end: Date;
  family_lat: number;
  family_lng: number;
  offer: string | null;
};

/** Waiting for a Seva Sathi. The team gives sensitive matters by hand, so they are never listed. */
const FREE_VISIT = `v.status = 'Open' and v.volunteer_account_id is null and v.slot_start > now()
  and (v.case_id is null
       or (c.deleted_at is null and c.status not in ('Closed','Declined') and not t.is_sensitive))`;

export function approvedSathi(auth: Auth) {
  if (auth.role !== "volunteer" || auth.approval !== "approved")
    throw conflict("not_approved", "Your registration is not approved yet");
  return auth.accountId!;
}

/** Replaces the last place of a Seva Sathi's phone. The team sees only how far it is from a visit. */
export async function saveLastPlace(db: Db, accountId: string, at: Point) {
  await db.query(
    `insert into volunteer_profiles (account_id, last_lat, last_lng, last_located_at) values ($1, $2, $3, now())
     on conflict (account_id) do update set last_lat = excluded.last_lat, last_lng = excluded.last_lng, last_located_at = now()`,
    [accountId, at.lat, at.lng]
  );
}

/** Visits around the phone's place right now. Only the case number, a rough distance and the time. */
export async function listNearby(auth: Auth, from: Point, km: number) {
  const accountId = approvedSathi(auth);
  await saveLastPlace(pool, accountId, from);
  const box = boxAround(from.lat, from.lng, km + 0.5);
  const rows = await query<NearbyRow>(
    `select v.id, c.case_code, v.slot_start, v.slot_end, v.family_lat, v.family_lng, r.status as offer
     from visits v
     left join cases c on c.id = v.case_id
     left join case_types t on t.code = c.case_type
     left join visit_requests r on r.visit_id = v.id and r.account_id = $1
     where ${FREE_VISIT}
       and v.family_lat between $2 and $3 and v.family_lng between $4 and $5`,
    [accountId, box.south, box.north, box.west, box.east]
  );
  const visits = rows
    .map((row) => ({
      id: row.id,
      caseId: row.case_code,
      km: shownKm(distanceKm(from.lat, from.lng, row.family_lat, row.family_lng)),
      slotStart: row.slot_start,
      slotEnd: row.slot_end,
      offered: row.offer === "asked",
    }))
    .filter((visit) => visit.km <= km)
    .sort((a, b) => a.km - b.km || a.slotStart.getTime() - b.slotStart.getTime());
  return { visits, rules: { minKm: VISIT.minKm, maxKm: VISIT.maxKm, defaultKm: VISIT.defaultKm } };
}

export async function offerToGo(auth: Auth, visitId: string, from: Point) {
  const accountId = approvedSathi(auth);
  return transaction(accountId, async (db) => {
    const visit = (
      await db.query<{ family_lat: number; family_lng: number }>(
        `select v.family_lat, v.family_lng from visits v
         left join cases c on c.id = v.case_id left join case_types t on t.code = c.case_type
         where v.id = $1 and ${FREE_VISIT} for update of v`,
        [visitId]
      )
    ).rows[0];
    if (!visit) throw conflict("visit_taken", "This visit is no longer waiting for a Seva Sathi");
    const km = shownKm(distanceKm(from.lat, from.lng, visit.family_lat, visit.family_lng));
    if (km > VISIT.maxKm) throw conflict("visit_far", "This visit is too far from you");
    await db.query(
      `insert into visit_requests (visit_id, account_id, status, distance_km) values ($1, $2, 'asked', $3)
       on conflict (visit_id, account_id)
       do update set status = 'asked', distance_km = excluded.distance_km, note = null, created_at = now()`,
      [visitId, accountId, km]
    );
    return { offered: true };
  });
}

/** Takes back an offer the team has not acted on yet. */
export async function withdrawOffer(auth: Auth, visitId: string) {
  const accountId = approvedSathi(auth);
  const rows = await query(
    `update visit_requests set status = 'withdrawn'
     where visit_id = $1 and account_id = $2 and status = 'asked' returning id`,
    [visitId, accountId]
  );
  if (!rows.length) throw notFoundError("Offer not found");
  return { offered: false };
}
