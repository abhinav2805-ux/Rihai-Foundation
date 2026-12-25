/**
 * Copies members and matters from the old app's Google Sheet. The Sheet itself is never changed here.
 * - `importFromSheet` and `copyOldCases`: one person, when they sign in.
 * - `importAll`: everyone, for `npm run import:sheet`. It can run again and again; only what is missing is added.
 * What the new app already holds is never overwritten, so work done here is safe.
 */
import { query, transaction, type Db } from "../config/db";
import { oldUpdate, sheetDay, sheetTime } from "../rules/team";
import { normalizePhone } from "../utils/phone";
import { firYear, saveSections } from "./case.service";
import { MEMBER_ROLES, readTab, ROLE_TAB, sheetOn, type Row } from "./sheet.service";
import type { Role } from "./user.service";

/** People who already had several roles in the old app keep them. A second role taken from this day on is not copied. */
const ONE_ROLE_FROM = new Date("2026-12-26T00:00:00+05:30");

const CASE_STATUS = new Set(["New", "Under review", "Advocate assigned", "In progress", "Hearing scheduled", "Bail granted", "Closed", "Declined"]);

type Reason =
  | "bad_phone" | "no_pin" | "repeated_row" | "second_role" | "removed_here" | "code_taken"
  | "no_family_account" | "unknown_district" | "unknown_case_type" | "no_date" | "error";

/** This row cannot be copied. The reason goes in the report, with the row's code and never a name or number. */
class Stuck extends Error {
  constructor(readonly reason: Reason) {
    super(reason);
  }
}

const isTrue = (value: string | undefined) => /^true$/i.test(value ?? "");
const driveId = (value: string | undefined) => value?.match(/[-\w]{25,}/)?.[0] ?? null;

async function driveFile(db: Db, id: string, name: string) {
  const { rows } = await db.query<{ id: string }>(
    `insert into files (storage, storage_key, file_name, drive_url) values ('drive', $1, $2, $3)
     on conflict (storage, storage_key) do update set drive_url = excluded.drive_url returning id`,
    [id, name, `https://drive.google.com/file/d/${id}/view`]
  );
  return rows[0]!.id;
}

/** "added", "pin" when only the PIN was missing here, or "there". */
async function copyMember(db: Db, user: Row, extra: Row | undefined): Promise<"added" | "pin" | "there"> {
  const role = user.Role as Role;
  const phone = normalizePhone(user.Phone);
  if (!phone) throw new Stuck("bad_phone");
  if (!user.PinHash || !user.Salt || !user.UserId) throw new Stuck("no_pin");

  const { rows: held } = await db.query<{ role: Role; has_pin: boolean; gone: boolean }>(
    `select a.role, a.pin_hash is not null as has_pin, a.deleted_at is not null as gone
     from accounts a join people p on p.id = a.person_id where p.phone = $1`,
    [phone]
  );
  const own = held.find((a) => a.role === role);
  if (own?.gone) throw new Stuck("removed_here");
  if (own?.has_pin) return "there";
  const created = sheetTime(user.Created);
  if (!own && held.some((a) => !a.gone) && !(created && created < ONE_ROLE_FROM)) throw new Stuck("second_role");
  if (!own && (await db.query("select 1 from accounts where user_code = $1", [user.UserId])).rowCount) throw new Stuck("code_taken");

  const place = await db.query<{ state: string; district: number | null }>(
    `select s.code as state, d.id as district from states s
       left join districts d on d.state_code = s.code and lower(d.name) = lower($2)
      where lower(s.name) = lower($1)`,
    [user.State?.trim() ?? "", user.District?.trim() ?? ""]
  );
  const { state = null, district = null } = place.rows[0] ?? {};
  const person = await db.query<{ id: string }>(
    `insert into people (phone, full_name, language, district_id, district_other, state_code, created_at)
     values ($1, $2, $3, $4, $5, $6, coalesce($7, now()))
     on conflict (phone) do update set deleted_at = null returning id`,
    [phone, user.Name || phone, user.Language || "en-hi", district, district ? null : user.District || null, state, created]
  );
  const approval = role === "client" ? "not_needed" : isTrue(extra?.Approved) ? "approved" : "pending";
  const account = await db.query<{ id: string }>(
    `insert into accounts (person_id, role, user_code, pin_hash, pin_salt, pin_algo, approval, source, phone_verified_at, team_note, created_at)
     values ($1, $2, $3, $4, $5, 'sha256_legacy', $6, 'sheet', $7, $8, coalesce($9, now()))
     on conflict (person_id, role) do update set pin_hash = excluded.pin_hash, pin_salt = excluded.pin_salt, pin_algo = 'sha256_legacy'
     where accounts.pin_hash is null
     returning id`,
    [
      person.rows[0]!.id, role, user.UserId, user.PinHash, user.Salt, approval,
      isTrue(user.Verified) ? (created ?? new Date()) : null, extra?.TeamNote || null, created,
    ]
  );
  const id = account.rows[0]?.id;
  // Someone signed in at the same moment and was copied first.
  if (!id) return "there";
  await db.query("select set_config('app.account_id', $1, true)", [id]);
  await copyProfile(db, id, role, extra);
  return own ? "pin" : "added";
}

