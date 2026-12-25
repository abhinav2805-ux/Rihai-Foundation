import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { documentKindsFor, familyStatusMessage, idFileSeen, needsAgreement, oldUpdate, paymentStepAllowed, sheetDay, sheetTime, summaryHasPhone } from "./team";

describe("team rules", () => {
  it("asks each role for the right document", () => {
    assert.deepEqual(documentKindsFor("advocate"), ["bar_council_id"]);
    assert.deepEqual(documentKindsFor("volunteer"), ["aadhaar", "driving_licence", "photo_id"]);
    assert.deepEqual(documentKindsFor("trainee"), ["college_id"]);
    assert.equal(needsAgreement("volunteer"), true);
    assert.equal(needsAgreement("advocate"), false);
  });

  it("finds a 10-digit mobile number in a summary", () => {
    assert.equal(summaryHasPhone("Call 9876543210 after 5"), true);
    assert.equal(summaryHasPhone("Call +91 98765 43210 after 5"), true);
    assert.equal(summaryHasPhone("Call 98765-43210 after 5"), true);
    assert.equal(summaryHasPhone("Call 98765.43210 after 5"), true);
    assert.equal(summaryHasPhone("Call 91 9876543210 after 5"), true);
    assert.equal(summaryHasPhone("Call 09876543210 after 5"), true);
    assert.equal(summaryHasPhone("+91 98765 43210"), true);
    assert.equal(summaryHasPhone("98765-43210"), true);
    assert.equal(summaryHasPhone("98765.43210"), true);
    assert.equal(summaryHasPhone("09876543210"), true);
    assert.equal(summaryHasPhone("Case UP-MTH-26-0001 has no phone"), false);
    assert.equal(summaryHasPhone("FIR 123/2026 is listed"), false);
    assert.equal(summaryHasPhone("FIR 123/2026"), false);
    assert.equal(summaryHasPhone("Hearing on 25-12-2026"), false);
    assert.equal(summaryHasPhone("25-12-2026"), false);
    assert.equal(summaryHasPhone("Hearing on 25.12.2026"), false);
    assert.equal(summaryHasPhone("धारा 87 9876543210"), true);
    assert.equal(summaryHasPhone("BNS 318 9876543210"), true);
    assert.equal(summaryHasPhone("९८७६५४३२१०"), true);
    assert.equal(summaryHasPhone("25-12-2026 9876543210"), true);
    assert.equal(summaryHasPhone("7-12-2026 101"), false);
    assert.equal(summaryHasPhone("धारा 85, 86, 115, 316, 318, 351 BNS"), false);
  });

  it("allows only the payment steps the team may take", () => {
    assert.equal(paymentStepAllowed("pending", "verified"), true);
    assert.equal(paymentStepAllowed("pending", "failed"), true);
    assert.equal(paymentStepAllowed("verified", "refunded"), true);
    assert.equal(paymentStepAllowed("pending", "refunded"), false);
    assert.equal(paymentStepAllowed("verified", "failed"), false);
    assert.equal(paymentStepAllowed("failed", "verified"), false);
  });

  it("counts an ID as seen only after the photo or PDF has been opened", () => {
    assert.equal(idFileSeen("image/jpeg", true, false), true);
    assert.equal(idFileSeen("image/jpeg", false, false), false);
    assert.equal(idFileSeen("application/pdf", false, true), true);
    assert.equal(idFileSeen("application/pdf", false, false), false);
    assert.equal(idFileSeen(null, true, true), false);
    assert.equal(idFileSeen("application/octet-stream", true, true), false);
  });

  it("never tells a family the raw Advocate assigned status", () => {
    const message = familyStatusMessage("UP-MTH-26-0001", "Advocate assigned");
    assert.equal(message.includes("Advocate assigned"), false);
    assert.equal(message.includes("shared for discussion"), true);
  });

  it("reads a time from the old Sheet, and nothing else", () => {
    assert.equal(sheetTime("25/12/2026 14:05:09")?.toISOString(), "2026-12-25T08:35:09.000Z");
    assert.equal(sheetTime("5/1/2026")?.toISOString(), "2026-01-04T18:30:00.000Z");
    assert.equal(sheetTime("31/02/2026"), null);
    assert.equal(sheetTime("true"), null);
    assert.equal(sheetTime(""), null);
    assert.equal(sheetTime(undefined), null);
    assert.equal(sheetDay("05/01/2027"), "2027-01-05");
    assert.equal(sheetDay("2027-01-05"), "2027-01-05");
    assert.equal(sheetDay("soon"), null);
  });

  it("keeps an old hearing without a date as a plain note", () => {
    assert.deepEqual(oldUpdate("Hearing", "2027-01-05"), { type: "hearing", hearingDate: "2027-01-05" });
    assert.deepEqual(oldUpdate("hearing", null), { type: "general", hearingDate: null });
    assert.deepEqual(oldUpdate("bail", null), { type: "bail", hearingDate: null });
    assert.deepEqual(oldUpdate("something", null), { type: "general", hearingDate: null });
  });
});
