import { pool, one } from "../config/db";
import { env } from "../config/env";
import { importAll, type ImportReport } from "../services/sheet-import.service";
import { sheetOn } from "../services/sheet.service";

/**
 * npm run import:sheet              Shows what would be copied from the old app's Sheet. Nothing is saved.
 * npm run import:sheet -- --save    Copies it. Running it again adds only what is new.
 * The report holds counts and row codes, never a name or a number.
 */
const save = process.argv.includes("--save");

const WHY: Record<ImportReport["stuck"][number]["reason"], string> = {
  bad_phone: "not a valid mobile number",
  no_pin: "no PIN in the Sheet",
  repeated_row: "same number and role twice; the first row is used",
  second_role: "this number already has another role",
  removed_here: "this account was removed in the new app",
  code_taken: "another account already has this code",
  no_family_account: "no family account with this number",
  unknown_district: "district is not in the list",
  unknown_case_type: "type of matter is not in the list",
  no_date: "no readable date",
  error: "could not be saved, see the message above",
};

async function main() {
  if (!sheetOn()) throw new Error("The Sheet is not set up: SHEET_ID and the GOOGLE_* values are needed in .env (docs/DRIVE.md)");
  const now = await one("select (select count(*) from people) as people, (select count(*) from cases) as cases");
  console.log(`Database: ${new URL(env.databaseUrl).hostname} (${now.people} people, ${now.cases} matters now)`);
  console.log(save ? "Saving." : "Trial run: nothing is saved.");
  const report = await importAll(save, (done, of) => {
    if (done % 50 === 0 || done === of) console.log(`  ${done} of ${of} numbers`);
  });

  console.log(`\n${save ? "Copied" : "Would copy"}:`);
  console.table(report.members);
  console.log("Matters:", report.cases, " Updates added:", report.updates);
  console.log("\nFor the team to look at:");
  console.table(report.look);
  console.log(`Left out: ${report.stuck.length}`);
  for (const { code, reason } of report.stuck) console.log(`  ${code || "(no code)"}: ${WHY[reason]}`);
  if (!save) console.log("\nTo save, run: npm run import:sheet -- --save");
}

main()
  .catch((error) => {
    console.error("Import failed:", (error as Error).message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