async function copyProfile(db: Db, id: string, role: Role, extra: Row | undefined) {
  if (role === "volunteer") {
    await db.query(
      `insert into volunteer_profiles (account_id, occupation, hours_per_week, skills) values ($1, $2, $3, $4)
       on conflict do nothing`,
      [id, extra?.Occupation || null, extra?.Hours || null, (extra?.Skills ?? "").split(",").map((s) => s.trim()).filter(Boolean)]
    );
    // Without a time in the Sheet, the Seva Sathi is asked to agree in the app.
    const agreedAt = sheetTime(extra?.AgreedAt);
    if (agreedAt) {
      await db.query(
        "insert into consents (account_id, kind, version, agreed_at) values ($1, 'volunteer_agreement', '1.0', $2) on conflict do nothing",
        [id, agreedAt]
      );
    }
  } else if (role === "advocate") {
    const year = Number(extra?.BatchYear);
    // An enrolment number that someone else already holds is left out. The team sees the ID photo and decides.
    await db.query(
      `with given as (
         select (select code from states where lower(name) = lower($2)) as bar, nullif(trim($3), '') as no)
       insert into advocate_profiles (account_id, bar_council_state, enrollment_no, batch_year)
       select $1, bar, case when exists (select 1 from advocate_profiles x
           where x.bar_council_state = bar and upper(x.enrollment_no) = upper(no)) then null else no end, $4
       from given on conflict do nothing`,
      [id, extra?.BarCouncilState?.trim() ?? "", extra?.EnrollmentNo ?? "", year >= 1950 && year <= 2100 ? year : null]
    );
  } else if (role === "trainee") {
    await db.query("insert into trainee_profiles (account_id, college, course) values ($1, $2, $3) on conflict do nothing", [
      id,
      extra?.College || null,
      extra?.Course || null,
    ]);
  }

  const card = driveId(extra?.IdCardFile);
  if (card) {
    const kind = role === "advocate" ? "bar_council_id" : "photo_id";
    const fileId = await driveFile(db, card, kind);
    await db.query(
      `insert into id_documents (account_id, kind, file_id)
       select $1, $2, $3 where not exists (select 1 from id_documents where account_id = $1 and file_id = $3)`,
      [id, kind, fileId]
    );
  }
}

