import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from "@/constants/auth";
import { useSession } from "@/context/session";
import type { Messages } from "@/i18n/en";
import { messagesFor } from "@/i18n/more";
import { ApiError } from "@/services/api";
import type { PinProblem } from "@/utils/pin";

export type { Messages };

/** Text in the saved language (Hindi until the user picks another). */
export function useT(): Messages {
  return messagesFor(useSession().language);
}

/** Turns a failed request into text in the user's language, using the server's error code, never its wording. */
export function errorText(t: Messages, error: unknown): string {
  if (!(error instanceof ApiError)) return t.errors.generic;
  switch (error.code) {
    case "network":
      return t.errors.network;
    case "wrong":
      return t.errors.wrongPin;
    case "locked":
      return t.errors.locked;
    case "suspended":
      return t.errors.suspended;
    case "otp_wrong":
      return t.errors.codeWrong;
    case "otp_limit":
      return t.errors.codeLimit;
    case "otp_fail":
    case "otp_off":
      return t.errors.codeSendFailed;
    case "rate_limit":
      return t.errors.rateLimit;
    case "pin_format":
      return t.errors.pinFormat(PIN_MIN_LENGTH, PIN_MAX_LENGTH);
    case "pin_weak":
      return t.errors.pinWeak;
    case "exists":
      return t.errors.alreadyRegistered;
    case "other_role":
      return t.errors.otherRole;
    case "pin_exists":
      return t.errors.pinExists;
    case "auth":
      return t.errors.signInAgain;
    case "req":
      return t.errors.checkDetails;
    case "database":
      return t.errors.database;
    case "storage_off":
      return t.errors.storageOff;
    case "upload_failed":
      return t.errors.uploadFailed;
    case "bad_file":
    case "big":
      return t.errors.badFile;
    case "file_read":
      return t.errors.couldNotReadFile;
    case "vol_id":
      return t.errors.sathiId;
    case "id_required":
      return t.errors.idRequired;
    case "agreement_required":
      return t.errors.agreementRequired;
    case "summary_required":
      return t.errors.summaryRequired;
    case "summary_private":
      return t.errors.summaryPrivate;
    case "closed":
    case "case_closed":
      return t.errors.caseClosed;
    case "visit_started":
      return t.errors.visitStarted;
    case "visit_expired":
      return t.errors.visitExpired;
    case "visit_early":
      return t.errors.visitEarly;
    case "matter_needed":
      return t.errors.matterNeeded;
    case "papers_reason":
      return t.errors.papersReason;
    case "visit_taken":
      return t.errors.visitTaken;
    case "visit_far":
      return t.errors.visitFar;
    case "visit_open":
      return t.errors.visitOpen;
    case "visit_locked":
      return t.errors.visitLocked;
    case "bad_state":
      return t.errors.badState;
    case "training_locked":
      return t.errors.trainingLocked;
    case "test_limit":
      return t.errors.testLimit;
    case "test_not_ready":
      return t.errors.testNotReady;
    case "answers_missing":
      return t.errors.answersMissing;
    case "video_link":
      return t.teamTraining.badLink;
    case "not_approved":
      return t.errors.notApproved;
    default:
      return t.errors.generic;
  }
}

export function pinProblemText(t: Messages, problem: PinProblem, length?: number): string | null {
  if (problem === "format") return t.errors.pinFormat(length ?? PIN_MIN_LENGTH, length ?? PIN_MAX_LENGTH);
  if (problem === "weak") return t.errors.pinWeak;
  return null;
}
