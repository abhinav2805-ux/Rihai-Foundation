import type { Db } from "../config/db";
import { OPEN_VISIT_STATUSES, VISIT } from "../config/visit";
import { inIndia, pinCodeOk, slotAllowed, visitExpired, type VisitStatus } from "../rules/visit";
import { conflict, invalid } from "../utils/errors";
import { notify } from "./notification.service";

export type VisitInput = {
  lat: number;
  lng: number;
  accuracy?: number;
  house: string;
  area: string;
  landmark?: string;
  pinCode: string;
  slotStart: string;
};

export const OPEN_VISIT = OPEN_VISIT_STATUSES as readonly string[];

export function checkVisitInput(input: VisitInput, now = new Date()) {
  if (!inIndia(input.lat, input.lng)) throw invalid("Place the pin inside India");
  if (!pinCodeOk(input.pinCode)) throw invalid("Enter a 6-digit PIN code");
  if (!input.house.trim() || input.house.trim().length > 120) throw invalid("Enter the house or flat");
  if (!input.area.trim() || input.area.trim().length > 120) throw invalid("Enter the area");
  if ((input.landmark ?? "").length > 120) throw invalid("Landmark is too long");
  const slotStart = new Date(input.slotStart);
  if (!slotAllowed(slotStart, now)) throw conflict("slot_gone", "Choose a visit time from the list");
  return {
    ...input,
    house: input.house.trim(),
    area: input.area.trim(),
    landmark: input.landmark?.trim() || null,
    slotStart,
  };
}

export async function insertVisit(db: Db, caseId: string, accountId: string, input: VisitInput) {
  const visit = checkVisitInput(input);
  const slotEnd = new Date(visit.slotStart.getTime() + VISIT.slotHours * 60 * 60 * 1000);
  const open = (
    await db.query<{ id: string; status: VisitStatus; slot_start: Date | null }>(
      "select id, status, slot_start from visits where case_id = $1 and status = any($2::text[]) for update",
      [caseId, OPEN_VISIT]
    )
  ).rows[0];
  if (open) {
    if (!visitExpired(open.status, open.slot_start, new Date()))
      throw conflict("visit_open", "This matter already has a visit");
    // Only one open visit is allowed per matter, so the one nobody took is closed first.
    await db.query("update visits set status = 'Cancelled', note = 'No Seva Sathi in time' where id = $1", [open.id]);
  }
  const { rows } = await db.query<{ id: string }>(
    `insert into visits (case_id, status, slot_start, slot_end, house, area, landmark, pin_code, address,
       family_lat, family_lng, location_accuracy)
     values ($1,'Open',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
    [
      caseId,
      visit.slotStart,
      slotEnd,
      visit.house,
      visit.area,
      visit.landmark,
      visit.pinCode,
      [visit.house, visit.area, visit.landmark, visit.pinCode].filter(Boolean).join(", "),
      visit.lat,
      visit.lng,
      visit.accuracy ?? null,
    ]
  );
  await notify(db, {
    accountId,
    caseId,
    type: "general",
    title: "Visit request received",
    message: "Your visit request has been received. / घर आने का अनुरोध मिल गया है।",
  });
  return rows[0]!.id;
}