/** "renamed": the new app had already given that case number to another matter, so this one gets a new number. */
async function copyCase(db: Db, phone: string, old: Row, place: Row | undefined): Promise<{ id: string; how: "added" | "renamed" | "there" }> {
  const created = sheetTime(old.Created);
  if (!created) throw new Stuck("no_date");
  const owner = (
    await db.query<{ id: string; name: string }>(
      `select a.id, p.full_name as name from accounts a join people p on p.id = a.person_id
       where p.phone = $1 and a.role = 'client' and a.deleted_at is null`,
      [phone]
    )
  ).rows[0];
  if (!owner) throw new Stuck("no_family_account");

  const { rows: same } = await db.query<{ id: string; copied: boolean }>(
    `select id, (old_case_code = $1 or old_case_code = nullif($2, '')
         or (client_account_id = $3 and abs(extract(epoch from created_at - $4::timestamptz)) < 60)) is true as copied
     from cases where case_code = $1 or old_case_code = $1 or old_case_code = nullif($2, '')`,
    [old.CaseId, old.OldCaseId ?? "", owner.id, created]
  );
  const copied = same.find((c) => c.copied);
  if (copied) return { id: copied.id, how: "there" };
  const taken = same.length > 0;

  const district = await db.query<{ id: number }>(
    "select d.id from districts d join states s on s.code = d.state_code where lower(s.name) = lower($1) and lower(d.name) = lower($2)",
    [old.State?.trim() ?? "", old.District?.trim() ?? ""]
  );
  if (!district.rows[0]) throw new Stuck("unknown_district");
  const type = await db.query<{ code: string }>("select code from case_types where lower(code) = lower($1)", [old.CaseType?.trim() ?? ""]);
  if (!type.rows[0]) throw new Stuck("unknown_case_type");

  const fir = old.FirNumber?.trim() || null;
  const lat = Number(place?.Lat);
  const lng = Number(place?.Lng);
  const located = !!place?.Lat && !!place.Lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const { rows } = await db.query<{ id: string }>(
    `insert into cases (case_code, old_case_code, client_account_id, contact_name, contact_phone, district_id, police_station_id,
       police_station_text, case_type, person_concerned, relation, fir_number, fir_year, sections_text, description, status, source,
       team_note, docs_folder_key, lat, lng, location_source, location_at, created_at)
     values ($1, $2, $3, $4, $5, $6,
       (select id from police_stations where district_id = $6 and lower(name) = lower($7::text) limit 1),
       $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
     returning id`,
    [
      taken ? null : old.CaseId, taken ? old.CaseId : old.OldCaseId || null, owner.id, old.ClientName || owner.name, phone,
      district.rows[0].id, old.PoliceStation?.trim() || null, type.rows[0].code, old.PersonInCustody || null, old.Relation || null,
      fir, fir ? firYear(fir) : null, old.Sections || null, old.Description || null,
      CASE_STATUS.has(old.Status ?? "") ? old.Status : "New", old.Source || "sheet",
      [old.TeamNote, old.AdvocateNote && `Advocate: ${old.AdvocateNote}`].filter(Boolean).join("\n") || null, driveId(old.DocsFolder),
      located ? lat : null, located ? lng : null, located ? place.Source || "sheet" : null, located ? sheetTime(place.Time) : null, created,
    ]
  );
  await saveSections(db, rows[0]!.id, old.Sections ?? "");
  return { id: rows[0]!.id, how: taken ? "renamed" : "added" };
}

/** Hearing dates and notes from the old app. Recognised by their time, so none is added twice. */
async function copyUpdates(db: Db, caseId: string, updates: Row[]) {
  let added = 0;
  for (const old of updates) {
    const at = sheetTime(old.Time);
    if (!at) continue;
    const { type, hearingDate } = oldUpdate(old.Type, sheetDay(old.HearingDate));
    const { rows } = await db.query<{ id: string }>(
      `insert into case_updates (case_id, by_account_id, type, hearing_date, note, status_after, created_at)
       select $1, (select id from accounts where user_code = $2), $3, $4, $5, $6, $7
       where not exists (select 1 from case_updates where case_id = $1 and created_at = $7) returning id`,
      [caseId, old.AdvocateId || null, type, hearingDate, old.Note || null, old.Status || null, at]
    );
    if (!rows[0]) continue;
    added++;
    const file = driveId(old.FileId);
    if (file)
      await db.query("insert into case_update_files (update_id, file_id) values ($1, $2) on conflict do nothing", [
        rows[0].id,
        await driveFile(db, file, old.FileName || "document"),
      ]);
  }
  return added;
}

/** Rows written before the case numbers changed still carry the old number. */
const belongsTo = (row: Row, old: Row) => !!row.CaseId && (row.CaseId === old.CaseId || row.CaseId === old.OldCaseId);

type CaseTabs = { updates: Row[]; places: Row[] };

async function copyCasesOf(
  db: Db,
  phone: string,
  cases: Row[],
  tabs: CaseTabs,
  each: (old: Row, work: () => Promise<void>) => Promise<void>,
  report?: ImportReport
) {
  // Two sign-ins at the same moment must not copy a matter twice.
  await db.query("select pg_advisory_xact_lock(hashtext($1))", [`sheet-cases:${phone}`]);
  for (const old of cases) {
    await each(old, async () => {
      const { id, how } = await copyCase(db, phone, old, tabs.places.find((p) => belongsTo(p, old)));
      const added = await copyUpdates(db, id, tabs.updates.filter((u) => belongsTo(u, old)));
      if (report) {
        report.cases[how]++;
        report.updates += added;
      }
    });
  }
}

