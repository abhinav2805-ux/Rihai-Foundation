import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as nearbyVisits from "../services/visit-nearby.service";
import { checkCode } from "../services/visit-code.service";
import * as journey from "../services/visit-journey.service";
import { session } from "../middleware/auth";

const visitId = (req: Request) => schema.idParam.parse(req.params).id;

export async function nearby(req: Request, res: Response) {
  const { lat, lng, km } = schema.visitNearby.parse(req.body);
  res.json(await nearbyVisits.listNearby(session(req), { lat, lng }, km));
}

export async function offer(req: Request, res: Response) {
  res.json(await nearbyVisits.offerToGo(session(req), visitId(req), schema.visitPosition.parse(req.body)));
}

export async function withdraw(req: Request, res: Response) {
  res.json(await nearbyVisits.withdrawOffer(session(req), visitId(req)));
}

export async function mine(req: Request, res: Response) {
  res.json(await journey.listMine(session(req)));
}

export async function detail(req: Request, res: Response) {
  res.json(await journey.getMine(session(req), visitId(req)));
}

export async function leave(req: Request, res: Response) {
  res.json(await journey.leave(session(req), visitId(req)));
}

export async function position(req: Request, res: Response) {
  res.json(await journey.savePosition(session(req), visitId(req), schema.visitPosition.parse(req.body)));
}

export async function arrive(req: Request, res: Response) {
  res.json(await journey.arrive(session(req), visitId(req), schema.visitArrive.parse(req.body)));
}

export async function cannotGo(req: Request, res: Response) {
  res.json(await journey.cannotGo(session(req), visitId(req), schema.visitReason.parse(req.body).reason));
}

export async function help(req: Request, res: Response) {
  res.json(await journey.askForHelp(session(req), visitId(req), schema.visitAlert.parse(req.body ?? {})));
}

export async function code(req: Request, res: Response) {
  res.json(await checkCode(session(req), visitId(req), schema.visitCode.parse(req.body).code));
}
