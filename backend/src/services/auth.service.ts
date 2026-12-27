import type { LanguageCode } from "../config/training";
import { one, query, transaction } from "../config/db";
import { AppError, badRequest, conflict, invalid } from "../utils/errors";
import { hashPin, newCode, newToken, verifyPin } from "../utils/crypto";
import { assertPinAllowed } from "../utils/pin";
import { checkProof, consumeOtp, markOtpUsed, requestOtp, RESEND_SECONDS, verifyOtp, type OtpPurpose } from "./otp.service";
import { createSession } from "./session.service";
import { removeFiles, saveFileRow, uploadFiles, type Stored } from "./storage.service";
import { assertCanSignUp, assertRoleFree } from "./role.service";
import { assertOnlyRole, findAccounts, getUser, registered, upsertPerson, type Role } from "./user.service";
import { inIndia } from "../rules/visit";
import { findPlace, resolvePlace } from "./location.service";
import { getProfile } from "./profile.service";
import { mirrorMember } from "./sheet.service";
import { copyOldCases, importFromSheet } from "./sheet-import.service";
import { saveLastPlace } from "./visit-nearby.service";

const LOCK_AFTER = 5;
const LOCK_MINUTES = 15;

const suspended = () => new AppError(403, "suspended", "This account is suspended. Please contact Rihai Foundation.");
// One answer for an unknown number, another role, no PIN and a wrong PIN, so signing in never shows which numbers are registered.
const wrongPin = () => new AppError(401, "wrong", "Wrong mobile number or PIN");
const wrongCode = () => badRequest("otp_wrong", "Wrong or expired code");

let decoyHash: Promise<string> | null = null;
/** Takes as long as a real PIN check, so a missing account cannot be spotted by timing. */
async function decoyPinCheck(pin: string) {
  decoyHash ??= hashPin(newToken());
  await verifyPin(pin, await decoyHash, null, "argon2id");
}

/** The signed-in state the apps need. `/auth/me` returns it as is; sign-ins add the token. */
export async function accountState(accountId: string | null, phone: string) {
  const user = accountId ? await getUser(accountId) : null;
  const pin = accountId ? await one<{ set: boolean }>("select pin_hash is not null as set from accounts where id = $1", [accountId]) : null;
  return {
    phone,
    user,
    profile:
      user?.role === "client"
        ? await getProfile(phone)
        : user
          ? { fullName: user.name, state: user.state ?? "", district: user.district ?? "" }
          : null,
    hasPin: !!pin?.set,
    role: user?.role ?? null,
    approval: user?.approval ?? null,
  };
}

/** Looks for the account first, in the role asked for. Signing in by code is for families only. */
export async function sendOtp(phone: string, purpose: OtpPurpose, voice: boolean, role: Role = "client") {
  let deliver = true;
  if (purpose === "reset_pin") {
    // Someone from the old app may never have signed in here yet.
    await importFromSheet(role, phone);
    // A PIN reset without an account is recorded and limited the same way, but no SMS is spent on it.
    deliver = (await findAccounts(phone)).some((a) => a.role === role);
  } else {
    await assertCanSignUp(phone, purpose === "login" ? "client" : role);
  }
  await requestOtp(phone, purpose, voice, deliver);
  return { resendAfterSeconds: RESEND_SECONDS };
}

/** Phone app sign-in by SMS code. `profile` is null until the number has registered. */
export async function verifyAppLogin(phone: string, code: string) {
  await consumeOtp(phone, "login", code);
  const client = (await findAccounts(phone)).find((a) => a.role === "client");
  if (client?.approval === "suspended") throw suspended();
  // Signing in by code is for families only, so a member's number stops here and not after the whole form.
  await assertRoleFree(phone, "client");
  if (client) await query("update accounts set phone_verified_at = now() where id = $1 and phone_verified_at is null", [client.id]);
  const token = await createSession(client?.id ?? null, phone);
  return { token, ...(await accountState(client?.id ?? null, phone)) };
}

