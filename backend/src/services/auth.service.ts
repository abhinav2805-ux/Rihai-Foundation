import { one, query, transaction } from "../config/db";
import { AppError, badRequest, conflict, forbidden, invalid } from "../utils/errors";
import { hashPin, newCode, verifyPin } from "../utils/crypto";
import { consumeOtp, requestOtp, type OtpPurpose } from "./otp.service";
import { createSession } from "./session.service";
import { removeFiles, saveFileRow, uploadFiles, type Stored } from "./storage.service";
import { findAccounts, getUser, upsertPerson, type Role } from "./user.service";
import { resolvePlace } from "./location.service";
import { getProfile } from "./profile.service";

const LOCK_AFTER = 5;
const LOCK_MINUTES = 15;

const notRegistered = () => new AppError(404, "not_registered", "This number is not registered. Please register first.");
const wrongRole = () => new AppError(404, "wrong_role", "This number is registered under a different role");
const suspended = () => forbidden("This account is suspended. Please contact Rihai Foundation.");

async function accountFor(phone: string, role: Role) {
  const accounts = await findAccounts(phone);
  const account = accounts.find((a) => a.role === role);
  if (!account) throw accounts.length ? wrongRole() : notRegistered();
  return account;
}

export async function sendOtp(phone: string, purpose: OtpPurpose, voice: boolean) {
  // Do not spend an SMS on a PIN reset for a number that has no account.
  if (purpose === "reset_pin" && (await findAccounts(phone)).length === 0) throw notRegistered();
  await requestOtp(phone, purpose, voice);
}

/** Phone app sign-in: OTP only. `profile` is null until the number has registered. */
export async function verifyAppLogin(phone: string, code: string) {
  await consumeOtp(phone, "login", code);
  const client = (await findAccounts(phone)).find((a) => a.role === "client");
  if (client?.approval === "suspended") throw suspended();
  if (client) await query("update accounts set phone_verified_at = now() where id = $1 and phone_verified_at is null", [client.id]);
  const token = await createSession(client?.id ?? null, phone);
  return { token, phone, profile: client ? await getProfile(phone) : null };
}

export async function loginWithPin(role: Role, phone: string, pin: string) {
  const account = await accountFor(phone, role);
  // The row lock makes parallel guesses wait, so the attempt limit cannot be skipped.
  const outcome = await transaction(account.id, async (db) => {
    const { rows } = await db.query(
      "select pin_hash, pin_salt, pin_algo, approval, failed_attempts, locked_until from accounts where id = $1 for update",
      [account.id]
    );
    const row = rows[0]!;
    if (row.locked_until && row.locked_until > new Date()) return "locked" as const;
    if (row.approval === "suspended") return "suspended" as const;
    if (!row.pin_hash) return "no_pin" as const;
    if (!(await verifyPin(pin, row.pin_hash, row.pin_salt, row.pin_algo))) {
      await db.query(
        `update accounts set
           failed_attempts = case when failed_attempts + 1 >= $2 then 0 else failed_attempts + 1 end,
           locked_until = case when failed_attempts + 1 >= $2 then now() + make_interval(mins => $3) else locked_until end
         where id = $1`,
        [account.id, LOCK_AFTER, LOCK_MINUTES]
      );
      return "wrong" as const;
    }
    if (row.pin_algo !== "argon2id") {
      await db.query("update accounts set pin_hash = $2, pin_salt = null, pin_algo = 'argon2id' where id = $1", [
        account.id,
        await hashPin(pin),
      ]);
    }
    if (row.failed_attempts > 0 || row.locked_until) {
      await db.query("update accounts set failed_attempts = 0, locked_until = null where id = $1", [account.id]);
    }
    return "ok" as const;
  });

  if (outcome === "locked") throw new AppError(429, "locked", "Too many wrong attempts. Try again after 15 minutes.");
  if (outcome === "suspended") throw suspended();
  if (outcome === "no_pin") throw badRequest("no_pin", "No PIN is set for this account. Use Forgot PIN to create one.");
  if (outcome === "wrong") throw new AppError(401, "wrong", "Wrong number or PIN");
  const token = await createSession(account.id, phone);
  return { token, user: await getUser(account.id) };
}

export async function resetPin(role: Role, phone: string, pin: string, code: string) {
  const account = await accountFor(phone, role);
  if (account.approval === "suspended") throw suspended();
  // The team login opens everyone's details, so it needs the longer PIN.
  if (role === "staff" && pin.length < 6) throw invalid("Team accounts need a 6-digit PIN", "bad_pin");
  await consumeOtp(phone, "reset_pin", code);
  const hash = await hashPin(pin);
  await transaction(account.id, async (db) => {
    await db.query(
      `update accounts set pin_hash = $2, pin_salt = null, pin_algo = 'argon2id', failed_attempts = 0,
         locked_until = null, phone_verified_at = coalesce(phone_verified_at, now()) where id = $1`,
      [account.id, hash]
    );
    await db.query("delete from sessions where account_id = $1", [account.id]); // sign out everywhere
  });
}

