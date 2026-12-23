import type { NextFunction, Request, Response } from "express";
import { findSession, type Auth } from "../services/session.service";
import { findAccounts, type Role } from "../services/user.service";
import { AppError, forbidden, unauthorized } from "../utils/errors";

export async function requireSession(req: Request, _res: Response, next: NextFunction) {
  const token = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const auth = token ? await findSession(token) : null;
  if (!auth) throw unauthorized();
  if (!auth.accountId) {
    // The number may have registered since this session began (for example on the website).
    const client = (await findAccounts(auth.phone)).find((a) => a.role === "client" && a.approval !== "suspended");
    if (client) Object.assign(auth, { accountId: client.id, role: "client", approval: client.approval });
  }
  req.auth = auth;
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const auth = req.auth!;
    if (!auth.accountId) throw new AppError(403, "not_registered", "Complete your registration first");
    if (!roles.includes(auth.role!)) throw forbidden();
    next();
  };

export const session = (req: Request): Auth => req.auth!;
