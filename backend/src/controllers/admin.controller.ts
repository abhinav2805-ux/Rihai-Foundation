import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as admin from "../services/admin.service";
import { assign as assignMembers } from "../services/assignment.service";
import * as payments from "../services/payment.service";
import { session } from "../middleware/auth";
import { invalid } from "../utils/errors";

const staff = (req: Request) => session(req).accountId!;
const filesOf = (req: Request) => (req.files as Express.Multer.File[] | undefined) ?? [];
const id = (req: Request) => schema.idParam.parse(req.params).id;
const ref = (req: Request) => String(req.params.ref);

export const stats = async (_req: Request, res: Response) => void res.json(await admin.stats());

export async function cases(req: Request, res: Response) {
  res.json(await admin.listCases(schema.caseList.parse(req.query)));
}
export async function createCase(req: Request, res: Response) {
  res.status(201).json(await admin.registerForFamily(staff(req), schema.adminNewCase.parse(req.body), filesOf(req)));
}
export async function oneCase(req: Request, res: Response) {
  res.json(await admin.staffCaseDetail(session(req), ref(req)));
}
export async function patchCase(req: Request, res: Response) {
  res.json(await admin.updateCase(staff(req), ref(req), schema.casePatch.parse(req.body)));
}
export async function assign(req: Request, res: Response) {
  res.json(await assignMembers(staff(req), ref(req), schema.assignment.parse(req.body)));
}

export async function members(req: Request, res: Response) {
  res.json(await admin.listMembers(schema.memberList.parse(req.query)));
}
export async function member(req: Request, res: Response) {
  res.json(await admin.getMember(id(req)));
}
export async function approval(req: Request, res: Response) {
  const body = schema.approval.parse(req.body);
  res.json({ user: await admin.setApproval(staff(req), id(req), body.approval, body.note) });
}
export async function idCard(req: Request, res: Response) {
  res.status(201).json({ card: await admin.issueIdCard(staff(req), id(req)) });
}
export async function reviewDocument(req: Request, res: Response) {
  const body = schema.documentReview.parse(req.body);
  res.json(await admin.reviewDocument(staff(req), id(req), body.status, body.last4));
}
export async function addDocument(req: Request, res: Response) {
  const body = schema.memberDocument.parse(req.body);
  res.status(201).json(await admin.addMemberDocument(staff(req), id(req), body.kind, req.file));
}
export async function checkReview(req: Request, res: Response) {
  const body = schema.reviewCheck.parse(req.body);
  if (body.status === "returned" && !body.note) throw invalid("A note is required", "req");
  res.json(await admin.checkReview(staff(req), id(req), body.status, body.note));
}

export async function leads(req: Request, res: Response) {
  res.json(await admin.listLeads(schema.leadList.parse(req.query)));
}
export async function lead(req: Request, res: Response) {
  res.json(await admin.getLead(id(req)));
}
export async function createLead(req: Request, res: Response) {
  res.status(201).json(await admin.createLead(staff(req), schema.newLead.parse(req.body)));
}
export async function patchLead(req: Request, res: Response) {
  res.json(await admin.updateLead(staff(req), id(req), schema.leadPatch.parse(req.body)));
}

export async function listPayments(req: Request, res: Response) {
  const query = schema.paymentList.parse(req.query);
  res.json(await payments.listPayments(query.status, query.page, query.limit));
}
export async function verifyPayment(req: Request, res: Response) {
  const body = schema.paymentVerify.parse(req.body);
  res.json(await payments.verifyPayment(staff(req), id(req), body.status, body.note));
}

export async function outbox(req: Request, res: Response) {
  res.json(await admin.listOutbox(schema.outboxList.parse(req.query)));
}
export async function markSent(req: Request, res: Response) {
  res.json(await admin.markSent(staff(req), id(req)));
}
export async function markFailed(req: Request, res: Response) {
  res.json(await admin.markFailed(staff(req), id(req)));
}
