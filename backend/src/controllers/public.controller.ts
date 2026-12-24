import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as locations from "../services/location.service";
import * as payments from "../services/payment.service";
import * as site from "../services/public.service";

export const states = async (_req: Request, res: Response) => void res.json(await locations.listStates());

export async function districts(req: Request, res: Response) {
  res.json(await locations.listDistricts(schema.districtsQuery.parse(req.query).state));
}

export async function policeStations(req: Request, res: Response) {
  const { state, district } = schema.stationsQuery.parse(req.query);
  res.json(await locations.listPoliceStations(state, district));
}

export const caseTypes = async (_req: Request, res: Response) => void res.json(await locations.listCaseTypes());

export const stats = async (_req: Request, res: Response) => void res.json(await site.publicStats());

export const support = (_req: Request, res: Response) => void res.json(site.supportContacts());

export async function track(req: Request, res: Response) {
  const body = schema.trackEvent.parse(req.body);
  await site.track(body.event, body.src);
  res.status(204).end();
}

export async function lead(req: Request, res: Response) {
  await site.createLead(schema.lead.parse(req.body));
  res.status(201).json({ message: "Thank you! We will contact you soon." });
}

export async function donate(req: Request, res: Response) {
  res.status(201).json({ receipt: await payments.createDonation(schema.donation.parse(req.body)) });
}

export async function receipt(req: Request, res: Response) {
  const { receiptNo, phone } = schema.receiptQuery.parse(req.query);
  res.json({ receipt: await payments.getReceipt(receiptNo, phone) });
}

export async function idCard(req: Request, res: Response) {
  const card = await site.verifyCard(schema.cardQuery.parse(req.query).cardNo);
  res.json(card ? { found: true, card } : { found: false });
}
