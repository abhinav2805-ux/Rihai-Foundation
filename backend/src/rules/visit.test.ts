import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  boxAround,
  canChooseSathi,
  distanceKm,
  inIndia,
  leaveFrom,
  listOpenSlots,
  pinCodeOk,
  roundHalfKm,
  shownKm,
  slotAllowed,
  visitCodeState,
  visitExpired,
  visitStatusChangeAllowed,
} from "./visit";

/** India is UTC+5:30 all year, so 09:00 IST is 03:30 UTC. */
function ist(isoLocal: string) {
  return new Date(`${isoLocal}+05:30`);
}

describe("visit rules", () => {
  it("allows a slot only in Indian time with 3 hours notice, ending by 6 pm, in the next 4 days", () => {
    const now = ist("2026-12-25T10:00:00");
    assert.equal(slotAllowed(ist("2026-12-25T13:00:00"), now), true);
    assert.equal(slotAllowed(ist("2026-12-25T12:00:00"), now), false);
    assert.equal(slotAllowed(ist("2026-12-25T17:00:00"), now), true);
    assert.equal(slotAllowed(ist("2026-12-25T18:00:00"), now), false);
    assert.equal(slotAllowed(ist("2026-12-25T13:30:00"), now), false);
    assert.equal(slotAllowed(ist("2026-12-26T09:00:00"), now), true);
    assert.equal(slotAllowed(ist("2026-12-28T17:00:00"), now), true);
    assert.equal(slotAllowed(ist("2026-12-29T09:00:00"), now), false);
    const evening = ist("2026-12-25T16:00:00");
    assert.equal(slotAllowed(ist("2026-12-25T17:00:00"), evening), false);
    assert.equal(slotAllowed(ist("2026-12-26T09:00:00"), evening), true);
  });

  it("allows only the status changes each person may make", () => {
    assert.equal(visitStatusChangeAllowed("Open", "Cancelled", "family"), true);
    assert.equal(visitStatusChangeAllowed("Accepted", "Cancelled", "family"), true);
    assert.equal(visitStatusChangeAllowed("On the way", "Cancelled", "family"), false);
    assert.equal(visitStatusChangeAllowed("On hold", "Cancelled", "family"), true);
    assert.equal(visitStatusChangeAllowed("Accepted", "On the way", "volunteer"), true);
    assert.equal(visitStatusChangeAllowed("On the way", "Arrived", "volunteer"), true);
    assert.equal(visitStatusChangeAllowed("Arrived", "Done", "volunteer"), true);
    assert.equal(visitStatusChangeAllowed("Open", "Arrived", "volunteer"), false);
    assert.equal(visitStatusChangeAllowed("Open", "Accepted", "staff"), true);
    assert.equal(visitStatusChangeAllowed("Accepted", "Open", "staff"), true);
    assert.equal(visitStatusChangeAllowed("On hold", "Cancelled", "staff"), true);
    assert.equal(visitStatusChangeAllowed("Done", "Open", "staff"), false);
  });

  it("lets a visit expire only when nobody was chosen before its time", () => {
    const now = ist("2026-12-25T13:00:00");
    assert.equal(visitExpired("Open", ist("2026-12-25T13:00:00"), now), true);
    assert.equal(visitExpired("Open", ist("2026-12-25T14:00:00"), now), false);
    assert.equal(visitExpired("Open", null, now), false);
    assert.equal(visitExpired("Accepted", ist("2026-12-25T12:00:00"), now), false);
    assert.equal(visitExpired("On hold", ist("2026-12-25T12:00:00"), now), false);
  });

  it("lets a Seva Sathi leave from 90 minutes before the visit", () => {
    assert.equal(leaveFrom(ist("2026-12-26T10:00:00")).getTime(), ist("2026-12-26T08:30:00").getTime());
  });

  it("lets the team choose a Seva Sathi only before they arrive", () => {
    assert.equal(canChooseSathi("Open"), true);
    assert.equal(canChooseSathi("On the way"), true);
    assert.equal(canChooseSathi("Arrived"), false);
    assert.equal(canChooseSathi("On hold"), false);
    assert.equal(canChooseSathi("Cancelled"), false);
  });

  it("measures a straight-line distance and rounds it to half a kilometre", () => {
    assert.equal(distanceKm(28.6139, 77.209, 28.6139, 77.209), 0);
    const delhiToNoida = distanceKm(28.6139, 77.209, 28.5355, 77.391);
    assert.equal(delhiToNoida > 18 && delhiToNoida < 22, true);
    assert.equal(roundHalfKm(4.2), 4);
    assert.equal(roundHalfKm(4.3), 4.5);
    assert.equal(roundHalfKm(4.8), 5);
  });

  it("never shows less than half a kilometre, and searches a square that holds the whole circle", () => {
    assert.equal(shownKm(0.02), 0.5);
    assert.equal(shownKm(4.3), 4.5);
    const box = boxAround(27.49, 77.67, 10);
    assert.equal(distanceKm(27.49, 77.67, box.north, 77.67) >= 10, true);
    assert.equal(distanceKm(27.49, 77.67, 27.49, box.east) >= 10, true);
  });

  it("treats a code as valid, expired or locked", () => {
    const now = ist("2026-12-25T10:00:00");
    assert.equal(visitCodeState(ist("2026-12-25T10:10:00"), 0, now), "valid");
    assert.equal(visitCodeState(ist("2026-12-25T10:00:00"), 0, now), "expired");
    assert.equal(visitCodeState(null, 0, now), "expired");
    assert.equal(visitCodeState(ist("2026-12-25T10:10:00"), 5, now), "locked");
    assert.equal(visitCodeState(ist("2026-12-25T09:00:00"), 5, now), "locked");
  });

  it("accepts a pin in India and a 6-digit PIN code, and lists only open slots", () => {
    assert.equal(inIndia(27.5, 77.6), true);
    assert.equal(inIndia(51.5, -0.1), false);
    assert.equal(pinCodeOk("281001"), true);
    assert.equal(pinCodeOk("28100"), false);
    const now = ist("2026-12-25T10:00:00");
    const slots = listOpenSlots(now);
    assert.equal(slots.includes(ist("2026-12-25T13:00:00").toISOString()), true);
    assert.equal(slots.includes(ist("2026-12-25T12:00:00").toISOString()), false);
    assert.equal(slots.every((slot) => slotAllowed(new Date(slot), now)), true);
  });
});
