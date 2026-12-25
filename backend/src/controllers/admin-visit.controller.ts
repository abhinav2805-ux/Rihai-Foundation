import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as visits from "../services/visit-team.service";
import { session } from "../middleware/auth";

const staff = (req: Request) => session(req).accountId!;
const visitId = (req: Request) => schema.idParam.parse(req.params).id;

export async function list(req: Request, res: Response) {
  res.json(await visits.listVisits(schema.visitList.parse(req.query)));
}

export async function detail(req: Request, res: Response) {
  res.json(await visits.visitDetail(visitId(req)));
}

export async function confirm(req: Request, res: Response) {
  res.json(await visits.confirmSathi(staff(req), visitId(req), schema.visitConfirm.parse(req.body).accountId));
}

export async function hold(req: Request, res: Response) {
  res.json(await visits.hold(staff(req), visitId(req), schema.visitReason.parse(req.body).reason));
}

export async function resume(req: Request, res: Response) {
  res.json(await visits.resume(staff(req), visitId(req)));
}

export async function cancel(req: Request, res: Response) {
  res.json(await visits.cancel(staff(req), visitId(req), schema.visitReason.parse(req.body).reason));
}

export async function handleAlert(req: Request, res: Response) {
  res.json(await visits.handleAlert(staff(req), visitId(req)));
}

export async function nearest(req: Request, res: Response) {
  res.json(await visits.nearestSathis(visitId(req)));
}