export async function loginWithPin(role: Role, phone: string, pin: string) {
  let account = (await findAccounts(phone)).find((a) => a.role === role);
  // Signed up in the old app: bring the account (and its PIN hash) over from the Sheet first.
  if (!account?.pin_hash && (await importFromSheet(role, phone))) {
    account = (await findAccounts(phone)).find((a) => a.role === role);
  }
  if (!account) {
    await decoyPinCheck(pin);
    throw wrongPin();
  }
  // The row lock makes parallel guesses wait, so the attempt limit cannot be skipped.
  const outcome = await transaction(account.id, async (db) => {
    const { rows } = await db.query(
      "select pin_hash, pin_salt, pin_algo, approval, failed_attempts, locked_until from accounts where id = $1 for update",
      [account.id]
    );
    const row = rows[0]!;
    if (row.locked_until && row.locked_until > new Date()) return "locked" as const;
    if (!row.pin_hash) {
      await decoyPinCheck(pin);
      return "wrong" as const;
    }
    if (!(await verifyPin(pin, row.pin_hash, row.pin_salt, row.pin_algo))) {
      const { rows: after } = await db.query<{ locked: boolean }>(
        `update accounts set
           failed_attempts = case when failed_attempts + 1 >= $2 then 0 else failed_attempts + 1 end,
           locked_until = case when failed_attempts + 1 >= $2 then now() + make_interval(mins => $3) else locked_until end
         where id = $1
         returning coalesce(locked_until > now(), false) as locked`,
        [account.id, LOCK_AFTER, LOCK_MINUTES]
      );
      return after[0]?.locked ? ("locked" as const) : ("wrong" as const);
    }
    // Only someone who knows the PIN learns that the account is suspended.
    if (row.approval === "suspended") return "suspended" as const;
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

  if (outcome === "locked") throw new AppError(429, "locked", `Too many wrong attempts. Try again after ${LOCK_MINUTES} minutes.`);
  if (outcome === "suspended") throw suspended();
  if (outcome === "wrong") throw wrongPin();
  if (role === "client") await copyOldCases(phone);
  const token = await createSession(account.id, phone);
  return { token, ...(await accountState(account.id, phone)) };
}

/** Forgot PIN. Signs out every other device and returns a new session. */
export async function resetPin(role: Role, phone: string, pin: string, given: { otp?: string; otpProof?: string }) {
  assertPinAllowed(pin, role);
  const account = (await findAccounts(phone)).find((a) => a.role === role);
  // The code is checked even without an account, so an unknown number fails exactly like a wrong code.
  if (given.otpProof) await markOtpUsed(await checkProof(phone, "reset_pin", given.otpProof));
  else await consumeOtp(phone, "reset_pin", given.otp ?? "");
  if (!account) throw wrongCode();
  if (account.approval === "suspended") throw suspended();
  const hash = await hashPin(pin);
  const token = await transaction(account.id, async (db) => {
    await db.query(
      `update accounts set pin_hash = $2, pin_salt = null, pin_algo = 'argon2id', failed_attempts = 0,
         locked_until = null, phone_verified_at = coalesce(phone_verified_at, now()) where id = $1`,
      [account.id, hash]
    );
    await db.query("delete from sessions where account_id = $1", [account.id]);
    return createSession(account.id, phone, db);
  });
  await mirrorMember(account.id, pin);
  if (role === "client") await copyOldCases(phone);
  return { token, ...(await accountState(account.id, phone)) };
}

/** For a signed-in family member who registered before PINs existed. An existing PIN is never replaced here. */
export async function setFirstPin(accountId: string, pin: string) {
  assertPinAllowed(pin, "client");
  const hash = await hashPin(pin);
  const updated = await transaction(accountId, (db) =>
    db.query(
      `update accounts set pin_hash = $2, pin_salt = null, pin_algo = 'argon2id', failed_attempts = 0, locked_until = null
       where id = $1 and pin_hash is null returning id`,
      [accountId, hash]
    )
  );
  if (!updated.rows[0]) throw conflict("pin_exists", "A PIN is already set. Use Forgot PIN to change it.");
  await mirrorMember(accountId, pin);
}

export type RegisterInput = {
  role: Exclude<Role, "staff">;
  name: string;
  phone: string;
  state?: string;
  district?: string;
  lat?: number;
  lng?: number;
  districtNames?: string[];
  pin: string;
  otp?: string;
  otpProof?: string;
  source?: string;
  barState?: string;
  enrollment?: string;
  batchYear?: number;
  college?: string;
  course?: string;
  trainingLanguage?: LanguageCode;
  occupation?: string;
  skills?: string[];
  hours?: string;
  agree?: boolean;
  idKind?: "aadhaar" | "driving_licence";
};

export async function register(input: RegisterInput, idCard?: Express.Multer.File) {
  const { role, phone } = input;

  // Everything is checked before the OTP is used up, so a mistake does not cost a new code.
  assertPinAllowed(input.pin, role);
  await importFromSheet(role, phone);
  const existing = (await findAccounts(phone)).find((a) => a.role === role);
  if (existing?.approval === "suspended") throw suspended();
  if (existing?.pin_hash) throw registered();
  await assertRoleFree(phone, role);
  const at = role === "volunteer" && input.lat !== undefined && input.lng !== undefined ? { lat: input.lat, lng: input.lng } : null;
  if (at && !inIndia(at.lat, at.lng)) throw invalid("Your location is outside India");
  const place = at ? await findPlace(input.state, input.districtNames ?? []) : await resolvePlace(input.state ?? "", input.district ?? "");
  if (role === "advocate" && !idCard) throw invalid("A photo of your Bar Council ID is required", "req");
  if (role === "advocate" && !input.agree)
    throw invalid("Please accept the Terms and the Privacy Policy", "req");
  if (role === "volunteer" && (!idCard || !input.agree || !input.idKind))
    throw invalid("A photo of your Aadhaar card or driving licence and your agreement are required", "vol_id");
  if (role === "trainee" && (!input.college || !input.course)) throw invalid("College and course are required");
  if (role === "trainee" && !input.agree)
    throw invalid("Please accept the Terms and the Privacy Policy", "req");
  if ((role === "trainee" || role === "volunteer") && !input.trainingLanguage)
    throw invalid("Choose the training language", "req");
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

  // Check the code before any file is stored. Keep it unused until registration succeeds,
  // so a failed upload or save can be retried with the same code from the same phone.
  const otpId = input.otpProof
    ? await checkProof(phone, "register", input.otpProof)
    : await verifyOtp(phone, "register", input.otp ?? "");
  const pinHash = await hashPin(input.pin);
  const takesId = role === "advocate" || role === "volunteer";
  const stored: Stored[] = takesId && idCard ? await uploadFiles([idCard], "id-documents", `${input.name} - ${role} - ${phone.slice(-4)}`) : [];

  try {
    const accountId = await transaction(null, async (db) => {
      const personId = await upsertPerson(db, {
        phone,
        name: input.name,
        districtId: place.districtId,
        districtOther: place.districtOther,
        stateCode: place.stateCode,
        // Someone who already gave a district keeps it. The phone may be away from home.
        keepPlace: !!at,
      });
      await assertOnlyRole(db, personId, role);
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
      if (!id) throw registered();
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
          `insert into volunteer_profiles (account_id, occupation, skills, hours_per_week, training_language) values ($1, $2, $3, $4, $5)
           on conflict (account_id) do update set occupation = excluded.occupation, skills = excluded.skills,
             hours_per_week = excluded.hours_per_week, training_language = excluded.training_language`,
          [id, input.occupation || null, input.skills ?? [], input.hours || null, input.trainingLanguage]
        );
        if (at) await saveLastPlace(db, id, at);
      } else if (role === "trainee") {
        await db.query(
          `insert into trainee_profiles (account_id, college, course, training_language) values ($1, $2, $3, $4)
           on conflict (account_id) do update set college = excluded.college, course = excluded.course,
             training_language = excluded.training_language`,
          [id, input.college, input.course, input.trainingLanguage]
        );
      }
      if (stored[0]) {
        const fileId = await saveFileRow(db, stored[0], id);
        await db.query("insert into id_documents (account_id, kind, file_id) values ($1, $2, $3)", [
          id,
          role === "advocate" ? "bar_council_id" : (input.idKind ?? "photo_id"),
          fileId,
        ]);
      }
      const agreements =
        role === "volunteer"
          ? ["privacy", "volunteer_agreement"]
          : role === "advocate"
            ? ["privacy", "advocate_agreement"]
            : role === "trainee"
              ? ["privacy", "trainee_agreement"]
              : ["privacy"];
      for (const kind of agreements) {
        await db.query("insert into consents (account_id, kind, version) values ($1, $2, '1.0') on conflict do nothing", [id, kind]);
      }
      await db.query("update leads set person_id = $1 where phone = $2 and person_id is null", [personId, phone]);
      return id;
    });
    await markOtpUsed(otpId);
    await mirrorMember(accountId, input.pin);
    const token = await createSession(accountId, phone);
    return { token, ...(await accountState(accountId, phone)) };
  } catch (error) {
    await removeFiles(stored);
    throw error;
  }
}
