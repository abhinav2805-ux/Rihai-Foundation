import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as profile from "../services/profile.service";
import { acceptAgreement, uploadIdDocument } from "../services/member.service";
import { listMemberCases } from "../services/case.service";
import { session } from "../middleware/auth";
import { notFoundError } from "../utils/errors";

export async function get(req: Request, res: Response) {
  const result = await profile.getProfile(session(req).phone);
  if (!result) throw notFoundError("No profile yet");
  res.json(result);
}

export async function create(req: Request, res: Response) {
  const { consent, pin, ...fields } = schema.profileCreate.parse(req.body);
  res.status(201).json(await profile.createProfile(session(req), fields, consent, pin));
}

export async function update(req: Request, res: Response) {
  res.json(await profile.updateProfile(session(req), schema.profileUpdate.parse(req.body)));
}

export async function getWhatsapp(req: Request, res: Response) {
  const accountId = session(req).accountId;
  if (!accountId) throw notFoundError("No profile yet");
  res.json(await profile.getWhatsappUpdates(accountId));
}

export async function setWhatsapp(req: Request, res: Response) {
  const { whatsappUpdates } = schema.whatsappConsent.parse(req.body);
  res.json(await profile.setWhatsappUpdates(session(req), whatsappUpdates, "1.0"));
}

export async function idDocument(req: Request, res: Response) {
  const body = schema.idDocument.parse(req.body ?? {});
  res.status(201).json({ user: await uploadIdDocument(session(req), req.file, body) });
}

export async function memberCases(req: Request, res: Response) {
  res.json(await listMemberCases(session(req)));
}

export async function agreement(req: Request, res: Response) {
  schema.memberAgreement.parse(req.body);
  res.json(await acceptAgreement(session(req)));
}