const samePhone = (row: Row, phone: string) => normalizePhone(row.Phone) === phone;

/**
 * Copies a member who signed up in the old app, with the old app's PIN hash. The PIN is not checked here:
 * the normal sign-in does that, with its attempt limit. An account that already has a PIN is left alone.
 */
export async function importFromSheet(role: Role, phone: string): Promise<boolean> {
  if (!sheetOn() || role === "staff") return false;
  try {
    // Nothing to copy for an account that already has a PIN, so the Sheet is not read for it.
    const held = await query(
      "select 1 from accounts a join people p on p.id = a.person_id where p.phone = $1 and a.role = $2 and a.pin_hash is not null and a.deleted_at is null",
      [phone, role]
    );
    if (held.length) return false;
    const user = (await readTab("Users")).rows.find((r) => r.Role === role && samePhone(r, phone));
    if (!user) return false;
    const tab = ROLE_TAB[role];
    const extra = tab ? (await readTab(tab)).rows.find((r) => r.UserId === user.UserId) : undefined;
    return (await transaction(null, (db) => copyMember(db, user, extra))) !== "there";
  } catch (error) {
    if (!(error instanceof Stuck)) console.error("Could not copy the member from the Sheet:", (error as Error).message);
    return false;
  }
}

/** The phone app gives up on a sign-in after 15 seconds, so a slow Sheet is left to finish on its own. */
const SIGN_IN_WAIT_MS = 6_000;

/** Call after a family has signed in. A failure is logged and never stops the sign-in. */
export async function copyOldCases(phone: string): Promise<void> {
  if (!sheetOn()) return;
  await Promise.race([copyCasesFor(phone), new Promise<void>((resolve) => setTimeout(resolve, SIGN_IN_WAIT_MS).unref())]);
}

async function copyCasesFor(phone: string): Promise<void> {
  try {
    const cases = (await readTab("Cases")).rows.filter((r) => r.CaseId && samePhone(r, phone));
    if (!cases.length) return;
    const [updates, places] = await Promise.all([readTab("Updates"), readTab("CaseLoc")]);
    const tabs = { updates: updates.rows, places: places.rows };
    // One matter at a time, so a matter that cannot be copied does not hold back the others.
    for (const old of cases) {
      await transaction(null, (db) => copyCasesOf(db, phone, [old], tabs, (_old, work) => work())).catch((error) =>
        console.error(`Could not copy matter ${old.CaseId}:`, error instanceof Stuck ? error.reason : (error as Error).message)
      );
    }
  } catch (error) {
    console.error("Could not copy matters from the Sheet:", (error as Error).message);
  }
}

export type ImportReport = {
  members: Record<string, { added: number; pin: number; there: number }>;
  cases: { added: number; renamed: number; there: number };
  updates: number;
  /** For the team to look at. Counts only. */
  look: {
    /** Approved in the old app after they were copied here, so still waiting here. */
    approvedOnlyInOldApp: number;
    approvedWithoutId: number;
    approvedWithoutAgreement: number;
    districtNotInList: number;
    casesWithOldPapers: number;
    casesWithSomeoneAssigned: number;
  };
  /** The code of each row that was left out, and why. */
  stuck: { code: string; reason: Reason }[];
};

class DryRun extends Error {}

