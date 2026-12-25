import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { documentKindsFor, familyStatusMessage, needsAgreement, paymentStepAllowed, summaryHasPhone } from "./team";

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
    assert.equal(summaryHasPhone("Case UP-MTH-26-0001 has no phone"), false);
  });

  it("allows only the payment steps the team may take", () => {
    assert.equal(paymentStepAllowed("pending", "verified"), true);
    assert.equal(paymentStepAllowed("pending", "failed"), true);
    assert.equal(paymentStepAllowed("verified", "refunded"), true);
    assert.equal(paymentStepAllowed("pending", "refunded"), false);
    assert.equal(paymentStepAllowed("verified", "failed"), false);
    assert.equal(paymentStepAllowed("failed", "verified"), false);
  });

  it("never tells a family the raw Advocate assigned status", () => {
    const message = familyStatusMessage("UP-MTH-26-0001", "Advocate assigned");
    assert.equal(message.includes("Advocate assigned"), false);
    assert.equal(message.includes("shared for discussion"), true);
  });
});
