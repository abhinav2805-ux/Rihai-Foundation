import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as cases from "../services/case.service";
import * as notifications from "../services/notification.service";
import { parseVisitField } from "./visit.controller";
import { session } from "../middleware/auth";
import { notFoundError } from "../utils/errors";

const filesOf = (req: Request) => (req.files as Express.Multer.File[] | undefined) ?? [];
const param = (req: Request, name: string) => String(req.params[name]);

export async function list(req: Request, res: Response) {
  res.json(await cases.listClientCases(session(req).accountId!));
}

export async function create(req: Request, res: Response) {
  const body = schema.newCase.parse(req.body);
  const accountId = session(req).accountId!;
  const visit = parseVisitField(req.body.visit);
  res.status(201).json(await cases.createCase(accountId, body, filesOf(req), accountId, undefined, visit));
}

export async function detail(req: Request, res: Response) {
  res.json(await cases.caseDetail(session(req), param(req, "ref")));
}

export async function addDocuments(req: Request, res: Response) {
  res.status(201).json(await cases.addDocuments(session(req), param(req, "ref"), filesOf(req)));
}

export async function addUpdate(req: Request, res: Response) {
  const body = schema.newUpdate.parse(req.body);
  res.status(201).json(await cases.addUpdate(session(req), param(req, "ref"), body, filesOf(req)));
}

export async function respond(req: Request, res: Response) {
  const { status } = schema.assignmentResponse.parse(req.body);
  res.json(await cases.respondToAssignment(session(req), param(req, "ref"), status));
}

export async function getReview(req: Request, res: Response) {
  res.json(await cases.getCaseReview(session(req), param(req, "ref")));
}

export async function saveReview(req: Request, res: Response) {
  const { summary } = schema.caseReview.parse(req.body);
  res.status(201).json(await cases.saveCaseReview(session(req), param(req, "ref"), summary, req.file));
}

function sendFile(res: Response, file: { name: string; mime: string; data: Buffer }) {
  res.set({
    "Content-Type": file.mime,
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    "Cache-Control": "private, no-store",
  });
  res.send(file.data);
}

export async function file(req: Request, res: Response) {
  sendFile(res, await cases.openFile(session(req), param(req, "fileId")));
}

export async function driveFile(req: Request, res: Response) {
  sendFile(res, await cases.openDriveDocument(session(req), param(req, "ref"), param(req, "driveId")));
}

export async function listNotifications(req: Request, res: Response) {
  res.json(await notifications.listNotifications(session(req).accountId!));
}

export async function readAll(req: Request, res: Response) {
  await notifications.markAllRead(session(req).accountId!);
  res.json({ message: "All marked as read" });
}

export async function readOne(req: Request, res: Response) {
  const { id } = schema.idParam.parse(req.params);
  if (!(await notifications.markRead(session(req).accountId!, id))) throw notFoundError("Notification not found");
  res.json({ message: "Marked as read" });
}
