import { z } from "zod";
import { LANGUAGES } from "../config/training";
import { VISIT } from "../config/visit";
import { normalizePhone } from "../utils/phone";

// Form-data (file uploads) sends everything as text, so numbers and booleans are read from text too.
const blank = (v: unknown) => (v === "" || v === null ? undefined : v);
const text = (max: number) => z.string({ error: "Please fill all required details" }).trim().min(1, "Please fill all required details").max(max);
const optionalText = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());
const flag = z.preprocess((v) => {
  const s = typeof v === "string" ? v.trim().toLowerCase() : v;
  if (s === "true" || s === "1" || s === "yes" || s === "on") return true;
  if (s === "false" || s === "0" || s === "no") return false;
  return blank(s);
}, z.boolean().optional());

export const phone = z.coerce
  .string()
  .transform((v) => normalizePhone(v))
  .refine((v): v is string => v !== null, "Enter a valid 10-digit mobile number");

// Length and strength are checked by assertPinAllowed (utils/pin), which also knows the staff rule.
const pin = z.coerce.string().regex(/^\d+$/, "Enter a PIN using numbers only");
const code = z.coerce.string().regex(/^\d{4,6}$/, "Enter the code you received");
const name = z.string({ error: "Enter the full name" }).trim().min(2, "Enter the full name").max(100);
const memberRole = z.enum(["client", "advocate", "volunteer", "trainee"]);
const loginRole = z.enum(["client", "advocate", "volunteer", "trainee", "staff"]);
const uuid = z.uuid("Invalid id");

export const otpSend = z.object({
  phone,
  purpose: z.enum(["login", "register", "reset_pin"]).default("login"),
  // The role being registered or reset. Not used for `login`, which is for families only.
  role: z.preprocess(blank, loginRole.optional()),
  voice: flag,
}).refine((v) => v.purpose === "login" || !!v.role, { path: ["role"], message: "Choose a role" });
export const otpVerify = z.object({ phone, code, purpose: z.enum(["login", "register", "reset_pin"]).default("login") });
export const login = z.object({ role: loginRole, phone, pin: z.coerce.string().max(6) });
// The proof from /auth/otp/verify (purpose register or reset_pin). A plain code is still accepted.
const otpOrProof = {
  otpProof: z.preprocess(blank, z.string().max(100).optional()),
  otp: z.preprocess(blank, code.optional()),
};
const hasOtp = (v: { otp?: string; otpProof?: string }) => !!(v.otp || v.otpProof);
const needOtp = { path: ["otp"], message: "Enter the code you received" };
export const pinReset = z.object({ role: loginRole, phone, pin, ...otpOrProof }).refine(hasOtp, needOtp);
export const pinSet = z.object({ pin });

export const register = z.object({
  role: memberRole,
  name,
  phone,
  state: optionalText(60),
  district: optionalText(60),
  // A Seva Sathi sends the phone's place instead of a typed address. `districtNames` is what the phone calls it.
  lat: z.preprocess(blank, z.coerce.number().gte(-90).lte(90).optional()),
  lng: z.preprocess(blank, z.coerce.number().gte(-180).lte(180).optional()),
  districtNames: z.preprocess(
    (v) => (typeof v === "string" ? v.split(";").map((s) => s.trim()).filter(Boolean) : v),
    z.array(z.string().max(60)).max(5).optional()
  ),
  pin,
  ...otpOrProof,
  source: z.preprocess(blank, z.string().toLowerCase().regex(/^[a-z0-9_]{1,30}$/).optional()),
  barState: optionalText(60),
  enrollment: optionalText(40),
  batchYear: z.preprocess(blank, z.coerce.number().int().min(1950).max(2100).optional()),
  college: optionalText(120),
  course: optionalText(60),
  trainingLanguage: z.preprocess(blank, z.enum(LANGUAGES).optional()),
  occupation: optionalText(60),
  skills: z.preprocess(
    (v) => (typeof v === "string" ? v.split(";").map((s) => s.trim()).filter(Boolean) : v),
    z.array(z.string().max(100)).max(10).optional()
  ),
  hours: optionalText(30),
  agree: flag,
  idKind: z.preprocess(blank, z.enum(["aadhaar", "driving_licence"]).optional()),
})
  .refine(hasOtp, needOtp)
  .refine((v) => (v.state && v.district) || (v.role === "volunteer" && v.lat !== undefined && v.lng !== undefined), {
    path: ["state"],
    message: "Please fill all required details",
  });

