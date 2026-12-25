import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as nearbyVisits from "../services/visit-nearby.service";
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
