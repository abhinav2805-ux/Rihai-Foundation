import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { isDatabaseUnreachable } from "../config/db";
import { AppError } from "../utils/errors";

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return res.end();
  const send = (status: number, code: string, message: string) => res.status(status).json({ message, code });

  if (error instanceof AppError) return send(error.status, error.code, error.message);
  if (error instanceof ZodError) {
    const issue = error.issues[0]!;
    const field = issue.path.join(".");
    return res.status(422).json({ message: issue.message, code: "req", field: field || undefined });
  }
  if (error instanceof multer.MulterError) {
    return error.code === "LIMIT_FILE_SIZE"
      ? send(413, "big", "File too large (keep it under 5 MB)")
      : send(400, "bad_file", "Too many files, or an unexpected file field");
  }
  const e = error as { type?: string; code?: string; status?: number; message?: string };
  if (e.type === "entity.parse.failed") return send(400, "req", "The request body is not valid JSON");
  if (e.type === "entity.too.large") return send(413, "big", "The request is too large");
  if (e.code === "23505") return send(409, "exists", "This is already saved");
  if (isDatabaseUnreachable(error)) {
    console.error(`${req.method} ${req.path} failed: the database could not be reached`);
    return send(503, "database", "The server cannot reach the database. Please try again.");
  }

  // Details stay in the server log; the client gets a plain message.
  console.error(`${req.method} ${req.path} failed:`, error);
  return send(500, "server", "Server problem. Please try again.");
}