/** Everyone in the Sheet. With `save` false each person is tried for real and then undone, so the report is exact. */
export async function importAll(save: boolean, progress: (done: number, of: number) => void): Promise<ImportReport> {
  const [users, advocates, volunteers, trainees, cases, updates, places] = (
    await Promise.all(["Users", "Advocates", "Volunteers", "Trainees", "Cases", "Updates", "CaseLoc"].map(readTab))
  ).map((tab) => tab.rows) as [Row[], Row[], Row[], Row[], Row[], Row[], Row[]];
  const extras: Partial<Record<Role, Map<string, Row>>> = {
    advocate: new Map(advocates.map((r) => [r.UserId ?? "", r])),
    volunteer: new Map(volunteers.map((r) => [r.UserId ?? "", r])),
    trainee: new Map(trainees.map((r) => [r.UserId ?? "", r])),
  };
  let report: ImportReport = {
    members: Object.fromEntries(MEMBER_ROLES.map((role) => [role, { added: 0, pin: 0, there: 0 }])),
    cases: { added: 0, renamed: 0, there: 0 },
    updates: 0,
    look: {
      approvedOnlyInOldApp: 0,
      approvedWithoutId: 0,
      approvedWithoutAgreement: 0,
      districtNotInList: 0,
      casesWithOldPapers: 0,
      casesWithSomeoneAssigned: 0,
    },
    stuck: [],
  };

  const people = new Map<string, { users: Row[]; cases: Row[] }>();
  const of = (row: Row, code: string | undefined) => {
    const phone = normalizePhone(row.Phone);
    if (!phone) {
      report.stuck.push({ code: code ?? "", reason: "bad_phone" });
      return null;
    }
    if (!people.has(phone)) people.set(phone, { users: [], cases: [] });
    return people.get(phone)!;
  };
  for (const user of users.filter((u) => MEMBER_ROLES.includes(u.Role ?? ""))) {
    const person = of(user, user.UserId);
    if (!person) continue;
    // The old app signs in with the first row it finds, so that one is the account.
    if (person.users.some((u) => u.Role === user.Role)) report.stuck.push({ code: user.UserId ?? "", reason: "repeated_row" });
    else person.users.push(user);
  }
  for (const old of cases.filter((c) => c.CaseId)) of(old, old.CaseId)?.cases.push(old);

  const known = new Map(
    (await query<{ key: string; approval: string }>(
      `select p.phone || ':' || a.role as key, a.approval from accounts a join people p on p.id = a.person_id
       where a.pin_hash is not null and a.deleted_at is null`
    )).map((r) => [r.key, r.approval])
  );
  let done = 0;
  for (const [phone, person] of people) {
    const fresh = person.users.filter((u) => {
      const approval = known.get(`${phone}:${u.Role}`);
      if (!approval) return true;
      report.members[u.Role!]!.there++;
      if (approval === "pending" && isTrue(extras[u.Role as Role]?.get(u.UserId ?? "")?.Approved)) report.look.approvedOnlyInOldApp++;
      return false;
    });
    const before = structuredClone(report);
    if (fresh.length || person.cases.length)
      await transaction(null, async (db) => {
        // A lost connection starts this person again, and they must not be counted twice.
        report = structuredClone(before);
        const each = async (code: string | undefined, work: () => Promise<void>) => {
          await db.query("savepoint one_row");
          try {
            await work();
            await db.query("release savepoint one_row");
          } catch (error) {
            await db.query("rollback to savepoint one_row");
            if (!(error instanceof Stuck)) console.error(`${code}:`, (error as Error).message);
            report.stuck.push({ code: code ?? "", reason: error instanceof Stuck ? error.reason : "error" });
          }
        };
        for (const user of fresh) {
          const extra = extras[user.Role as Role]?.get(user.UserId ?? "");
          await each(user.UserId, async () => {
            const how = await copyMember(db, user, extra);
            report.members[user.Role!]![how]++;
            if (how !== "added") return;
            if (isTrue(extra?.Approved) && user.Role !== "trainee" && !driveId(extra?.IdCardFile)) report.look.approvedWithoutId++;
            if (isTrue(extra?.Approved) && user.Role === "volunteer" && !sheetTime(extra?.AgreedAt)) report.look.approvedWithoutAgreement++;
            const placed = await db.query("select 1 from people where phone = $1 and district_id is not null", [phone]);
            if (!placed.rowCount) report.look.districtNotInList++;
          });
        }
        if (person.cases.length)
          await copyCasesOf(db, phone, person.cases, { updates, places }, (old, work) => each(old.CaseId, work), report);
        if (!save) throw new DryRun();
      }).catch((error) => {
        if (!(error instanceof DryRun)) throw error;
      });
    for (const old of person.cases) {
      if (driveId(old.DocsFolder)) report.look.casesWithOldPapers++;
      if (old.AssignedAdvocateId || old.AssignedVolunteerId) report.look.casesWithSomeoneAssigned++;
    }
    progress(++done, people.size);
  }
  return report;
}
