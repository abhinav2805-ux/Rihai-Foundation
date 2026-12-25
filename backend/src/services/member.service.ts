import { one, transaction } from "../config/db";
import { AppError, forbidden, invalid } from "../utils/errors";
import { removeFiles, saveFileRow, uploadFiles } from "./storage.service";
import { getUser } from "./user.service";
import type { Auth } from "./session.service";

/** A Seva Sathi who came from the old app, or was added by the team, accepts the agreement themselves. */
export async function acceptAgreement(auth: Auth) {
  if (auth.role !== "volunteer") throw forbidden("Only a Seva Sathi accepts this agreement");
  await transaction(auth.accountId, (db) =>
    db.query("insert into consents (account_id, kind, version) values ($1, 'volunteer_agreement', '1.0') on conflict do nothing", [
      auth.accountId,
    ])
  );
  return { agreed: true };
}

/** Advocate or Seva Sathi adds or replaces the ID card photo from their home screen. */
export async function uploadIdDocument(auth: Auth, file: Express.Multer.File | undefined, input: { agree?: boolean; enrollment?: string }) {
  if (auth.role !== "advocate" && auth.role !== "volunteer") throw forbidden("Only advocates and Seva Sathis upload an ID card");
  if (!file) throw invalid("Add a photo of the ID card", "idcard");
  const accountId = auth.accountId!;
  if (auth.role === "volunteer") {
    const agreed = await one("select 1 from consents where account_id = $1 and kind = 'volunteer_agreement'", [accountId]);
    if (!agreed && !input.agree) throw invalid("Please accept the Seva Sathi agreement first", "vol_id");
  }
  const stored = await uploadFiles([file], "id-documents", `${auth.role} - ${auth.phone}`);
  try {
    await transaction(accountId, async (db) => {
      const fileId = await saveFileRow(db, stored[0]!, accountId);
      await db.query("insert into id_documents (account_id, kind, file_id) values ($1, $2, $3)", [
        accountId,
        auth.role === "advocate" ? "bar_council_id" : "photo_id",
        fileId,
      ]);
      if (auth.role === "volunteer" && input.agree) {
        await db.query(
          "insert into consents (account_id, kind, version) values ($1, 'volunteer_agreement', '1.0') on conflict do nothing",
          [accountId]
        );
      }
      if (auth.role === "advocate" && input.enrollment) {
        await db.query("update advocate_profiles set enrollment_no = $2 where account_id = $1", [accountId, input.enrollment]);
      }
    });
  } catch (error) {
    await removeFiles(stored);
    if ((error as { code?: string }).code === "23505") throw new AppError(409, "exists", "This enrolment number is already registered");
    throw error;
  }
  return getUser(accountId);
}
