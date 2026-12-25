import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as visits from "../services/visit.service";
import { session } from "../middleware/auth";
import { invalid } from "../utils/errors";

const param = (req: Request, name: string) => String(req.params[name]);

export function parseVisitField(raw: unknown) {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const value = typeof raw === "string" ? parseJson(raw) : raw;
  return schema.visitBody.parse(value);
}

function parseJson(raw: string) {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw invalid("Visit details must be JSON");
  }
}

export async function slots(_req: Request, res: Response) {
  res.json(visits.visitSlots());
}

export async function create(req: Request, res: Response) {
  res.status(201).json(await visits.requestVisit(session(req), param(req, "ref"), schema.visitBody.parse(req.body)));
}

export async function detail(req: Request, res: Response) {
  res.json(await visits.getVisit(session(req), param(req, "ref")));
}

export async function cancel(req: Request, res: Response) {
  const { reason } = schema.visitCancel.parse(req.body);
  res.json(await visits.cancelVisit(session(req), param(req, "ref"), reason));
}
