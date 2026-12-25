import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import { newCodeForFamily } from "../services/visit-code.service";
import * as visits from "../services/visit.service";
import { session } from "../middleware/auth";

const caseRef = (req: Request) => String(req.params.ref);
const visitId = (req: Request) => schema.idParam.parse(req.params).id;
const accountId = (req: Request) => session(req).accountId!;

export async function slots(_req: Request, res: Response) {
  res.json(visits.visitSlots());
}

export async function createForCase(req: Request, res: Response) {
  res.status(201).json(await visits.requestCaseVisit(session(req), caseRef(req), schema.visitBody.parse(req.body)));
}

export async function detailForCase(req: Request, res: Response) {
  res.json(await visits.getCaseVisit(session(req), caseRef(req)));
}

export async function create(req: Request, res: Response) {
  res.status(201).json(await visits.requestEarlyVisit(accountId(req), schema.visitBody.parse(req.body)));
}

export async function current(req: Request, res: Response) {
  res.json(await visits.getEarlyVisit(accountId(req)));
}

export async function detail(req: Request, res: Response) {
  res.json(await visits.getOwnVisit(accountId(req), visitId(req)));
}

export async function cancel(req: Request, res: Response) {
  const { reason } = schema.visitReason.parse(req.body);
  res.json(await visits.cancelVisit(accountId(req), visitId(req), reason));
}

export async function newCode(req: Request, res: Response) {
  res.json(await newCodeForFamily(accountId(req), visitId(req)));
}