const profileFields = { fullName: name, state: text(60), district: text(60) };
export const profileUpdate = z.object(profileFields);
export const whatsappConsent = z.object({ whatsappUpdates: z.boolean() });
export const profileCreate = z.object({
  ...profileFields,
  pin,
  consent: z.object({
    termsVersion: text(20),
    privacyAccepted: z.boolean(),
    whatsappUpdates: z.boolean().default(false),
  }, { error: "Please give consent to continue" }),
});

const caseFields = {
  caseType: text(60),
  personInCustody: text(100),
  relation: optionalText(60),
  state: text(60),
  district: text(60),
  policeStation: optionalText(120),
  firNumber: optionalText(60),
  sections: optionalText(300),
  description: text(5000),
  courtName: optionalText(200),
  courtCaseNo: optionalText(100),
  cnrNumber: optionalText(30),
  nextDate: z.preprocess(
    blank,
    z.iso
      .date("Next date must be YYYY-MM-DD")
      .refine((value) => value >= new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), {
        message: "Next date must be today or later",
      })
      .optional()
  ),
  inCustody: z.preprocess(blank, z.enum(["yes", "no", "not_sure"]).optional()),
  jailName: optionalText(120),
  guardianName: optionalText(100),
  alternatePhone: z.preprocess(blank, phone.optional()),
  source: z.preprocess(blank, z.string().toLowerCase().regex(/^[a-z0-9_]{1,30}$/).optional()),
};
const position = { lat: z.coerce.number().gte(-90).lte(90), lng: z.coerce.number().gte(-180).lte(180) };
export const visitBody = z.object({
  ...position,
  accuracy: z.preprocess(blank, z.coerce.number().nonnegative().optional()),
  house: text(120),
  area: text(120),
  landmark: optionalText(120),
  pinCode: z.coerce.string().regex(/^[0-9]{6}$/, "Enter a 6-digit PIN code"),
  slotStart: z.string().trim().min(1, "Choose a visit time from the list"),
});
export const visitPosition = z.object(position);
export const visitNearby = z.object({
  ...position,
  km: z.coerce.number().int().min(VISIT.minKm).max(VISIT.maxKm).default(VISIT.defaultKm),
});
export const visitArrive = z.object({
  lat: z.preprocess(blank, position.lat.optional()),
  lng: z.preprocess(blank, position.lng.optional()),
  reason: optionalText(300),
});
export const visitAlert = z.object({ lat: z.preprocess(blank, position.lat.optional()), lng: z.preprocess(blank, position.lng.optional()) });
export const visitCode = z.object({ code: z.coerce.string().trim().regex(/^[0-9]{6}$/, "Enter the 6-digit code") });
export const visitReason = z.object({ reason: text(500) });
export const newCase = z.object(caseFields);
export const visitDetails = z.object({
  policeStation: caseFields.policeStation,
  firNumber: caseFields.firNumber,
  sections: caseFields.sections,
  courtName: caseFields.courtName,
  courtCaseNo: caseFields.courtCaseNo,
  cnrNumber: caseFields.cnrNumber,
  nextDate: caseFields.nextDate,
  description: optionalText(5000),
});
export const visitFinish = z.object({ reason: optionalText(300) });
export const adminNewCase = z.object({ ...caseFields, name, phone, leadId: z.preprocess(blank, uuid.optional()) });
export const memberDocument = z.object({ kind: z.enum(["bar_council_id", "aadhaar", "driving_licence", "photo_id", "college_id"]) });
export const reviewCheck = z.object({
  status: z.enum(["checked", "returned"]),
  note: optionalText(1000),
});
export const newLead = z.object({
  channel: z.enum(["whatsapp", "call", "instagram", "facebook", "linkedin", "website", "google_form", "other"]),
  wants: z.enum(["legal_help", "advocate", "volunteer", "trainee", "contact", "other"]),
  name: optionalText(100),
  phone: z.preprocess(blank, phone.optional()),
  message: optionalText(2000),
  state: optionalText(60),
  district: optionalText(60),
});

export const newUpdate = z.object({
  type: z.enum(["hearing", "order", "bail", "docs", "general", "closed"]),
  hearingDate: z.preprocess(blank, z.iso.date("Hearing date must be YYYY-MM-DD").optional()),
  note: optionalText(2000),
  visibleToFamily: flag,
});

export const memberAgreement = z.object({ agree: z.literal(true, "Please accept the agreement") });
export const idDocument = z.object({ agree: flag, enrollment: optionalText(40) });
export const assignmentResponse = z.object({ status: z.enum(["accepted", "declined"]) });
export const caseReview = z.object({ summary: text(5000) });

export const districtsQuery = z.object({ state: text(60) });
export const stationsQuery = z.object({ state: text(60), district: text(60) });

