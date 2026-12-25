import { one, query, transaction } from "../config/db";
import { paymentStepAllowed } from "../rules/team";
import { conflict, invalid, notFoundError } from "../utils/errors";
import { newCode } from "../utils/crypto";

const RECEIPT = `select p.receipt_no as "receiptNo", p.created_at as date, p.donor_code as "donorId", p.payer_name as name,
  p.payer_phone as phone, p.payer_email as email, s.name as state, p.amount, p.utr, p.status = 'verified' as verified, p.status
  from payments p left join states s on s.code = p.state_code`;

export type Donation = { name: string; phone: string; state: string; email?: string; amount: number; utr: string };

/** Records a UPI / bank donation. It stays "pending" until the team matches the UTR with the bank statement. */
export async function createDonation(input: Donation) {
  const state = await one<{ code: string }>("select code from states where lower(name) = lower($1) or code = upper($1)", [input.state]);
  if (!state) throw invalid("Choose a state from the list");
  const receiptNo = await transaction(null, async (db) => {
    const { rows } = await db.query<{ period: string }>("select to_char(now() at time zone 'Asia/Kolkata', 'YYYY/MM') as period");
    const period = rows[0]!.period;
    const donor = await db.query<{ donor_code: string }>(
      "select donor_code from payments where payer_phone = $1 and donor_code is not null order by created_at limit 1",
      [input.phone]
    );
    const counter = await db.query<{ last_no: number }>(
      `insert into receipt_counters as c (period, last_no) values ($1, 1)
       on conflict (period) do update set last_no = c.last_no + 1 returning last_no`,
      [period]
    );
    const number = `RF/${period}/${String(counter.rows[0]!.last_no).padStart(4, "0")}`;
    const inserted = await db.query(
      `insert into payments (receipt_no, donor_code, purpose, person_id, payer_name, payer_phone, payer_email, state_code, amount, utr)
       values ($1, $2, 'donation', (select id from people where phone = $3), $4, $3, $5, $6, $7, $8)
       on conflict (upper(utr)) where utr is not null and status <> 'failed' do nothing returning id`,
      [number, donor.rows[0]?.donor_code ?? newCode("RFD", 3), input.phone, input.name, input.email || null, state.code, input.amount, input.utr]
    );
    // Rolls the receipt number back as well, so no number is skipped.
    if (!inserted.rowCount) throw conflict("dup_utr", "A receipt already exists for this UTR");
    return number;
  });
  return one(`${RECEIPT} where p.receipt_no = $1`, [receiptNo]);
}

export async function getReceipt(receiptNo: string, phone: string) {
  const row = await one(`${RECEIPT} where upper(p.receipt_no) = upper($1) and p.payer_phone = $2`, [receiptNo, phone]);
  if (!row) throw notFoundError("Receipt not found. Check the number and mobile.");
  return row;
}

export const listPayments = (status: string | undefined, page: number, limit: number) =>
  query(
    `select p.id, p.receipt_no as "receiptNo", p.purpose, p.payer_name as name, p.payer_phone as phone, p.amount, p.utr,
            p.method, p.status, p.created_at as created, p.verified_at as "verifiedAt", p.team_note as "teamNote",
            count(*) over () as "totalCount"
     from payments p where ($1::text is null or p.status = $1) order by p.created_at desc, p.id limit $2 offset $3`,
    [status ?? null, limit, (page - 1) * limit]
  );

export async function verifyPayment(staffId: string, id: string, status: "verified" | "failed" | "refunded", note?: string) {
  if ((status === "failed" || status === "refunded") && !note?.trim()) throw invalid("A note is required", "req");
  const row = await transaction(staffId, async (db) => {
    const current = (await db.query<{ status: string }>("select status from payments where id = $1 for update", [id])).rows[0];
    if (!current) throw notFoundError("Payment not found");
    if (!paymentStepAllowed(current.status, status)) throw conflict("bad_state", "That payment change is not allowed");
    const result = await db.query(
      `update payments set status = $2, verified_by = $3, verified_at = case when $2 = 'verified' then now() else verified_at end,
         team_note = coalesce($4, team_note)
       where id = $1 returning id, receipt_no as "receiptNo", status`,
      [id, status, staffId, note ?? null]
    );
    return result.rows[0];
  });
  if (!row) throw notFoundError("Payment not found");
  return row;
}
