import { one, query } from "../config/db";

/**
 * Records that someone wants their account and data deleted. Nothing is removed here: the request lands in the
 * team's enquiries, so a person confirms who is asking before anything is deleted.
 */
export async function requestDeletion(input: { phone: string; name?: string; source: "app" | "web" }) {
  const open = await one(
    `select id from leads where phone = $1 and details->>'type' = 'account_deletion'
     and status not in ('closed','declined') and deleted_at is null`,
    [input.phone]
  );
  if (open) return;
  await query(
    `insert into leads (channel, wants, full_name, phone, message, details, person_id)
     values ($1, 'other', coalesce((select full_name from people where phone = $2), $3), $2, $4,
             jsonb_build_object('type', 'account_deletion'), (select id from people where phone = $2))`,
    [
      input.source === "web" ? "website" : "other",
      input.phone,
      input.name ?? null,
      `ACCOUNT DELETION REQUEST (${input.source}). Confirm with this number before deleting anything.`,
    ]
  );
}
