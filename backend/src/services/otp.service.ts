import { one, query, transaction } from "../config/db";
import { AppError, badRequest } from "../utils/errors";
import { checkOtpCode, sendOtpSms } from "./sms.service";

export type OtpPurpose = "login" | "register" | "reset_pin";

const RESEND_SECONDS = 30;
const PER_15_MINUTES = 3;
const PER_DAY = 10;
const MAX_ATTEMPTS = 5;
const VALID_MINUTES = 10;

const limit = (message: string) => new AppError(429, "otp_limit", message);

export async function requestOtp(phone: string, purpose: OtpPurpose, voice: boolean) {
  // The lock stops two quick taps from both getting past the limits.
  const id = await transaction(null, async (db) => {
    await db.query("select pg_advisory_xact_lock(hashtext($1))", [`otp:${phone}`]);
    const { rows } = await db.query<{ recent: number; quarter: number; day: number }>(
      `select count(*) filter (where created_at > now() - make_interval(secs => $2)) as recent,
              count(*) filter (where created_at > now() - interval '15 minutes') as quarter,
              count(*) as day
       from otp_requests where phone = $1 and created_at > now() - interval '1 day'`,
      [phone, RESEND_SECONDS]
    );
    const used = rows[0]!;
    if (used.recent > 0) throw limit(`Please wait ${RESEND_SECONDS} seconds before asking for another code`);
    if (used.quarter >= PER_15_MINUTES) throw limit("Too many codes asked. Try again after 15 minutes.");
    if (used.day >= PER_DAY) throw limit("Too many codes asked today. Try again tomorrow.");
    const inserted = await db.query<{ id: string }>(
      "insert into otp_requests (phone, purpose) values ($1, $2) returning id",
      [phone, purpose]
    );
    return inserted.rows[0]!.id;
  });
  const providerSession = await sendOtpSms(phone, voice);
  await query("update otp_requests set provider_session = $2 where id = $1", [id, providerSession]);
}

/** Checks the latest code sent to this number for this purpose. A code works only once. */
export async function consumeOtp(phone: string, purpose: OtpPurpose, code: string) {
  if (!/^\d{4,6}$/.test(code)) throw badRequest("otp_wrong", "Wrong or expired code");
  const latest = await one<{ id: string; provider_session: string }>(
    `select id, provider_session from otp_requests
     where phone = $1 and purpose = $2 and used_at is null and provider_session is not null
       and created_at > now() - make_interval(mins => $3)
     order by created_at desc limit 1`,
    [phone, purpose, VALID_MINUTES]
  );
  if (!latest) throw badRequest("otp_wrong", "Wrong or expired code. Ask for a new code.");
  const attempt = await one(
    "update otp_requests set attempts = attempts + 1 where id = $1 and attempts < $2 returning id",
    [latest.id, MAX_ATTEMPTS]
  );
  if (!attempt) throw limit("Too many wrong attempts. Ask for a new code.");
  if (!(await checkOtpCode(latest.provider_session, code))) throw badRequest("otp_wrong", "Wrong or expired code");
  const used = await one("update otp_requests set used_at = now() where id = $1 and used_at is null returning id", [latest.id]);
  if (!used) throw badRequest("otp_wrong", "This code was already used");
}
