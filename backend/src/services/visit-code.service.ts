import { transaction } from "../config/db";
import { VISIT } from "../config/visit";
import { visitCodeState, type CodeState } from "../rules/visit";
import { sameText } from "../utils/crypto";
import { conflict } from "../utils/errors";
import { notify } from "./notification.service";
import type { Auth } from "./session.service";
import { onMine, saveCode } from "./visit-journey.service";
import { lockOwnVisit } from "./visit.service";

type LiveCode = { code: string | null; code_expires_at: Date | null; wrong_tries: number };

/** The answer never holds the code. A wrong try is counted even though the visit does not move on. */
export async function checkCode(auth: Auth, visitId: string, typed: string): Promise<{ verified: boolean; state?: CodeState; triesLeft?: number }> {
  return onMine(auth, visitId, async (db, visit) => {
    if (visit.status !== "Arrived") throw conflict("visit_locked", "This visit has moved on. Please look again");
    if (visit.code_verified_at) return { verified: true };
    const live = (
      await db.query<LiveCode>("select code, code_expires_at, wrong_tries from visit_live where visit_id = $1 for update", [visitId])
    ).rows[0];
    const state = live?.code ? visitCodeState(live.code_expires_at, live.wrong_tries, new Date()) : "expired";
    if (!live?.code || state !== "valid") return { verified: false, state };
    if (!sameText(live.code, typed)) {
      await db.query("update visit_live set wrong_tries = wrong_tries + 1 where visit_id = $1", [visitId]);
      const triesLeft = VISIT.maxWrongTries - live.wrong_tries - 1;
      return { verified: false, state: triesLeft > 0 ? "valid" : "locked", triesLeft };
    }
    await db.query("update visits set code_verified_at = now() where id = $1", [visitId]);
    await db.query("delete from visit_live where visit_id = $1", [visitId]);
    await notify(db, {
      accountId: visit.family_id,
      caseId: visit.case_id,
      type: "general",
      title: "The code is right",
      message: "The Seva Sathi at your door is the right person. आपके घर आए सेवा साथी सही व्यक्ति हैं।",
    });
    return { verified: true };
  });
}

/** The family asks for a fresh code while the Seva Sathi is at the door. The old one stops working. */
export async function newCodeForFamily(accountId: string, visitId: string) {
  return transaction(accountId, async (db) => {
    const visit = await lockOwnVisit(db, accountId, visitId);
    if (visit.status !== "Arrived" || visit.code_verified_at) throw conflict("visit_locked", "This visit has moved on. Please look again");
    await saveCode(db, visitId);
    return { made: true };
  });
}
