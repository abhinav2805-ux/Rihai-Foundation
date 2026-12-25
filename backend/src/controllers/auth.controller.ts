import type { Request, Response } from "express";
import * as schema from "../validators/schemas";
import * as auth from "../services/auth.service";
import { verifyForProof } from "../services/otp.service";
import { endSession } from "../services/session.service";
import { session } from "../middleware/auth";

export async function sendOtp(req: Request, res: Response) {
  const body = schema.otpSend.parse(req.body);
  const { resendAfterSeconds } = await auth.sendOtp(body.phone, body.purpose, !!body.voice, body.role);
  res.json({ message: "Code sent", resendAfterSeconds });
}

export async function verifyOtp(req: Request, res: Response) {
  const body = schema.otpVerify.parse(req.body);
  res.json(
    body.purpose === "login"
      ? await auth.verifyAppLogin(body.phone, body.code)
      : await verifyForProof(body.phone, body.purpose, body.code)
  );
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
  res.json({ message: "New PIN is set", ...(await auth.resetPin(body.role, body.phone, body.pin, body)) });
}

export async function setPin(req: Request, res: Response) {
  const body = schema.pinSet.parse(req.body);
  await auth.setFirstPin(session(req).accountId!, body.pin);
  res.json({ message: "PIN is set", hasPin: true });
}

export async function me(req: Request, res: Response) {
  const { accountId, phone } = session(req);
  res.json(await auth.accountState(accountId, phone));
}

export async function logout(req: Request, res: Response) {
  await endSession(session(req).tokenHash);
  res.json({ message: "Logged out" });
}
