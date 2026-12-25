import { sheetRoles } from "./sheet.service";
import { findAccounts, otherRole, registered, type Role } from "./user.service";

/**
 * One mobile number holds one role, here and in the old app's Sheet. Someone who already has this role may go on.
 * This answers early, before a code, a file or a long form is spent. `assertOnlyRole` repeats it inside the save.
 */
export async function assertRoleFree(phone: string, role: Role) {
  const accounts = await findAccounts(phone);
  if (accounts.some((a) => a.role === role)) return;
  if (accounts.length) throw otherRole();
  const old = await sheetRoles(phone);
  if (old.length && !old.some((r) => r.role === role)) throw otherRole();
}

/**
 * Asked before a sign-up code is sent, so no SMS goes to a number that already has an account. An account without a
 * PIN (the team registered the family) still gets its code: that is how the first PIN is set.
 */
export async function assertCanSignUp(phone: string, role: Role) {
  const accounts = await findAccounts(phone);
  const own = accounts.find((a) => a.role === role);
  if (own?.pin_hash) throw registered();
  if (!own && accounts.length) throw otherRole();
  const old = await sheetRoles(phone);
  if (old.some((r) => r.role === role && r.hasPin)) throw registered();
  if (!own && old.length && !old.some((r) => r.role === role)) throw otherRole();
}
