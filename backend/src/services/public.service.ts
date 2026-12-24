import { one, query } from "../config/db";
import { env } from "../config/env";
import { normalizePhone } from "../utils/phone";

/** Help numbers from `.env`. Invalid or blank values are left out; nothing is invented. */
export function supportContacts() {
  return {
    phone: env.supportPhone ? normalizePhone(env.supportPhone) : null,
    whatsapp: env.supportWhatsapp ? normalizePhone(env.supportWhatsapp) : null,
  };
}

export const publicStats = () =>
  one(
    `select cases, advocates, volunteers, trainees,
       (select count(*) from accounts a join people p on p.id = a.person_id
        where a.role = 'client' and a.deleted_at is null and p.deleted_at is null and not p.is_test) as families
     from public_counts`
  );

export const track = (event: string, source: string) =>
  query(
    `insert into traffic_daily as t (day, event, source, total)
     values ((now() at time zone 'Asia/Kolkata')::date, $1, $2, 1)
     on conflict (day, event, source) do update set total = t.total + 1`,
    [event, source]
  );

export type Lead = { firstName: string; lastName?: string; phone: string; email?: string; message?: string; page?: string };

/** The website contact form. */
export async function createLead(input: Lead) {
  const name = [input.firstName, input.lastName].filter(Boolean).join(" ");
  // The same form pressed twice is one enquiry.
  const again = await one(
    "select id from leads where phone = $1 and coalesce(message,'') = $2 and created_at > now() - interval '10 minutes'",
    [input.phone, input.message ?? ""]
  );
  if (again) return;
  await query(
    `insert into leads (channel, wants, full_name, phone, email, message, page, person_id)
     values ('website', 'contact', $1, $2, $3, $4, $5, (select id from people where phone = $2))`,
    [name, input.phone, input.email || null, input.message || null, input.page || null]
  );
}

/** Opened by the QR code on a Seva Sathi's ID card. */
export async function verifyCard(cardNo: string) {
  const row = await one(
    `select p.full_name as name, d.name as district, s.name as state,
            (c.revoked_at is null and a.approval = 'approved' and a.deleted_at is null and c.issued_at > now() - interval '1 year') as valid,
            to_char((c.issued_at + interval '1 year') at time zone 'Asia/Kolkata', 'DD-MM-YYYY') as "validTill"
     from id_cards c join accounts a on a.id = c.account_id join people p on p.id = a.person_id
     left join districts d on d.id = p.district_id left join states s on s.code = d.state_code
     where upper(c.card_no) = upper($1)`,
    [cardNo]
  );
  return row;
}