export type RegisterInput = {
  role: Exclude<Role, "staff">;
  name: string;
  phone: string;
  state: string;
  district: string;
  pin: string;
  otp: string;
  source?: string;
  barState?: string;
  enrollment?: string;
  batchYear?: number;
  college?: string;
  course?: string;
  occupation?: string;
  skills?: string[];
  hours?: string;
  agree?: boolean;
};

export async function register(input: RegisterInput, idCard?: Express.Multer.File) {
  const { role, phone } = input;

  // Everything is checked before the OTP is used up, so a mistake does not cost a new code.
  const existing = (await findAccounts(phone)).find((a) => a.role === role);
  if (existing?.approval === "suspended") throw suspended();
  if (existing?.pin_hash) throw conflict("exists", "This number is already registered. Please log in.");
  const place = await resolvePlace(input.state, input.district);
  if (role === "volunteer" && (!idCard || !input.agree))
    throw invalid("A photo of your Aadhaar card or driving licence and your agreement are required", "vol_id");
  if (role === "trainee" && (!input.college || !input.course)) throw invalid("College and course are required");
  let barState: string | null = null;
  if (role === "advocate") {
    if (input.barState) barState = (await resolvePlace(input.barState, "-")).stateCode;
    if (barState && input.enrollment) {
      const taken = await one("select 1 from advocate_profiles where bar_council_state = $1 and upper(enrollment_no) = upper($2)", [
        barState,
        input.enrollment,
      ]);
      if (taken) throw conflict("exists", "This enrolment number is already registered");
    }
  }

  await consumeOtp(phone, "register", input.otp);
  const pinHash = await hashPin(input.pin);
  const takesId = role === "advocate" || role === "volunteer";
  const stored: Stored[] = takesId && idCard ? await uploadFiles([idCard], "id-documents") : [];

  try {
    const accountId = await transaction(null, async (db) => {
      const personId = await upsertPerson(db, {
        phone,
        name: input.name,
        districtId: place.districtId,
        districtOther: place.districtOther,
        stateCode: place.stateCode,
      });
      const { rows } = await db.query<{ id: string }>(
        `insert into accounts (person_id, role, user_code, pin_hash, pin_algo, approval, phone_verified_at, source)
         values ($1, $2, $3, $4, 'argon2id', $5, now(), $6)
         on conflict (person_id, role) do update set pin_hash = excluded.pin_hash, pin_salt = null, pin_algo = 'argon2id',
           phone_verified_at = now(), failed_attempts = 0, locked_until = null, deleted_at = null,
           approval = case when accounts.deleted_at is null then accounts.approval else excluded.approval end
         where accounts.pin_hash is null or accounts.deleted_at is not null
         returning id`,
        [personId, role, newCode("A"), pinHash, role === "client" ? "not_needed" : "pending", input.source ?? "direct"]
      );
      const id = rows[0]?.id;
      if (!id) throw conflict("exists", "This number is already registered. Please log in.");
      await db.query("select set_config('app.account_id', $1, true)", [id]);

      if (role === "advocate") {
        await db.query(
          `insert into advocate_profiles (account_id, bar_council_state, enrollment_no, batch_year) values ($1, $2, $3, $4)
           on conflict (account_id) do update set bar_council_state = excluded.bar_council_state,
             enrollment_no = excluded.enrollment_no, batch_year = excluded.batch_year`,
          [id, barState, input.enrollment || null, input.batchYear ?? null]
        );
      } else if (role === "volunteer") {
        await db.query(
          `insert into volunteer_profiles (account_id, occupation, skills, hours_per_week) values ($1, $2, $3, $4)
           on conflict (account_id) do update set occupation = excluded.occupation, skills = excluded.skills,
             hours_per_week = excluded.hours_per_week`,
          [id, input.occupation || null, input.skills ?? [], input.hours || null]
        );
      } else if (role === "trainee") {
        await db.query(
          `insert into trainee_profiles (account_id, college, course) values ($1, $2, $3)
           on conflict (account_id) do update set college = excluded.college, course = excluded.course`,
          [id, input.college, input.course]
        );
      }
      if (stored[0]) {
        const fileId = await saveFileRow(db, stored[0], id);
        await db.query("insert into id_documents (account_id, kind, file_id) values ($1, $2, $3)", [
          id,
          role === "advocate" ? "bar_council_id" : "photo_id",
          fileId,
        ]);
      }
      const agreements = role === "volunteer" ? ["privacy", "volunteer_agreement"] : ["privacy"];
      for (const kind of agreements) {
        await db.query("insert into consents (account_id, kind, version) values ($1, $2, '1.0') on conflict do nothing", [id, kind]);
      }
      await db.query("update leads set person_id = $1 where phone = $2 and person_id is null", [personId, phone]);
      return id;
    });
    const token = await createSession(accountId, phone);
    return { token, user: await getUser(accountId) };
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
}
