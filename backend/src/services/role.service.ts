import { sheetRoles } from "./sheet.service";
import { findAccounts, otherRole, type Role } from "./user.service";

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
