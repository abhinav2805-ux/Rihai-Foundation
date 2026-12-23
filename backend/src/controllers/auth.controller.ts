import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as auth from "../services/auth.service";
import { endSession } from "../services/session.service";
import { getUser } from "../services/user.service";
import { session } from "../middleware/auth";

export async function sendOtp(req: Request, res: Response) {
  const body = schema.otpSend.parse(req.body);
  await auth.sendOtp(body.phone, body.purpose, !!body.voice);
  res.json({ message: "Code sent", resendAfterSeconds: 30 });
}

export async function verifyOtp(req: Request, res: Response) {
  const body = schema.otpVerify.parse(req.body);
  res.json(await auth.verifyAppLogin(body.phone, body.code));
}

export async function register(req: Request, res: Response) {
  const body = schema.register.parse(req.body);
  res.status(201).json(await auth.register(body, req.file));
}

export async function login(req: Request, res: Response) {
  const body = schema.login.parse(req.body);
  res.json(await auth.loginWithPin(body.role, body.phone, body.pin));
}

export async function resetPin(req: Request, res: Response) {
  const body = schema.pinReset.parse(req.body);
  await auth.resetPin(body.role, body.phone, body.pin, body.otp);
  res.json({ message: "New PIN is set. Log in with it." });
}

export async function me(req: Request, res: Response) {
  const { accountId, phone } = session(req);
  res.json({ phone, user: accountId ? await getUser(accountId) : null });
}

export async function logout(req: Request, res: Response) {
  await endSession(session(req).tokenHash);
  res.json({ message: "Logged out" });
}
