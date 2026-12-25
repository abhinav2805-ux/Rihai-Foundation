import { one, query, type Db } from "../config/db";
import { conflict } from "../utils/errors";

export type Role = "client" | "advocate" | "volunteer" | "trainee" | "staff";

const ddmmyyyy = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" })
    .format(d)
    .replace(/\//g, "-");

/** The signed-in member as the apps expect it. */
export async function getUser(accountId: string) {
  const row = await one(
    `select a.id, a.user_code, a.role, a.approval, a.staff_level, a.phone_verified_at,
            p.id as person_id, p.full_name, p.phone, coalesce(d.name, p.district_other) as district, s.name as state,
            exists (select 1 from accounts x where x.person_id = p.id and x.role = 'staff' and x.approval = 'approved' and x.deleted_at is null) as admin,
            exists (select 1 from id_documents i where i.account_id = a.id and i.status <> 'rejected'
                    and i.kind in ('bar_council_id','aadhaar','driving_licence','photo_id','college_id')) as has_id,
            (a.role <> 'volunteer' or exists (select 1 from consents k where k.account_id = a.id and k.kind = 'volunteer_agreement')) as agreed
     from accounts a join people p on p.id = a.person_id
     left join districts d on d.id = p.district_id
     left join states s on s.code = coalesce(d.state_code, p.state_code)
     where a.id = $1`,
    [accountId]
  );
  if (!row) return null;
  let card = null;
  if (row.role === "volunteer" && row.approval === "approved") {
    const issued = await one<{ card_no: string; issued_at: Date; aadhaar4: string | null }>(
      `select c.card_no, c.issued_at,
         (select number_last4 from id_documents where account_id = c.account_id and kind = 'aadhaar' and number_last4 is not null limit 1) as aadhaar4
       from id_cards c where c.account_id = $1 and c.revoked_at is null`,
      [accountId]
    );
    if (issued) {
      const till = new Date(issued.issued_at);
      till.setFullYear(till.getFullYear() + 1);
      card = { done: true, idNo: issued.card_no, issued: ddmmyyyy(issued.issued_at), validTill: ddmmyyyy(till), aadhaar4: issued.aadhaar4 };
    }
  }
  return {
    id: row.id,
    code: row.user_code,
    role: row.role as Role,
    name: row.full_name,
    phone: row.phone,
    state: row.state,
    district: row.district,
    approval: row.approval,
    approved: row.approval === "approved",
    verified: row.phone_verified_at !== null,
    admin: row.admin,
    hasId: row.has_id,
    /** False when a Seva Sathi still has to accept the agreement. */
    agreed: row.agreed,
    card,
  };
}

export const findAccounts = (phone: string) =>
  query<{ id: string; role: Role; approval: string; pin_hash: string | null; person_id: string }>(
    `select a.id, a.role, a.approval, a.pin_hash, a.person_id from accounts a join people p on p.id = a.person_id
     where p.phone = $1 and a.deleted_at is null and p.deleted_at is null`,
    [phone]
  );

export const registered = () => conflict("exists", "This number is already registered. Please log in.");
export const otherRole = () =>
  conflict("other_role", "This mobile number is already registered in another role. One number can have only one role.");

/**
 * Stops a second role on one number. Call it in the transaction that adds the account, once the person's row is
 * saved or locked: that lock makes two sign-ups at the same moment wait for each other.
 * People who had several roles before this rule keep them.
 */
export async function assertOnlyRole(db: Db, personId: string, role: Role) {
  const { rows } = await db.query<{ taken: boolean }>(
    `select count(*) > 0 and count(*) filter (where role = $2) = 0 as taken
     from accounts where person_id = $1 and deleted_at is null`,
    [personId, role]
  );
  if (rows[0]?.taken) throw otherRole();
}

/** One person per mobile number. A number that is already known gets its details refreshed. */
export async function upsertPerson(
  db: Db,
  person: { phone: string; name: string; districtId: number | null; districtOther: string | null; stateCode: string | null; keepPlace?: boolean }
): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into people (phone, full_name, district_id, district_other, state_code) values ($1, $2, $3, $4, $5)
     on conflict (phone) do update set full_name = excluded.full_name, deleted_at = null,
       district_id = case when $6 and people.state_code is not null then people.district_id else excluded.district_id end,
       district_other = case when $6 and people.state_code is not null then people.district_other else excluded.district_other end,
       state_code = case when $6 and people.state_code is not null then people.state_code else excluded.state_code end
     returning id`,
    [person.phone, person.name, person.districtId, person.districtOther, person.stateCode, !!person.keepPlace]
  );
  return rows[0]!.id;
}
