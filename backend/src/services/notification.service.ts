import { query, type Db } from "../config/db";

export type NotificationType =
  | "advocate_appointed"
  | "documents_required"
  | "hearing_scheduled"
  | "case_under_review"
  | "general";

// Added to every WhatsApp message the team sends on the foundation's behalf.
const SIGNATURE = [
  "— रिहाई फाउंडेशन",
  "https://rihaifoundation.com/app",
  "WhatsApp: https://whatsapp.com/channel/0029Vb81bpr5fM5TDHw5VA43",
  "Instagram: https://instagram.com/rihaifoundation",
  "YouTube: https://youtube.com/@rihaifoundation",
].join("\n");

/**
 * Adds an in-app notification and, when `whatsapp` is true, a WhatsApp message waiting in the team's outbox
 * (a person sends it; the server never messages anyone by itself).
 */
export async function notify(
  db: Db,
  input: { accountId: string; caseId: string | null; type: NotificationType; title: string; message: string; whatsapp?: boolean }
) {
  await db.query(
    `insert into notifications (account_id, case_id, channel, type, title, message, status, sent_at)
     values ($1, $2, 'app', $3, $4, $5, 'sent', now())`,
    [input.accountId, input.caseId, input.type, input.title, input.message]
  );
  if (!input.whatsapp) return;
  const { rows } = await db.query<{ full_name: string; phone: string }>(
    `select p.full_name, p.phone from accounts a join people p on p.id = a.person_id
     where a.id = $1 and not p.do_not_contact
       and (a.role <> 'client' or exists (
         select 1 from consents c where c.account_id = a.id and c.kind = 'whatsapp_updates'
       ))`,
    [input.accountId]
  );
  const to = rows[0];
  if (!to) return;
  const text = `${input.message}\n\n${SIGNATURE}`;
  await db.query(
    `insert into notifications (account_id, case_id, channel, type, title, message, to_name, to_phone, whatsapp_link, status)
     values ($1, $2, 'whatsapp', $3, $4, $5, $6, $7, $8, 'queued')`,
    [input.accountId, input.caseId, input.type, input.title, text, to.full_name, to.phone, `https://wa.me/91${to.phone}?text=${encodeURIComponent(text)}`]
  );
}

export const listNotifications = async (accountId: string) =>
  (
    await query(
      `select id, coalesce(type, 'general') as type, coalesce(title, 'Rihai Foundation') as title, message,
              created_at as "createdAt", read_at is not null as read, case_id as "caseId"
       from notifications where account_id = $1 and channel = 'app' order by created_at desc limit 100`,
      [accountId]
    )
  ).map((n) => ({ ...n, caseId: n.caseId ?? undefined }));

export const markAllRead = (accountId: string) =>
  query("update notifications set read_at = now() where account_id = $1 and channel = 'app' and read_at is null", [accountId]);

export const markRead = async (accountId: string, id: string) =>
  (
    await query("update notifications set read_at = coalesce(read_at, now()) where id = $2 and account_id = $1 and channel = 'app' returning id", [
      accountId,
      id,
    ])
  ).length > 0;
