import { one, transaction } from "../config/db";
import { AppError, forbidden, invalid, notFoundError } from "../utils/errors";
import { newCode } from "../utils/crypto";
import { resolvePlace } from "./location.service";
import { findAccounts, upsertPerson } from "./user.service";
import type { Auth } from "./session.service";

export type Profile = { fullName: string; state: string; district: string };
export type Consent = { termsVersion: string; privacyAccepted: boolean; whatsappUpdates: boolean };

export async function getProfile(phone: string): Promise<Profile | null> {
  return one<Profile>(
    `select p.full_name as "fullName", s.name as state, coalesce(d.name, p.district_other) as district
     from people p join accounts a on a.person_id = p.id and a.role = 'client' and a.deleted_at is null
     left join districts d on d.id = p.district_id
     left join states s on s.code = coalesce(d.state_code, p.state_code)
     where p.phone = $1 and p.deleted_at is null`,
    [phone]
  );
}

/** Registration from the phone app, after OTP. */
export async function createProfile(auth: Auth, profile: Profile, consent: Consent) {
  if (auth.role && auth.role !== "client") throw forbidden("Sign in with your mobile number to register a matter");
  if (!consent.privacyAccepted) throw invalid("Please give consent to continue", "consent");
  const place = await resolvePlace(profile.state, profile.district);
  const current = (await findAccounts(auth.phone)).find((a) => a.role === "client");
  if (current?.approval === "suspended") throw forbidden("This account is suspended. Please contact Rihai Foundation.");

  await transaction(current?.id ?? null, async (db) => {
    const personId = await upsertPerson(db, {
      phone: auth.phone,
      name: profile.fullName,
      districtId: place.districtId,
      districtOther: place.districtOther,
      stateCode: place.stateCode,
    });
    const { rows } = await db.query<{ id: string }>(
      `insert into accounts (person_id, role, user_code, approval, phone_verified_at, source)
       values ($1, 'client', $2, 'not_needed', now(), 'mobile_app')
       on conflict (person_id, role) do update set deleted_at = null, phone_verified_at = coalesce(accounts.phone_verified_at, now())
       returning id`,
      [personId, newCode("A")]
    );
    const accountId = rows[0]!.id;
    const kinds = consent.whatsappUpdates ? ["privacy", "whatsapp_updates"] : ["privacy"];
    for (const kind of kinds) {
      await db.query("insert into consents (account_id, kind, version) values ($1, $2, $3) on conflict do nothing", [
        accountId,
        kind,
        consent.termsVersion,
      ]);
    }
    await db.query("update sessions set account_id = $1 where token_hash = $2 and account_id is null", [accountId, auth.tokenHash]);
    await db.query("update leads set person_id = $1 where phone = $2 and person_id is null", [personId, auth.phone]);
  });
  return (await getProfile(auth.phone))!;
}

export async function updateProfile(auth: Auth, profile: Profile) {
  if (!auth.accountId) throw new AppError(403, "not_registered", "Complete your registration first");
  const place = await resolvePlace(profile.state, profile.district);
  const updated = await transaction(auth.accountId, async (db) => {
    const result = await db.query(
      `update people set full_name = $2, district_id = $3, district_other = $4, state_code = $5
       where id = (select person_id from accounts where id = $1) returning phone`,
      [auth.accountId, profile.fullName, place.districtId, place.districtOther, place.stateCode]
    );
    return result.rows[0];
  });
  if (!updated) throw notFoundError("Profile not found");
  const name = await one<Profile>(
    `select p.full_name as "fullName", s.name as state, coalesce(d.name, p.district_other) as district
     from people p left join districts d on d.id = p.district_id left join states s on s.code = coalesce(d.state_code, p.state_code)
     where p.phone = $1`,
    [updated.phone]
  );
  return name!;
}
