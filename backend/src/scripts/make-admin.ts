import { pool, transaction } from "../config/db";
import { newCode } from "../utils/crypto";
import { normalizePhone } from "../utils/phone";
import { assertOnlyRole } from "../services/user.service";

/** npm run make-admin -- 98XXXXXXXX "Full Name"   Then set the staff PIN with "Forgot PIN" (role staff). */
async function main() {
  const phone = normalizePhone(process.argv[2]);
  const name = process.argv[3]?.trim();
  if (!phone) throw new Error('Usage: npm run make-admin -- 98XXXXXXXX "Full Name"');
  await transaction(null, async (db) => {
    let person = (await db.query<{ id: string }>("select id from people where phone = $1 for update", [phone])).rows[0];
    if (!person) {
      if (!name) throw new Error("This number is new: give the full name as well");
      person = (await db.query<{ id: string }>("insert into people (phone, full_name) values ($1, $2) returning id", [phone, name])).rows[0]!;
    }
    await assertOnlyRole(db, person.id, "staff");
    await db.query(
      `insert into accounts (person_id, role, staff_level, user_code, approval) values ($1, 'staff', 'owner', $2, 'approved')
       on conflict (person_id, role) do update set approval = 'approved', deleted_at = null`,
      [person.id, newCode("S")]
    );
  });
  console.log(`Admin ready for number ending ${phone.slice(-4)}.`);
}

main()
  .catch((error) => {
    console.error((error as Error).message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