export const trackEvent = z.object({
  event: z.string().regex(/^[a-z0-9_]{1,30}$/),
  src: z.preprocess(blank, z.string().toLowerCase().regex(/^[a-z0-9_]{1,30}$/).default("direct")),
});
export const lead = z.object({
  firstName: text(60),
  lastName: optionalText(60),
  phone,
  email: z.preprocess(blank, z.email("Enter a valid email").optional()),
  message: optionalText(2000),
  page: optionalText(200),
});
export const donation = z.object({
  name,
  phone,
  state: text(60),
  email: z.preprocess(blank, z.email("Enter a valid email").optional()),
  amount: z.coerce.number().min(251, "Minimum amount is ₹251").max(1_000_000),
  utr: z.coerce
    .string()
    .transform((v) => v.replace(/[^A-Za-z0-9]/g, "").toUpperCase())
    .refine((v) => /^[A-Z0-9]{12,22}$/.test(v), "Enter the 12-digit UTR number"),
});
export const receiptQuery = z.object({ receiptNo: text(30), phone });
export const cardQuery = z.object({ cardNo: text(30) });

export const idParam = z.object({ id: uuid });

const paging = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
};
const q = z.preprocess(blank, z.string().trim().max(60).optional());
const districtId = z.preprocess(blank, z.coerce.number().int().positive().optional());
const CASE_STATUS = ["New", "Under review", "Advocate assigned", "In progress", "Hearing scheduled", "Bail granted", "Closed", "Declined"] as const;
const LEAD_STATUS = ["new", "contacted", "waiting_papers", "registered", "declined", "closed"] as const;

const placeName = z.preprocess(blank, z.string().trim().max(60).optional());
export const caseList = z.object({
  ...paging, q, districtId, state: placeName, district: placeName,
  status: z.preprocess(blank, z.enum(CASE_STATUS).optional()), unassigned: flag,
  missing: z.preprocess(blank, z.enum(["advocate", "volunteer", "trainee"]).optional()),
});
export const memberList = z.object({
  ...paging, q, districtId, state: placeName, district: placeName,
  role: z.preprocess(blank, memberRole.optional()),
  approval: z.preprocess(blank, z.enum(["not_needed", "pending", "approved", "rejected", "suspended"]).optional()),
  sort: z.preprocess(blank, z.enum(["newest", "fewest_cases"]).optional()),
});
export const leadList = z.object({
  ...paging, q, state: placeName, district: placeName, due: flag,
  status: z.preprocess(blank, z.enum(LEAD_STATUS).optional()),
  wants: z.preprocess(blank, z.enum(["legal_help", "advocate", "volunteer", "trainee", "contact", "other"]).optional()),
});
export const paymentList = z.object({ ...paging, status: z.preprocess(blank, z.enum(["pending", "verified", "failed", "refunded"]).optional()) });
export const visitList = z.object({ ...paging, view: z.enum(["waiting", "confirmed", "missed", "hold", "help", "done"]).default("waiting") });
export const visitConfirm = z.object({ accountId: uuid });
export const outboxList = z.object({ ...paging, status: z.enum(["queued", "sent", "failed"]).default("queued") });

export const approval = z.object({ approval: z.enum(["approved", "pending", "rejected", "suspended"]), note: optionalText(500) });
export const documentReview = z.object({
  status: z.enum(["accepted", "rejected"]),
  last4: z.preprocess(blank, z.string().regex(/^[0-9A-Z]{4}$/, "Only the last 4 characters").optional()),
});
const memberId = z.preprocess((v) => (v === "" ? null : v), uuid.nullable().optional());
export const assignment = z.object({ advocateId: memberId, volunteerId: memberId, traineeId: memberId, shareContact: z.boolean().optional() });
export const casePatch = z.object({
  status: z.enum(CASE_STATUS).optional(),
  teamNote: z.string().max(2000).optional(),
  traineeSummary: z.string().max(5000).optional(),
  courtLevel: z.enum(["district", "sessions", "high_court", "supreme_court", "other"]).optional(),
  courtName: z.string().max(200).optional(),
  courtCaseNo: z.string().max(100).optional(),
  cnrNumber: z.string().max(30).optional(),
  closeReason: z.string().max(500).optional(),
  isTest: z.boolean().optional(),
});
export const leadPatch = z.object({
  status: z.enum(LEAD_STATUS).optional(),
  declineReason: z.string().max(500).optional(),
  nextFollowUp: z.union([z.iso.date(), z.null()]).optional(),
});
export const paymentVerify = z.object({ status: z.enum(["verified", "failed", "refunded"]), note: optionalText(500) });
